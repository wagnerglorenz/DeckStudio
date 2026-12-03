//! Fachada cross-platform de áudio: WASAPI no Windows, PipeWire/PulseAudio (`pactl`) no Linux.

#[cfg(windows)]
mod windows;
#[cfg(target_os = "linux")]
mod linux;

use deck_core::AudioDeviceInfo;

pub fn normalize_flow(flow: &str) -> &'static str {
    if flow.trim().eq_ignore_ascii_case("capture") || flow.trim().eq_ignore_ascii_case("mic") {
        "capture"
    } else {
        "render"
    }
}

/// Resolve um dispositivo no snapshot atual usando:
/// 1) `device_id` exato; 2) `device_name` exato ou parcial; 3) padrão do `flow` apenas quando ambos vazios.
pub fn resolve_from_snapshot<'a>(
    devices: &'a [AudioDeviceInfo],
    flow: &str,
    device_id: &str,
    device_name: &str,
) -> Option<&'a AudioDeviceInfo> {
    let target_flow = normalize_flow(flow);
    let id_trim = device_id.trim();
    let name_trim = device_name.trim();

    if !id_trim.is_empty() {
        if let Some(found) = devices
            .iter()
            .find(|d| d.flow == target_flow && d.id.eq_ignore_ascii_case(id_trim))
        {
            return Some(found);
        }
    }

    if !name_trim.is_empty() {
        if let Some(exact) = devices
            .iter()
            .find(|d| d.flow == target_flow && d.name.eq_ignore_ascii_case(name_trim))
        {
            return Some(exact);
        }
        let needle = name_trim.to_lowercase();
        if let Some(partial) = devices
            .iter()
            .find(|d| d.flow == target_flow && d.name.to_lowercase().contains(&needle))
        {
            return Some(partial);
        }
    }

    if id_trim.is_empty() && name_trim.is_empty() {
        return devices
            .iter()
            .find(|d| d.flow == target_flow && d.is_default)
            .or_else(|| devices.iter().find(|d| d.flow == target_flow));
    }

    None
}

pub fn list_audio_devices() -> Vec<AudioDeviceInfo> {
    #[cfg(windows)]
    {
        windows::list_audio_devices()
    }
    #[cfg(target_os = "linux")]
    {
        linux::list_audio_devices()
    }
}

pub fn control_audio_device(
    op: &str,
    flow: &str,
    device_id: &str,
    device_name: &str,
    step: f32,
    level: Option<f32>,
) -> Result<AudioDeviceInfo, String> {
    #[cfg(windows)]
    {
        windows::control_audio_device(op, flow, device_id, device_name, step, level)
    }
    #[cfg(target_os = "linux")]
    {
        linux::control_audio_device(op, flow, device_id, device_name, step, level)
    }
}

#[cfg(target_os = "linux")]
pub fn adjust_app_audio(op: &str, process_filter: &str, step: f32) -> Result<String, String> {
    linux::adjust_app_audio(op, process_filter, step)
}
