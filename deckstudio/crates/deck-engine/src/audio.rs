//! Enumeração e controle nativo WASAPI por dispositivo de áudio (Saída: Fones/Caixas e Entrada: Microfones).

use deck_core::AudioDeviceInfo;
use windows::core::{GUID, PWSTR};
use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
use windows::Win32::Media::Audio::{
    eCapture, eMultimedia, eRender, EDataFlow, IMMDevice, IMMDeviceEnumerator, MMDeviceEnumerator,
    DEVICE_STATE_ACTIVE,
};
use windows::Win32::System::Com::StructuredStorage::{PropVariantClear, PropVariantToStringAlloc};
use windows::Win32::System::Com::{
    CoCreateInstance, CoInitializeEx, CoTaskMemFree, CoUninitialize, CLSCTX_ALL,
    COINIT_MULTITHREADED, STGM_READ,
};
use windows::Win32::UI::Shell::PropertiesSystem::{IPropertyStore, PROPERTYKEY};

const PKEY_DEVICE_FRIENDLY_NAME: PROPERTYKEY = PROPERTYKEY {
    fmtid: GUID::from_u128(0xa45c254e_df1c_4efd_8020_67d146a850e0),
    pid: 14,
};

struct ComGuard(bool);

impl Drop for ComGuard {
    fn drop(&mut self) {
        if self.0 {
            unsafe { CoUninitialize() };
        }
    }
}

unsafe fn pwstr_to_string_and_free(ptr: PWSTR) -> String {
    if ptr.is_null() {
        return String::new();
    }
    let mut len = 0usize;
    while *ptr.0.add(len) != 0 {
        len += 1;
    }
    let slice = std::slice::from_raw_parts(ptr.0, len);
    let out = String::from_utf16_lossy(slice);
    CoTaskMemFree(Some(ptr.0 as *const std::ffi::c_void));
    out
}

unsafe fn read_device_id(dev: &IMMDevice) -> Option<String> {
    let raw = dev.GetId().ok()?;
    let id = pwstr_to_string_and_free(raw);
    if id.is_empty() {
        None
    } else {
        Some(id)
    }
}

unsafe fn read_friendly_name(dev: &IMMDevice) -> String {
    let Ok(store): Result<IPropertyStore, _> = dev.OpenPropertyStore(STGM_READ) else {
        return "Dispositivo de Áudio".into();
    };
    let Ok(mut prop) = store.GetValue(&PKEY_DEVICE_FRIENDLY_NAME) else {
        return "Dispositivo de Áudio".into();
    };
    let name = match PropVariantToStringAlloc(&prop) {
        Ok(pw) => pwstr_to_string_and_free(pw),
        Err(_) => String::new(),
    };
    let _ = PropVariantClear(&mut prop);
    if name.trim().is_empty() {
        "Dispositivo de Áudio".into()
    } else {
        name
    }
}

unsafe fn read_volume_and_mute(dev: &IMMDevice) -> Option<(u8, bool)> {
    let ep: IAudioEndpointVolume = dev.Activate(CLSCTX_ALL, None).ok()?;
    let scalar = ep.GetMasterVolumeLevelScalar().ok()?.clamp(0.0, 1.0);
    let muted = ep.GetMute().ok()?.as_bool();
    Some(((scalar * 100.0).round() as u8, muted))
}

pub fn normalize_flow(flow: &str) -> &'static str {
    if flow.trim().eq_ignore_ascii_case("capture") || flow.trim().eq_ignore_ascii_case("mic") {
        "capture"
    } else {
        "render"
    }
}

fn flow_to_wasapi(flow: &str) -> EDataFlow {
    if normalize_flow(flow) == "capture" {
        eCapture
    } else {
        eRender
    }
}

/// Lista todos os dispositivos ativos de saída (`render`) e entrada (`capture`) com volume e mute atuais.
pub fn list_audio_devices() -> Vec<AudioDeviceInfo> {
    unsafe {
        let hr = CoInitializeEx(None, COINIT_MULTITHREADED);
        let _guard = ComGuard(hr.is_ok());

        let Ok(enumerator): Result<IMMDeviceEnumerator, _> =
            CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)
        else {
            return Vec::new();
        };

        let mut out = Vec::new();
        for (flow_enum, flow_name) in [(eRender, "render"), (eCapture, "capture")] {
            let default_id = enumerator
                .GetDefaultAudioEndpoint(flow_enum, eMultimedia)
                .ok()
                .and_then(|d| read_device_id(&d))
                .unwrap_or_default();

            let Ok(collection) = enumerator.EnumAudioEndpoints(flow_enum, DEVICE_STATE_ACTIVE) else {
                continue;
            };
            let count = collection.GetCount().unwrap_or(0);
            let mut group = Vec::with_capacity(count as usize);
            for i in 0..count {
                let Ok(dev) = collection.Item(i) else { continue };
                let Some(id) = read_device_id(&dev) else { continue };
                let name = read_friendly_name(&dev);
                let (volume_pct, muted) = read_volume_and_mute(&dev).unwrap_or((0, false));
                let is_default = !default_id.is_empty() && id.eq_ignore_ascii_case(&default_id);
                group.push(AudioDeviceInfo {
                    id,
                    name,
                    flow: flow_name.into(),
                    is_default,
                    volume_pct,
                    muted,
                });
            }
            group.sort_by(|a, b| {
                b.is_default
                    .cmp(&a.is_default)
                    .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
            });
            out.extend(group);
        }
        out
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

/// Executa ajuste de volume/mute em um dispositivo específico de saída (fone/caixa) ou entrada (microfone).
pub fn control_audio_device(
    op: &str,
    flow: &str,
    device_id: &str,
    device_name: &str,
    step: f32,
    level: Option<f32>,
) -> Result<AudioDeviceInfo, String> {
    unsafe {
        let hr = CoInitializeEx(None, COINIT_MULTITHREADED);
        let _guard = ComGuard(hr.is_ok());

        let enumerator: IMMDeviceEnumerator =
            CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)
                .map_err(|e| format!("MMDeviceEnumerator: {e}"))?;

        let flow_str = normalize_flow(flow);
        let flow_enum = flow_to_wasapi(flow_str);
        let default_id = enumerator
            .GetDefaultAudioEndpoint(flow_enum, eMultimedia)
            .ok()
            .and_then(|d| read_device_id(&d))
            .unwrap_or_default();

        let id_trim = device_id.trim();
        let name_trim = device_name.trim();

        let mut candidates: Vec<(AudioDeviceInfo, IMMDevice)> = Vec::new();
        let collection = enumerator
            .EnumAudioEndpoints(flow_enum, DEVICE_STATE_ACTIVE)
            .map_err(|e| format!("EnumAudioEndpoints: {e}"))?;
        let count = collection.GetCount().unwrap_or(0);
        for i in 0..count {
            let Ok(dev) = collection.Item(i) else { continue };
            let Some(id) = read_device_id(&dev) else { continue };
            let name = read_friendly_name(&dev);
            let is_default = !default_id.is_empty() && id.eq_ignore_ascii_case(&default_id);
            candidates.push((
                AudioDeviceInfo {
                    id,
                    name,
                    flow: flow_str.into(),
                    is_default,
                    volume_pct: 0,
                    muted: false,
                },
                dev,
            ));
        }

        let infos: Vec<AudioDeviceInfo> = candidates.iter().map(|(info, _)| info.clone()).collect();
        let resolved_id = resolve_from_snapshot(&infos, flow_str, id_trim, name_trim)
            .map(|d| d.id.clone())
            .ok_or_else(|| {
                let label = if !name_trim.is_empty() {
                    name_trim
                } else if !id_trim.is_empty() {
                    id_trim
                } else {
                    "padrão"
                };
                format!("Dispositivo '{label}' ({flow_str}) não encontrado ou desconectado")
            })?;

        let (mut target_info, target_dev) = candidates
            .into_iter()
            .find(|(info, _)| info.id == resolved_id)
            .ok_or_else(|| "Dispositivo resolvido indisponível".to_string())?;

        let ep: IAudioEndpointVolume = target_dev
            .Activate(CLSCTX_ALL, None)
            .map_err(|e| format!("IAudioEndpointVolume: {e}"))?;

        let cur_scalar = ep
            .GetMasterVolumeLevelScalar()
            .map_err(|e| e.to_string())?
            .clamp(0.0, 1.0);
        let cur_muted = ep.GetMute().map_err(|e| e.to_string())?.as_bool();
        let clamped_step = step.clamp(0.01, 0.50);

        match op {
            "vol_up" => {
                let next = (cur_scalar + clamped_step).min(1.0);
                ep.SetMasterVolumeLevelScalar(next, std::ptr::null())
                    .map_err(|e| e.to_string())?;
                if cur_muted {
                    let _ = ep.SetMute(false, std::ptr::null());
                }
            }
            "vol_down" => {
                let next = (cur_scalar - clamped_step).max(0.0);
                ep.SetMasterVolumeLevelScalar(next, std::ptr::null())
                    .map_err(|e| e.to_string())?;
            }
            "toggle_mute" | "mute" => {
                ep.SetMute(!cur_muted, std::ptr::null())
                    .map_err(|e| e.to_string())?;
            }
            "mute_on" => {
                ep.SetMute(true, std::ptr::null())
                    .map_err(|e| e.to_string())?;
            }
            "unmute" => {
                ep.SetMute(false, std::ptr::null())
                    .map_err(|e| e.to_string())?;
            }
            "set_volume" => {
                let raw = level.unwrap_or(0.50);
                let norm = if raw > 1.0 {
                    (raw / 100.0).clamp(0.0, 1.0)
                } else {
                    raw.clamp(0.0, 1.0)
                };
                ep.SetMasterVolumeLevelScalar(norm, std::ptr::null())
                    .map_err(|e| e.to_string())?;
                if norm > 0.0 && cur_muted {
                    let _ = ep.SetMute(false, std::ptr::null());
                }
            }
            other => return Err(format!("Operação de dispositivo de áudio inválida: {other}")),
        }

        let (new_pct, new_muted) = read_volume_and_mute(&target_dev).unwrap_or((0, false));
        target_info.volume_pct = new_pct;
        target_info.muted = new_muted;
        Ok(target_info)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_devices() -> Vec<AudioDeviceInfo> {
        vec![
            AudioDeviceInfo {
                id: "{0.0.0.00000000}.{aaaa-1111}".into(),
                name: "Headset Earphone (Astro A50 Game)".into(),
                flow: "render".into(),
                is_default: true,
                volume_pct: 72,
                muted: false,
            },
            AudioDeviceInfo {
                id: "{0.0.0.00000000}.{bbbb-2222}".into(),
                name: "Alto-falantes (Realtek USB Audio)".into(),
                flow: "render".into(),
                is_default: false,
                volume_pct: 40,
                muted: true,
            },
            AudioDeviceInfo {
                id: "{0.0.1.00000000}.{cccc-3333}".into(),
                name: "Microfone (HyperX QuadCast)".into(),
                flow: "capture".into(),
                is_default: true,
                volume_pct: 85,
                muted: false,
            },
        ]
    }

    #[test]
    fn resolves_by_id_then_name_fallback_then_default() {
        let devs = sample_devices();

        // 1. ID exato
        let by_id = resolve_from_snapshot(&devs, "render", "{0.0.0.00000000}.{bbbb-2222}", "").unwrap();
        assert_eq!(by_id.name, "Alto-falantes (Realtek USB Audio)");

        // 2. Fallback por nome quando o ID mudou de porta USB
        let by_name = resolve_from_snapshot(&devs, "capture", "{id-antigo-inexistente}", "QuadCast").unwrap();
        assert_eq!(by_name.id, "{0.0.1.00000000}.{cccc-3333}");

        // 3. Padrão do flow quando ID e nome estão vazios
        let def_render = resolve_from_snapshot(&devs, "render", "", "").unwrap();
        assert_eq!(def_render.name, "Headset Earphone (Astro A50 Game)");

        let def_mic = resolve_from_snapshot(&devs, "capture", "", "").unwrap();
        assert_eq!(def_mic.name, "Microfone (HyperX QuadCast)");

        // 4. Dispositivo específico desconectado retorna None (não altera outro fone por engano)
        assert!(resolve_from_snapshot(&devs, "render", "{nao-existe}", "Fone Bluetooth Desligado").is_none());
    }
}
