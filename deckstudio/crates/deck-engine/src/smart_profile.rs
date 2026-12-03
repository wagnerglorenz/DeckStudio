//! Smart Profiles: Win32 `SetWinEventHook` no Windows; Hyprland / Sway / X11 `_NET_ACTIVE_WINDOW` no Linux.

#[cfg(windows)]
mod imp {
    use std::path::Path;
    use std::sync::{Arc, OnceLock};
    use windows::core::PWSTR;
    use windows::Win32::Foundation::{CloseHandle, HWND};
    use windows::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows::Win32::UI::Accessibility::{SetWinEventHook, UnhookWinEvent, HWINEVENTHOOK};
    use windows::Win32::UI::WindowsAndMessaging::{
        GetWindowThreadProcessId, EVENT_SYSTEM_FOREGROUND, WINEVENT_OUTOFCONTEXT,
    };

    static FOREGROUND_CB: OnceLock<Arc<dyn Fn(String) + Send + Sync>> = OnceLock::new();

    pub struct ForegroundHook {
        hook: HWINEVENTHOOK,
    }

    impl ForegroundHook {
        pub fn install<F>(cb: F) -> Option<Self>
        where
            F: Fn(String) + Send + Sync + 'static,
        {
            let _ = FOREGROUND_CB.set(Arc::new(cb));
            unsafe {
                let hook = SetWinEventHook(
                    EVENT_SYSTEM_FOREGROUND,
                    EVENT_SYSTEM_FOREGROUND,
                    None,
                    Some(win_event_proc),
                    0,
                    0,
                    WINEVENT_OUTOFCONTEXT,
                );
                if hook.is_invalid() {
                    None
                } else {
                    Some(Self { hook })
                }
            }
        }
    }

    impl Drop for ForegroundHook {
        fn drop(&mut self) {
            unsafe {
                let _ = UnhookWinEvent(self.hook);
            }
        }
    }

    unsafe extern "system" fn win_event_proc(
        _h_win_event_hook: HWINEVENTHOOK,
        _event: u32,
        hwnd: HWND,
        _id_object: i32,
        _id_child: i32,
        _id_event_thread: u32,
        _dwms_event_time: u32,
    ) {
        if hwnd.0.is_null() {
            return;
        }
        let mut pid: u32 = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if pid == 0 {
            return;
        }
        let Ok(proc_h) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) else {
            return;
        };
        let mut buf = [0u16; 512];
        let mut len = buf.len() as u32;
        if QueryFullProcessImageNameW(proc_h, PROCESS_NAME_WIN32, PWSTR(buf.as_mut_ptr()), &mut len)
            .is_ok()
        {
            let full = String::from_utf16_lossy(&buf[..len as usize]);
            if let Some(exe) = Path::new(&full).file_name().and_then(|s| s.to_str()) {
                if let Some(cb) = FOREGROUND_CB.get() {
                    cb(exe.to_string());
                }
            }
        }
        let _ = CloseHandle(proc_h);
    }
}

#[cfg(not(windows))]
mod imp {
    use std::process::Command;
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::Arc;
    use std::thread::JoinHandle;
    use std::time::Duration;

    pub struct ForegroundHook {
        stop: Arc<AtomicBool>,
        handle: Option<JoinHandle<()>>,
    }

    fn detect_active_process() -> Option<String> {
        if std::env::var_os("HYPRLAND_INSTANCE_SIGNATURE").is_some() {
            if let Ok(out) = Command::new("hyprctl").args(["activewindow", "-j"]).output() {
                if out.status.success() {
                    if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                        if let Some(pid) = v.get("pid").and_then(|x| x.as_u64()) {
                            if let Ok(comm) = std::fs::read_to_string(format!("/proc/{pid}/comm")) {
                                return Some(comm.trim().to_string());
                            }
                        }
                        if let Some(cls) = v.get("class").and_then(|x| x.as_str()) {
                            if !cls.is_empty() {
                                return Some(cls.to_string());
                            }
                        }
                    }
                }
            }
        }
        if std::env::var_os("SWAYSOCK").is_some() {
            if let Ok(out) = Command::new("swaymsg").args(["-t", "get_tree"]).output() {
                if out.status.success() {
                    if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                        if let Some(pid) = find_sway_focused_pid(&v) {
                            if let Ok(comm) = std::fs::read_to_string(format!("/proc/{pid}/comm")) {
                                return Some(comm.trim().to_string());
                            }
                        }
                    }
                }
            }
        }
        if std::env::var_os("DISPLAY").is_some() {
            if let Ok(out) = Command::new("xprop")
                .args(["-root", "_NET_ACTIVE_WINDOW"])
                .output()
            {
                if out.status.success() {
                    let s = String::from_utf8_lossy(&out.stdout);
                    if let Some(win_id) = s.split_whitespace().last() {
                        if win_id.starts_with("0x") && win_id != "0x0" {
                            if let Ok(p_out) = Command::new("xprop")
                                .args(["-id", win_id, "_NET_WM_PID"])
                                .output()
                            {
                                let ps = String::from_utf8_lossy(&p_out.stdout);
                                if let Some(pid_str) = ps.split('=').nth(1) {
                                    if let Ok(pid) = pid_str.trim().parse::<u64>() {
                                        if let Ok(comm) =
                                            std::fs::read_to_string(format!("/proc/{pid}/comm"))
                                        {
                                            return Some(comm.trim().to_string());
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        None
    }

    fn find_sway_focused_pid(node: &serde_json::Value) -> Option<u64> {
        if node.get("focused").and_then(|x| x.as_bool()) == Some(true) {
            if let Some(pid) = node.get("pid").and_then(|x| x.as_u64()) {
                return Some(pid);
            }
        }
        for key in ["nodes", "floating_nodes"] {
            if let Some(arr) = node.get(key).and_then(|x| x.as_array()) {
                for child in arr {
                    if let Some(pid) = find_sway_focused_pid(child) {
                        return Some(pid);
                    }
                }
            }
        }
        None
    }

    impl ForegroundHook {
        pub fn install<F>(cb: F) -> Option<Self>
        where
            F: Fn(String) + Send + Sync + 'static,
        {
            let has_backend = std::env::var_os("HYPRLAND_INSTANCE_SIGNATURE").is_some()
                || std::env::var_os("SWAYSOCK").is_some()
                || std::env::var_os("DISPLAY").is_some();
            if !has_backend {
                return None;
            }
            let stop = Arc::new(AtomicBool::new(false));
            let stop_t = Arc::clone(&stop);
            let handle = std::thread::Builder::new()
                .name("smart-profile-linux".into())
                .spawn(move || {
                    let mut last = String::new();
                    while !stop_t.load(Ordering::Relaxed) {
                        if let Some(cur) = detect_active_process() {
                            if !cur.is_empty() && cur != last {
                                last = cur.clone();
                                cb(cur);
                            }
                        }
                        std::thread::sleep(Duration::from_millis(600));
                    }
                })
                .ok()?;
            Some(Self {
                stop,
                handle: Some(handle),
            })
        }
    }

    impl Drop for ForegroundHook {
        fn drop(&mut self) {
            self.stop.store(true, Ordering::Relaxed);
            if let Some(h) = self.handle.take() {
                let _ = h.join();
            }
        }
    }
}

pub use imp::ForegroundHook;
