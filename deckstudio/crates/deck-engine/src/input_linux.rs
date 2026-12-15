//! Injeção de hotkeys, texto e controle de mídia no Linux (MPRIS2 D-Bus + `/dev/uinput` + fallback `xdotool`).

use std::fs::OpenOptions;
use std::io::Write;
use std::os::unix::io::AsRawFd;
use std::process::Command;
use std::sync::Mutex;

// Constantes Linux input-event-codes.h e uinput.h (x86_64/arm64)
const EV_SYN: u16 = 0x00;
const EV_KEY: u16 = 0x01;
const SYN_REPORT: u16 = 0;

const UI_SET_EVBIT: libc::c_ulong = 0x4004_5564;
const UI_SET_KEYBIT: libc::c_ulong = 0x4004_5565;
const UI_DEV_SETUP: libc::c_ulong = 0x405c_5503;
const UI_DEV_CREATE: libc::c_ulong = 0x5501;
const UI_DEV_DESTROY: libc::c_ulong = 0x5502;

#[repr(C)]
struct InputId {
    bustype: u16,
    vendor: u16,
    product: u16,
    version: u16,
}

#[repr(C)]
struct UinputSetup {
    id: InputId,
    name: [u8; 80],
    ff_effects_max: u32,
}

#[repr(C)]
struct InputEvent {
    time: libc::timeval,
    type_: u16,
    code: u16,
    value: i32,
}

struct UinputKeyboard {
    file: std::fs::File,
}

impl UinputKeyboard {
    fn open() -> Result<Self, String> {
        let file = OpenOptions::new()
            .write(true)
            .open("/dev/uinput")
            .map_err(|e| format!("Falha ao abrir /dev/uinput (instale 70-deckstudio.rules): {e}"))?;
        let fd = file.as_raw_fd();
        unsafe {
            if libc::ioctl(fd, UI_SET_EVBIT, EV_KEY as libc::c_int) < 0 {
                return Err("UI_SET_EVBIT falhou".into());
            }
            for code in 1..248 {
                let _ = libc::ioctl(fd, UI_SET_KEYBIT, code);
            }
            let mut setup = UinputSetup {
                id: InputId {
                    bustype: 0x03, // BUS_USB
                    vendor: 0x0300,
                    product: 0x1010,
                    version: 1,
                },
                name: [0u8; 80],
                ff_effects_max: 0,
            };
            let label = b"DeckStudio Virtual Keyboard";
            setup.name[..label.len()].copy_from_slice(label);
            if libc::ioctl(fd, UI_DEV_SETUP, &setup) < 0 {
                return Err("UI_DEV_SETUP falhou".into());
            }
            if libc::ioctl(fd, UI_DEV_CREATE) < 0 {
                return Err("UI_DEV_CREATE falhou".into());
            }
        }
        std::thread::sleep(std::time::Duration::from_millis(60));
        Ok(Self { file })
    }

    fn emit(&mut self, type_: u16, code: u16, value: i32) {
        let ev = InputEvent {
            time: libc::timeval {
                tv_sec: 0,
                tv_usec: 0,
            },
            type_,
            code,
            value,
        };
        let bytes = unsafe {
            std::slice::from_raw_parts(
                (&ev as *const InputEvent) as *const u8,
                std::mem::size_of::<InputEvent>(),
            )
        };
        let _ = self.file.write_all(bytes);
    }

    fn send_combo(&mut self, codes: &[u16]) {
        for &c in codes {
            self.emit(EV_KEY, c, 1);
        }
        self.emit(EV_SYN, SYN_REPORT, 0);
        std::thread::sleep(std::time::Duration::from_millis(12));
        for &c in codes.iter().rev() {
            self.emit(EV_KEY, c, 0);
        }
        self.emit(EV_SYN, SYN_REPORT, 0);
    }
}

impl Drop for UinputKeyboard {
    fn drop(&mut self) {
        unsafe {
            let _ = libc::ioctl(self.file.as_raw_fd(), UI_DEV_DESTROY);
        }
    }
}

static UINPUT_KBD: Mutex<Option<UinputKeyboard>> = Mutex::new(None);

fn parse_evdev_key(name: &str) -> Option<u16> {
    let up = name.trim().to_ascii_uppercase();
    match up.as_str() {
        "ESC" | "ESCAPE" => Some(1),
        "1" => Some(2),
        "2" => Some(3),
        "3" => Some(4),
        "4" => Some(5),
        "5" => Some(6),
        "6" => Some(7),
        "7" => Some(8),
        "8" => Some(9),
        "9" => Some(10),
        "0" => Some(11),
        "MINUS" => Some(12),
        "PLUS" => Some(13),
        "BACKSPACE" => Some(14),
        "TAB" => Some(15),
        "Q" => Some(16),
        "W" => Some(17),
        "E" => Some(18),
        "R" => Some(19),
        "T" => Some(20),
        "Y" => Some(21),
        "U" => Some(22),
        "I" => Some(23),
        "O" => Some(24),
        "P" => Some(25),
        "ENTER" | "RETURN" => Some(28),
        "CTRL" | "CONTROL" => Some(29),
        "A" => Some(30),
        "S" => Some(31),
        "D" => Some(32),
        "F" => Some(33),
        "G" => Some(34),
        "H" => Some(35),
        "J" => Some(36),
        "K" => Some(37),
        "L" => Some(38),
        "SHIFT" => Some(42),
        "Z" => Some(44),
        "X" => Some(45),
        "C" => Some(46),
        "V" => Some(47),
        "B" => Some(48),
        "N" => Some(49),
        "M" => Some(50),
        "ALT" => Some(56),
        "SPACE" => Some(57),
        "F1" => Some(59),
        "F2" => Some(60),
        "F3" => Some(61),
        "F4" => Some(62),
        "F5" => Some(63),
        "F6" => Some(64),
        "F7" => Some(65),
        "F8" => Some(66),
        "F9" => Some(67),
        "F10" => Some(68),
        "F11" => Some(87),
        "F12" => Some(88),
        "HOME" => Some(102),
        "UP" => Some(103),
        "PGUP" => Some(104),
        "LEFT" => Some(105),
        "RIGHT" => Some(106),
        "END" => Some(107),
        "DOWN" => Some(108),
        "PGDN" => Some(109),
        "DEL" | "DELETE" => Some(111),
        "WIN" | "CMD" | "SUPER" => Some(125),
        _ => None,
    }
}

pub fn send_hotkey(keys: &[String]) {
    let codes: Vec<u16> = keys.iter().take(16).filter_map(|k| parse_evdev_key(k)).collect();
    if codes.is_empty() {
        return;
    }
    if let Ok(mut guard) = UINPUT_KBD.lock() {
        if guard.is_none() {
            *guard = UinputKeyboard::open().ok();
        }
        if let Some(ref mut kbd) = *guard {
            kbd.send_combo(&codes);
            return;
        }
    }
    // Fallback X11 via xdotool caso /dev/uinput não esteja acessível
    let mapped: Vec<String> = keys
        .iter()
        .take(16)
        .map(|k| match k.trim().to_ascii_uppercase().as_str() {
            "CTRL" | "CONTROL" => "ctrl".into(),
            "ALT" => "alt".into(),
            "SHIFT" => "shift".into(),
            "WIN" | "CMD" | "SUPER" => "super".into(),
            "ENTER" | "RETURN" => "Return".into(),
            "ESC" | "ESCAPE" => "Escape".into(),
            "SPACE" => "space".into(),
            other => other.to_ascii_lowercase(),
        })
        .collect();
    let _ = Command::new("xdotool").arg("key").arg(mapped.join("+")).spawn();
}

pub fn send_text(text: &str) {
    // xdotool type funciona diretamente no X11; em Wayland tentamos wtype e depois uinput ASCII
    if Command::new("wtype").arg("--").arg(text).spawn().is_ok() {
        return;
    }
    if Command::new("xdotool")
        .args(["type", "--clearmodifiers", "--", text])
        .spawn()
        .is_ok()
    {
        return;
    }
    if let Ok(mut guard) = UINPUT_KBD.lock() {
        if guard.is_none() {
            *guard = UinputKeyboard::open().ok();
        }
        if let Some(ref mut kbd) = *guard {
            for ch in text.chars() {
                if ch == ' ' {
                    kbd.send_combo(&[57]);
                } else if ch == '\n' {
                    kbd.send_combo(&[28]);
                } else if ch.is_ascii_alphanumeric() {
                    let s = ch.to_ascii_uppercase().to_string();
                    if let Some(code) = parse_evdev_key(&s) {
                        if ch.is_ascii_uppercase() {
                            kbd.send_combo(&[42, code]);
                        } else {
                            kbd.send_combo(&[code]);
                        }
                    }
                }
            }
        }
    }
}

fn try_mpris2_dbus(method: &str) -> bool {
    let Ok(conn) = zbus::blocking::Connection::session() else {
        return false;
    };
    let Ok(names_msg) = conn.call_method(
        Some("org.freedesktop.DBus"),
        "/org/freedesktop/DBus",
        Some("org.freedesktop.DBus"),
        "ListNames",
        &(),
    ) else {
        return false;
    };
    let Ok(names) = names_msg.body().deserialize::<Vec<String>>() else {
        return false;
    };
    for bus_name in names {
        if !bus_name.starts_with("org.mpris.MediaPlayer2.") {
            continue;
        }
        if conn
            .call_method(
                Some(bus_name.as_str()),
                "/org/mpris/MediaPlayer2",
                Some("org.mpris.MediaPlayer2.Player"),
                method,
                &(),
            )
            .is_ok()
        {
            return true;
        }
    }
    false
}

pub fn send_media(op: &str) {
    match op {
        "play_pause" | "next" | "prev" | "stop" => {
            let dbus_method = match op {
                "play_pause" => "PlayPause",
                "next" => "Next",
                "prev" => "Previous",
                _ => "Stop",
            };
            if try_mpris2_dbus(dbus_method) {
                return;
            }
            let pctl_cmd = match op {
                "play_pause" => "play-pause",
                "next" => "next",
                "prev" => "previous",
                _ => "stop",
            };
            if Command::new("playerctl").arg(pctl_cmd).spawn().is_ok() {
                return;
            }
            let mpris_method = format!("org.mpris.MediaPlayer2.Player.{dbus_method}");
            let _ = Command::new("dbus-send")
                .args([
                    "--type=method_call",
                    "--dest=org.mpris.MediaPlayer2.spotify",
                    "/org/mpris/MediaPlayer2",
                    &mpris_method,
                ])
                .spawn();
        }
        "vol_up" | "vol_down" | "mute" => {
            let _ = crate::audio::control_audio_device(op, "render", "", "", 0.05, None);
        }
        _ => {}
    }
}
