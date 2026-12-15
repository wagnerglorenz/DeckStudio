//! Controle de áudio Linux via PipeWire / PulseAudio (`pactl`).

use super::{normalize_flow, resolve_from_snapshot};
use deck_core::AudioDeviceInfo;
use serde_json::Value;
use std::process::Command;

fn run_pactl(args: &[&str]) -> Result<String, String> {
    let out = Command::new("pactl")
        .args(args)
        .output()
        .map_err(|e| format!("Falha ao executar pactl: {e}"))?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(if err.is_empty() {
            format!("pactl retornou código {:?}", out.status.code())
        } else {
            err
        });
    }
    Ok(String::from_utf8_lossy(&out.stdout).to_string())
}

fn parse_default_endpoints(info_text: &str) -> (String, String) {
    let mut def_sink = String::new();
    let mut def_source = String::new();
    for line in info_text.lines() {
        if let Some(rest) = line.strip_prefix("Default Sink:") {
            def_sink = rest.trim().to_string();
        } else if let Some(rest) = line.strip_prefix("Default Source:") {
            def_source = rest.trim().to_string();
        }
    }
    (def_sink, def_source)
}

fn extract_volume_pct(v: &Value) -> u8 {
    let Some(obj) = v.get("volume").and_then(|x| x.as_object()) else {
        return 0;
    };
    let mut sum = 0f64;
    let mut count = 0usize;
    for ch in obj.values() {
        if let Some(vp) = ch.get("value_percent").and_then(|x| x.as_str()) {
            if let Ok(n) = vp.trim_end_matches('%').trim().parse::<f64>() {
                sum += n;
                count += 1;
            }
        }
    }
    if count == 0 {
        0
    } else {
        (sum / count as f64).round().clamp(0.0, 100.0) as u8
    }
}

pub fn parse_pactl_devices_json(
    json_str: &str,
    flow: &str,
    default_name: &str,
) -> Vec<AudioDeviceInfo> {
    let Ok(arr) = serde_json::from_str::<Vec<Value>>(json_str) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for item in arr {
        let Some(id) = item.get("name").and_then(|x| x.as_str()) else {
            continue;
        };
        if flow == "capture" && id.ends_with(".monitor") {
            continue;
        }
        let desc = item
            .get("description")
            .and_then(|x| x.as_str())
            .or_else(|| {
                item.get("properties")
                    .and_then(|p| p.get("device.description"))
                    .and_then(|x| x.as_str())
            })
            .unwrap_or(id);
        let muted = item.get("mute").and_then(|x| x.as_bool()).unwrap_or(false);
        let volume_pct = extract_volume_pct(&item);
        let is_default = !default_name.is_empty() && id == default_name;
        out.push(AudioDeviceInfo {
            id: id.to_string(),
            name: desc.to_string(),
            flow: flow.to_string(),
            is_default,
            volume_pct,
            muted,
        });
    }
    out.sort_by(|a, b| {
        b.is_default
            .cmp(&a.is_default)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    out
}

fn run_wpctl(args: &[&str]) -> Result<String, String> {
    let out = Command::new("wpctl")
        .args(args)
        .output()
        .map_err(|e| format!("Falha ao executar wpctl: {e}"))?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(if err.is_empty() {
            format!("wpctl retornou código {:?}", out.status.code())
        } else {
            err
        });
    }
    Ok(String::from_utf8_lossy(&out.stdout).to_string())
}

pub fn parse_wpctl_volume(output: &str) -> Option<(u8, bool)> {
    let trimmed = output.trim();
    let rest = trimmed.strip_prefix("Volume:")?.trim();
    let vol_token = rest.split_whitespace().next()?;
    let val = vol_token.parse::<f64>().ok()?;
    let muted = trimmed.contains("[MUTED]");
    Some(((val * 100.0).round().clamp(0.0, 100.0) as u8, muted))
}

fn list_wpctl_defaults() -> Vec<AudioDeviceInfo> {
    let mut out = Vec::new();
    for (id, name, flow) in [
        ("@DEFAULT_AUDIO_SINK@", "Saída Padrão (PipeWire)", "render"),
        ("@DEFAULT_AUDIO_SOURCE@", "Microfone Padrão (PipeWire)", "capture"),
    ] {
        if let Ok(txt) = run_wpctl(&["get-volume", id]) {
            if let Some((volume_pct, muted)) = parse_wpctl_volume(&txt) {
                out.push(AudioDeviceInfo {
                    id: id.to_string(),
                    name: name.to_string(),
                    flow: flow.to_string(),
                    is_default: true,
                    volume_pct,
                    muted,
                });
            }
        }
    }
    out
}

pub fn list_audio_devices() -> Vec<AudioDeviceInfo> {
    let (def_sink, def_source) = run_pactl(&["info"])
        .map(|s| parse_default_endpoints(&s))
        .unwrap_or_default();

    let mut out = Vec::new();
    if let Ok(sinks_json) = run_pactl(&["-f", "json", "list", "sinks"]) {
        out.extend(parse_pactl_devices_json(&sinks_json, "render", &def_sink));
    }
    if let Ok(sources_json) = run_pactl(&["-f", "json", "list", "sources"]) {
        out.extend(parse_pactl_devices_json(&sources_json, "capture", &def_source));
    }
    if out.is_empty() {
        out = list_wpctl_defaults();
    }
    out
}

pub fn control_audio_device(
    op: &str,
    flow: &str,
    device_id: &str,
    device_name: &str,
    step: f32,
    level: Option<f32>,
) -> Result<AudioDeviceInfo, String> {
    let flow_str = normalize_flow(flow);
    let devices = list_audio_devices();
    let target = resolve_from_snapshot(&devices, flow_str, device_id, device_name)
        .cloned()
        .ok_or_else(|| {
            let label = if !device_name.trim().is_empty() {
                device_name.trim()
            } else if !device_id.trim().is_empty() {
                device_id.trim()
            } else {
                "padrão"
            };
            format!("Dispositivo '{label}' ({flow_str}) não encontrado")
        })?;

    let kind = if flow_str == "capture" { "source" } else { "sink" };
    let vol_cmd = format!("set-{kind}-volume");
    let mute_cmd = format!("set-{kind}-mute");
    let step_pct = (step.clamp(0.01, 0.50) * 100.0).round() as i32;

    if target.id.starts_with("@DEFAULT_AUDIO_") {
        let pct_str = format!("{step_pct}%");
        match op {
            "vol_up" => {
                run_wpctl(&["set-volume", "-l", "1.0", &target.id, &format!("{pct_str}+")])?;
                if target.muted {
                    let _ = run_wpctl(&["set-mute", &target.id, "0"]);
                }
            }
            "vol_down" => {
                run_wpctl(&["set-volume", &target.id, &format!("{pct_str}-")])?;
            }
            "toggle_mute" | "mute" => {
                run_wpctl(&["set-mute", &target.id, "toggle"])?;
            }
            "mute_on" => {
                run_wpctl(&["set-mute", &target.id, "1"])?;
            }
            "unmute" => {
                run_wpctl(&["set-mute", &target.id, "0"])?;
            }
            "set_volume" => {
                let raw = level.unwrap_or(0.50);
                let pct = if raw > 1.0 {
                    raw.clamp(0.0, 100.0).round() as i32
                } else {
                    (raw.clamp(0.0, 1.0) * 100.0).round() as i32
                };
                run_wpctl(&["set-volume", &target.id, &format!("{pct}%")])?;
                if pct > 0 && target.muted {
                    let _ = run_wpctl(&["set-mute", &target.id, "0"]);
                }
            }
            other => return Err(format!("Operação de dispositivo de áudio inválida: {other}")),
        }
        let updated = list_audio_devices();
        return Ok(updated
            .into_iter()
            .find(|d| d.id == target.id && d.flow == flow_str)
            .unwrap_or(target));
    }

    match op {
        "vol_up" => {
            let next = (target.volume_pct as i32 + step_pct).min(100);
            run_pactl(&[&vol_cmd, &target.id, &format!("{next}%")])?;
            if target.muted {
                let _ = run_pactl(&[&mute_cmd, &target.id, "0"]);
            }
        }
        "vol_down" => {
            let next = (target.volume_pct as i32 - step_pct).max(0);
            run_pactl(&[&vol_cmd, &target.id, &format!("{next}%")])?;
        }
        "toggle_mute" | "mute" => {
            run_pactl(&[&mute_cmd, &target.id, "toggle"])?;
        }
        "mute_on" => {
            run_pactl(&[&mute_cmd, &target.id, "1"])?;
        }
        "unmute" => {
            run_pactl(&[&mute_cmd, &target.id, "0"])?;
        }
        "set_volume" => {
            let raw = level.unwrap_or(0.50);
            let pct = if raw > 1.0 {
                raw.clamp(0.0, 100.0).round() as i32
            } else {
                (raw.clamp(0.0, 1.0) * 100.0).round() as i32
            };
            run_pactl(&[&vol_cmd, &target.id, &format!("{pct}%")])?;
            if pct > 0 && target.muted {
                let _ = run_pactl(&[&mute_cmd, &target.id, "0"]);
            }
        }
        other => return Err(format!("Operação de dispositivo de áudio inválida: {other}")),
    }

    let updated = list_audio_devices();
    Ok(updated
        .into_iter()
        .find(|d| d.id == target.id && d.flow == flow_str)
        .unwrap_or(target))
}

pub fn adjust_app_audio(op: &str, process_filter: &str, step: f32) -> Result<String, String> {
    let target = process_filter.trim().to_ascii_lowercase();
    if target.is_empty() {
        let info = control_audio_device(op, "render", "", "", step, None)?;
        return Ok(if info.muted {
            "Master MUDO".into()
        } else {
            format!("Master {}%", info.volume_pct)
        });
    }

    if !matches!(op, "mute" | "vol_up" | "vol_down") {
        return Err(format!("Operação de áudio inválida: {op}"));
    }

    let json_str = run_pactl(&["-f", "json", "list", "sink-inputs"])?;
    let inputs: Vec<Value> = serde_json::from_str(&json_str).unwrap_or_default();
    let needle = target.strip_suffix(".exe").unwrap_or(&target);
    let step_pct = (step.clamp(0.01, 0.50) * 100.0).round() as i32;
    let mut matched = 0usize;

    for inp in inputs {
        let Some(idx) = inp.get("index").and_then(|x| x.as_u64()) else {
            continue;
        };
        let props = inp.get("properties");
        let app_bin = props
            .and_then(|p| p.get("application.process.binary"))
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        let app_name = props
            .and_then(|p| p.get("application.name"))
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_ascii_lowercase();

        if !app_bin.contains(needle) && !app_name.contains(needle) {
            continue;
        }
        matched += 1;
        let idx_str = idx.to_string();
        match op {
            "mute" => {
                run_pactl(&["set-sink-input-mute", &idx_str, "toggle"])?;
            }
            "vol_up" => {
                let cur = extract_volume_pct(&inp) as i32;
                let next = (cur + step_pct).min(100);
                run_pactl(&["set-sink-input-volume", &idx_str, &format!("{next}%")])?;
            }
            "vol_down" => {
                let cur = extract_volume_pct(&inp) as i32;
                let next = (cur - step_pct).max(0);
                run_pactl(&["set-sink-input-volume", &idx_str, &format!("{next}%")])?;
            }
            _ => {}
        }
    }

    if matched == 0 {
        return Err(format!("Nenhuma sessão de áudio ativa para '{target}'"));
    }
    Ok(format!("{target} ({op})"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_pactl_sinks_and_filters_monitors() {
        let json = r#"[
            {
                "name": "alsa_output.pci-0000_00_1f.3.analog-stereo",
                "description": "Built-in Audio Analog Stereo",
                "mute": false,
                "volume": {
                    "front-left": { "value_percent": "74%" },
                    "front-right": { "value_percent": "76%" }
                }
            },
            {
                "name": "alsa_output.pci-0000_00_1f.3.analog-stereo.monitor",
                "description": "Monitor of Built-in Audio",
                "mute": false,
                "volume": { "front-left": { "value_percent": "100%" } }
            }
        ]"#;
        let sinks = parse_pactl_devices_json(
            json,
            "render",
            "alsa_output.pci-0000_00_1f.3.analog-stereo",
        );
        assert_eq!(sinks.len(), 2);
        assert!(sinks[0].is_default);
        assert_eq!(sinks[0].volume_pct, 75);

        let sources = parse_pactl_devices_json(json, "capture", "");
        assert_eq!(sources.len(), 1); // monitor filtered out
    }

    #[test]
    fn parses_wpctl_volume_and_muted_output() {
        assert_eq!(parse_wpctl_volume("Volume: 0.72\n"), Some((72, false)));
        assert_eq!(parse_wpctl_volume("Volume: 0.45 [MUTED]"), Some((45, true)));
        assert_eq!(parse_wpctl_volume("invalid"), None);
    }
}
