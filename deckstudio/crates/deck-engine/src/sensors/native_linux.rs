//! Telemetria nativa Linux (/proc/stat, /proc/meminfo, /proc/net/dev, hwmon)
//! + GPU NVIDIA via `libnvidia-ml.so.1` ou fallback AMD/Intel via `/sys/class/drm`.

use libloading::Library;
use std::ffi::c_void;
use std::path::Path;
use std::time::Instant;

#[derive(Debug, Clone, Default)]
pub struct NativeSnapshot {
    pub cpu_util: f64,
    pub cpu_temp: Option<f64>,
    pub ram_util: f64,
    pub ram_used_mb: f64,
    pub net_dl_mbps: f64,
    pub net_ul_mbps: f64,
    pub nic_name: String,
    pub nic_discards: u64,
    pub nvml_available: bool,
    pub gpu_name: String,
    pub gpu_util: Option<f64>,
    pub gpu_temp: Option<f64>,
    pub gpu_power_w: Option<f64>,
    pub gpu_fan_pct: Option<f64>,
    pub gpu_clock_mhz: Option<f64>,
    pub vram_used_mb: Option<f64>,
    pub vram_total_mb: Option<f64>,
    pub vram_pct: Option<f64>,
}

pub struct NativeMonitor {
    prev_cpu: Option<(u64, u64)>, // (total, idle)
    prev_net: Option<(u64, u64, Instant)>,
    nvml: Option<NvmlHandle>,
    nvml_tried: bool,
}

struct NvmlHandle {
    _lib: Library,
    device: *mut c_void,
    fn_shutdown: unsafe extern "C" fn() -> i32,
    fn_get_temp: unsafe extern "C" fn(*mut c_void, u32, *mut u32) -> i32,
    fn_get_util: unsafe extern "C" fn(*mut c_void, *mut NvmlUtilization) -> i32,
    fn_get_mem: unsafe extern "C" fn(*mut c_void, *mut NvmlMemory) -> i32,
    fn_get_power: Option<unsafe extern "C" fn(*mut c_void, *mut u32) -> i32>,
    fn_get_fan: Option<unsafe extern "C" fn(*mut c_void, *mut u32) -> i32>,
    fn_get_clock: Option<unsafe extern "C" fn(*mut c_void, u32, *mut u32) -> i32>,
    gpu_name: String,
}

unsafe impl Send for NvmlHandle {}
unsafe impl Sync for NvmlHandle {}

#[repr(C)]
#[derive(Default)]
struct NvmlUtilization {
    gpu: u32,
    memory: u32,
}

#[repr(C)]
#[derive(Default)]
struct NvmlMemory {
    total: u64,
    free: u64,
    used: u64,
}

impl Drop for NvmlHandle {
    fn drop(&mut self) {
        unsafe {
            let _ = (self.fn_shutdown)();
        }
    }
}

impl NvmlHandle {
    fn try_open() -> Option<Self> {
        let candidates = [
            "libnvidia-ml.so.1",
            "/usr/lib/x86_64-linux-gnu/libnvidia-ml.so.1",
            "/usr/lib64/libnvidia-ml.so.1",
            "/usr/lib/libnvidia-ml.so.1",
        ];
        unsafe {
            let lib = candidates
                .into_iter()
                .find_map(|p| Library::new(p).ok())?;
            let shutdown: unsafe extern "C" fn() -> i32 =
                *lib.get::<unsafe extern "C" fn() -> i32>(b"nvmlShutdown\0").ok()?;
            let init: unsafe extern "C" fn() -> i32 =
                *lib.get::<unsafe extern "C" fn() -> i32>(b"nvmlInit_v2\0").ok()?;
            if init() != 0 {
                return None;
            }
            let Ok(get_dev_sym) =
                lib.get::<unsafe extern "C" fn(u32, *mut *mut c_void) -> i32>(b"nvmlDeviceGetHandleByIndex_v2\0")
            else {
                let _ = shutdown();
                return None;
            };
            let get_dev = *get_dev_sym;
            let mut dev: *mut c_void = std::ptr::null_mut();
            if get_dev(0, &mut dev) != 0 || dev.is_null() {
                let _ = shutdown();
                return None;
            }

            let mut name_buf = [0u8; 96];
            let mut gpu_name = "NVIDIA GPU".to_string();
            if let Ok(get_name) =
                lib.get::<unsafe extern "C" fn(*mut c_void, *mut u8, u32) -> i32>(b"nvmlDeviceGetName\0")
            {
                if get_name(dev, name_buf.as_mut_ptr(), name_buf.len() as u32) == 0 {
                    let nul = name_buf.iter().position(|&b| b == 0).unwrap_or(name_buf.len());
                    gpu_name = String::from_utf8_lossy(&name_buf[..nul]).to_string();
                }
            }

            let fn_get_temp = *lib
                .get::<unsafe extern "C" fn(*mut c_void, u32, *mut u32) -> i32>(b"nvmlDeviceGetTemperature\0")
                .ok()?;
            let fn_get_util = *lib
                .get::<unsafe extern "C" fn(*mut c_void, *mut NvmlUtilization) -> i32>(
                    b"nvmlDeviceGetUtilizationRates\0",
                )
                .ok()?;
            let fn_get_mem = *lib
                .get::<unsafe extern "C" fn(*mut c_void, *mut NvmlMemory) -> i32>(b"nvmlDeviceGetMemoryInfo\0")
                .ok()?;
            let fn_get_power = lib
                .get::<unsafe extern "C" fn(*mut c_void, *mut u32) -> i32>(b"nvmlDeviceGetPowerUsage\0")
                .ok()
                .map(|s| *s);
            let fn_get_fan = lib
                .get::<unsafe extern "C" fn(*mut c_void, *mut u32) -> i32>(b"nvmlDeviceGetFanSpeed\0")
                .ok()
                .map(|s| *s);
            let fn_get_clock = lib
                .get::<unsafe extern "C" fn(*mut c_void, u32, *mut u32) -> i32>(b"nvmlDeviceGetClockInfo\0")
                .ok()
                .map(|s| *s);

            Some(Self {
                _lib: lib,
                device: dev,
                fn_shutdown: shutdown,
                fn_get_temp,
                fn_get_util,
                fn_get_mem,
                fn_get_power,
                fn_get_fan,
                fn_get_clock,
                gpu_name,
            })
        }
    }

    fn poll(&self, snap: &mut NativeSnapshot) {
        snap.nvml_available = true;
        snap.gpu_name = self.gpu_name.clone();
        unsafe {
            let mut temp = 0u32;
            if (self.fn_get_temp)(self.device, 0, &mut temp) == 0 {
                snap.gpu_temp = Some(temp as f64);
            }
            let mut util = NvmlUtilization::default();
            if (self.fn_get_util)(self.device, &mut util) == 0 {
                snap.gpu_util = Some(util.gpu as f64);
            }
            let mut mem = NvmlMemory::default();
            if (self.fn_get_mem)(self.device, &mut mem) == 0 && mem.total > 0 {
                let used_mb = mem.used as f64 / (1024.0 * 1024.0);
                let total_mb = mem.total as f64 / (1024.0 * 1024.0);
                snap.vram_used_mb = Some(used_mb);
                snap.vram_total_mb = Some(total_mb);
                snap.vram_pct = Some((used_mb / total_mb) * 100.0);
            }
            if let Some(f) = self.fn_get_power {
                let mut mw = 0u32;
                if f(self.device, &mut mw) == 0 {
                    snap.gpu_power_w = Some(mw as f64 / 1000.0);
                }
            }
            if let Some(f) = self.fn_get_fan {
                let mut pct = 0u32;
                if f(self.device, &mut pct) == 0 {
                    snap.gpu_fan_pct = Some(pct as f64);
                }
            }
            if let Some(f) = self.fn_get_clock {
                let mut mhz = 0u32;
                if f(self.device, 0, &mut mhz) == 0 {
                    snap.gpu_clock_mhz = Some(mhz as f64);
                }
            }
        }
    }
}

impl NativeMonitor {
    pub fn new() -> Self {
        Self {
            prev_cpu: None,
            prev_net: None,
            nvml: None,
            nvml_tried: false,
        }
    }

    pub fn sample(&mut self, poll_nvml: bool) -> NativeSnapshot {
        let mut snap = NativeSnapshot {
            cpu_util: self.sample_cpu(),
            cpu_temp: sample_cpu_temp(),
            ..Default::default()
        };
        let (ram_pct, ram_used) = sample_ram();
        snap.ram_util = ram_pct;
        snap.ram_used_mb = ram_used;

        let (rx, tx, discards, nic) = sample_net_octets();
        snap.nic_name = nic;
        snap.nic_discards = discards;
        let now = Instant::now();
        if let Some((prx, ptx, pt)) = self.prev_net {
            let dt = now.duration_since(pt).as_secs_f64();
            if dt > 0.05 {
                let drx = rx.saturating_sub(prx);
                let dtx = tx.saturating_sub(ptx);
                snap.net_dl_mbps = (drx as f64) * 8.0 / 1e6 / dt;
                snap.net_ul_mbps = (dtx as f64) * 8.0 / 1e6 / dt;
            }
        }
        self.prev_net = Some((rx, tx, now));

        if poll_nvml {
            if !self.nvml_tried {
                self.nvml_tried = true;
                self.nvml = NvmlHandle::try_open();
            }
            if let Some(nvml) = &self.nvml {
                nvml.poll(&mut snap);
            } else {
                poll_drm_gpu(&mut snap);
            }
        } else if self.nvml.is_some() {
            self.nvml = None;
            self.nvml_tried = false;
        }
        snap
    }

    fn sample_cpu(&mut self) -> f64 {
        let Ok(raw) = std::fs::read_to_string("/proc/stat") else {
            return 0.0;
        };
        let Some((total, idle)) = parse_proc_stat_cpu(&raw) else {
            return 0.0;
        };
        let pct = if let Some((pt, pi)) = self.prev_cpu {
            let dt = total.saturating_sub(pt);
            let di = idle.saturating_sub(pi);
            if dt > 0 {
                ((dt.saturating_sub(di)) as f64 / dt as f64) * 100.0
            } else {
                0.0
            }
        } else {
            0.0
        };
        self.prev_cpu = Some((total, idle));
        pct.clamp(0.0, 100.0)
    }
}

pub fn parse_proc_stat_cpu(raw: &str) -> Option<(u64, u64)> {
    let first = raw.lines().find(|l| l.starts_with("cpu "))?;
    let nums: Vec<u64> = first
        .split_whitespace()
        .skip(1)
        .filter_map(|s| s.parse::<u64>().ok())
        .collect();
    if nums.len() < 4 {
        return None;
    }
    let total: u64 = nums.iter().sum();
    let iowait = nums.get(4).copied().unwrap_or(0);
    let idle = nums[3].saturating_add(iowait);
    Some((total, idle))
}

pub fn parse_proc_meminfo(raw: &str) -> (f64, f64) {
    let mut total_kb: u64 = 0;
    let mut avail_kb: u64 = 0;
    for line in raw.lines() {
        if let Some(rest) = line.strip_prefix("MemTotal:") {
            total_kb = rest.split_whitespace().next().and_then(|s| s.parse().ok()).unwrap_or(0);
        } else if let Some(rest) = line.strip_prefix("MemAvailable:") {
            avail_kb = rest.split_whitespace().next().and_then(|s| s.parse().ok()).unwrap_or(0);
        }
    }
    if total_kb == 0 {
        return (0.0, 0.0);
    }
    let used_kb = total_kb.saturating_sub(avail_kb);
    let pct = (used_kb as f64 / total_kb as f64) * 100.0;
    let used_mb = used_kb as f64 / 1024.0;
    (pct.clamp(0.0, 100.0), used_mb)
}

fn sample_ram() -> (f64, f64) {
    let Ok(raw) = std::fs::read_to_string("/proc/meminfo") else {
        return (0.0, 0.0);
    };
    parse_proc_meminfo(&raw)
}

pub fn is_virtual_or_filter(iface: &str) -> bool {
    let low = iface.trim().to_ascii_lowercase();
    if low == "lo" {
        return true;
    }
    for pat in [
        "docker",
        "veth",
        "br-",
        "virbr",
        "tailscale",
        "wg",
        "tun",
        "tap",
        "zt",
        "dummy",
        "vmnet",
        "vboxnet",
    ] {
        if low.starts_with(pat) || low.contains(pat) {
            return true;
        }
    }
    false
}

pub fn parse_proc_net_dev(raw: &str) -> (u64, u64, u64, String) {
    let mut rx: u64 = 0;
    let mut tx: u64 = 0;
    let mut discards: u64 = 0;
    let mut nic_name = String::new();
    for line in raw.lines().skip(2) {
        let Some((iface_raw, stats)) = line.split_once(':') else {
            continue;
        };
        let iface = iface_raw.trim();
        if iface.is_empty() || is_virtual_or_filter(iface) {
            continue;
        }
        let cols: Vec<u64> = stats
            .split_whitespace()
            .filter_map(|s| s.parse::<u64>().ok())
            .collect();
        if cols.len() >= 12 {
            let r_bytes = cols[0];
            let r_drop = cols[3];
            let t_bytes = cols[8];
            let t_drop = cols[11];
            rx = rx.saturating_add(r_bytes);
            tx = tx.saturating_add(t_bytes);
            discards = discards.saturating_add(r_drop).saturating_add(t_drop);
            if nic_name.is_empty() && (r_bytes > 0 || t_bytes > 0) {
                nic_name = iface.to_string();
            }
        }
    }
    (rx, tx, discards, nic_name)
}

fn sample_net_octets() -> (u64, u64, u64, String) {
    let Ok(raw) = std::fs::read_to_string("/proc/net/dev") else {
        return (0, 0, 0, String::new());
    };
    parse_proc_net_dev(&raw)
}

fn sample_cpu_temp() -> Option<f64> {
    let hwmon_dir = Path::new("/sys/class/hwmon");
    let entries = std::fs::read_dir(hwmon_dir).ok()?;
    let preferred = ["k10temp", "coretemp", "zenpower", "cpu_thermal", "acpitz"];
    let mut best: Option<(usize, f64)> = None;
    for entry in entries.flatten() {
        let p = entry.path();
        let Ok(name_raw) = std::fs::read_to_string(p.join("name")) else {
            continue;
        };
        let name = name_raw.trim().to_ascii_lowercase();
        let Some(prio) = preferred.iter().position(|&k| name == k) else {
            continue;
        };
        if let Ok(temp_raw) = std::fs::read_to_string(p.join("temp1_input")) {
            if let Ok(millideg) = temp_raw.trim().parse::<f64>() {
                let c = millideg / 1000.0;
                if (0.0..=130.0).contains(&c) {
                    if best.map(|(bp, _)| prio < bp).unwrap_or(true) {
                        best = Some((prio, c));
                    }
                }
            }
        }
    }
    best.map(|(_, c)| c)
}

fn poll_drm_gpu(snap: &mut NativeSnapshot) {
    let drm = Path::new("/sys/class/drm");
    let Ok(entries) = std::fs::read_dir(drm) else {
        return;
    };
    for entry in entries.flatten() {
        let fname = entry.file_name();
        let Some(name) = fname.to_str() else { continue };
        if !name.starts_with("card") || name.contains('-') {
            continue;
        }
        let dev = entry.path().join("device");
        let busy_p = dev.join("gpu_busy_percent");
        if !busy_p.exists() {
            continue;
        }
        snap.nvml_available = true;
        snap.gpu_name = "DRM GPU".into();
        if let Ok(s) = std::fs::read_to_string(&busy_p) {
            if let Ok(v) = s.trim().parse::<f64>() {
                snap.gpu_util = Some(v.clamp(0.0, 100.0));
            }
        }
        if let (Ok(u_s), Ok(t_s)) = (
            std::fs::read_to_string(dev.join("mem_info_vram_used")),
            std::fs::read_to_string(dev.join("mem_info_vram_total")),
        ) {
            if let (Ok(u), Ok(t)) = (u_s.trim().parse::<f64>(), t_s.trim().parse::<f64>()) {
                if t > 0.0 {
                    snap.vram_used_mb = Some(u / (1024.0 * 1024.0));
                    snap.vram_total_mb = Some(t / (1024.0 * 1024.0));
                    snap.vram_pct = Some((u / t) * 100.0);
                }
            }
        }
        if let Ok(hw_entries) = std::fs::read_dir(dev.join("hwmon")) {
            for hw in hw_entries.flatten() {
                let hp = hw.path();
                if let Ok(ts) = std::fs::read_to_string(hp.join("temp1_input")) {
                    if let Ok(mdeg) = ts.trim().parse::<f64>() {
                        snap.gpu_temp = Some(mdeg / 1000.0);
                    }
                }
                if let Ok(ps) = std::fs::read_to_string(hp.join("power1_average")) {
                    if let Ok(uw) = ps.trim().parse::<f64>() {
                        snap.gpu_power_w = Some(uw / 1_000_000.0);
                    }
                }
                break;
            }
        }
        break;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_proc_stat_and_meminfo() {
        let stat = "cpu  100 0 50 800 50 0 0 0 0 0\ncpu0 50 0 25 400 25 0 0 0 0 0\n";
        let (total, idle) = parse_proc_stat_cpu(stat).unwrap();
        assert_eq!(total, 1000);
        assert_eq!(idle, 850);

        let mem = "MemTotal:       16384000 kB\nMemFree:         2000000 kB\nMemAvailable:    8192000 kB\n";
        let (pct, used_mb) = parse_proc_meminfo(mem);
        assert!((pct - 50.0).abs() < 0.01);
        assert!((used_mb - 8000.0).abs() < 0.01);
    }

    #[test]
    fn parses_proc_net_dev_and_filters_virtual_ifaces() {
        let net = "\
Inter-|   Receive                                                |  Transmit
 face |bytes    packets errs drop fifo frame compressed multicast|bytes    packets errs drop fifo colls carrier compressed
    lo: 1000000   100    0    0    0     0          0         0  1000000   100    0    0    0     0       0          0
docker0: 500000   50     0    0    0     0          0         0   500000   50     0    0    0     0       0          0
 enp5s0: 2048000  200    0    2    0     0          0         0  1024000   100    0    1    0     0       0          0
";
        let (rx, tx, discards, nic) = parse_proc_net_dev(net);
        assert_eq!(rx, 2048000);
        assert_eq!(tx, 1024000);
        assert_eq!(discards, 3);
        assert_eq!(nic, "enp5s0");
    }
}
