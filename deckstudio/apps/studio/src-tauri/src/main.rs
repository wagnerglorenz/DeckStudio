#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::net::{SocketAddr, TcpStream};
use std::time::Duration;
use tauri::WindowEvent;

fn sha256_hex(input: &[u8]) -> String {
    // SHA-256 simples via Windows CNG ou inline não necessário: usamos sha2? Vamos checar Cargo.toml;
    // Para manter zero dependências novas em src-tauri, usamos BLAKE3/SHA-256? Não temos sha2 em src-tauri.
    // Melhor: adicionamos sha2 = "0.10" em src-tauri/Cargo.toml!
    use sha2::{Digest, Sha256};
    let mut h = Sha256::new();
    h.update(input);
    format!("{:x}", h.finalize())
}

fn is_engine_running() -> bool {
    use std::io::{Read, Write};
    let addr: SocketAddr = "127.0.0.1:19876".parse().unwrap();
    let Ok(mut stream) = TcpStream::connect_timeout(&addr, Duration::from_millis(120)) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(200)));
    let _ = stream.set_write_timeout(Some(Duration::from_millis(200)));
    let Ok(token) = get_ipc_token() else {
        return false;
    };
    let nonce = format!(
        "{}{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    );
    let expected = sha256_hex(format!("{token}:{nonce}").as_bytes());
    let req = format!(
        "GET /api/ping?c={nonce} HTTP/1.1\r\nHost: 127.0.0.1:19876\r\nConnection: close\r\n\r\n"
    );
    if stream.write_all(req.as_bytes()).is_err() {
        return false;
    }
    let mut buf = [0u8; 512];
    let n = stream.read(&mut buf).unwrap_or(0);
    let resp = String::from_utf8_lossy(&buf[..n]);
    resp.contains(&expected)
}

fn ensure_engine_started() {
    if is_engine_running() {
        return;
    }

    let Ok(exe) = std::env::current_exe() else {
        return;
    };
    let Some(dir) = exe.parent() else {
        return;
    };

    #[cfg(windows)]
    let mut candidates = vec![
        dir.join("deck-engine.exe"),
        dir.join("binaries").join("deck-engine.exe"),
    ];
    #[cfg(not(windows))]
    let mut candidates = vec![
        dir.join("deck-engine"),
        dir.join("binaries").join("deck-engine"),
        std::path::PathBuf::from("/usr/lib/deckstudio/deck-engine"),
        std::path::PathBuf::from("/usr/bin/deck-engine"),
    ];
    #[cfg(all(debug_assertions, windows))]
    {
        candidates.push(dir.join("..\\..\\..\\..\\target\\release\\deck-engine.exe"));
        candidates.push(dir.join("..\\..\\..\\target\\release\\deck-engine.exe"));
    }
    #[cfg(all(debug_assertions, not(windows)))]
    {
        candidates.push(dir.join("../../../../target/release/deck-engine"));
        candidates.push(dir.join("../../../target/release/deck-engine"));
    }

    let Some(engine_path) = candidates.into_iter().find(|p| p.exists()) else {
        return;
    };

    let mut cmd = std::process::Command::new(&engine_path);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    if cmd.spawn().is_ok() {
        for _ in 0..15 {
            if is_engine_running() {
                break;
            }
            std::thread::sleep(Duration::from_millis(80));
        }
    }
}

#[tauri::command]
fn get_ipc_token() -> Result<String, String> {
    #[cfg(windows)]
    let p = {
        let appdata = std::env::var("APPDATA").map_err(|_| "APPDATA indisponível".to_string())?;
        std::path::PathBuf::from(appdata).join("DeckStudio").join("ipc.token")
    };
    #[cfg(not(windows))]
    let p = {
        let cfg_dir = std::env::var("XDG_CONFIG_HOME")
            .ok()
            .filter(|s| !s.trim().is_empty())
            .map(std::path::PathBuf::from)
            .or_else(|| {
                std::env::var("HOME")
                    .ok()
                    .map(|h| std::path::PathBuf::from(h).join(".config"))
            })
            .ok_or_else(|| "HOME/XDG_CONFIG_HOME indisponível".to_string())?;
        cfg_dir.join("deckstudio").join("ipc.token")
    };
    std::fs::read_to_string(p)
        .map(|s| s.trim().to_string())
        .map_err(|e| format!("Token IPC não encontrado: {e}"))
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if !(trimmed.starts_with("https://") || trimmed.starts_with("http://")) {
        return Err("Apenas URLs http:// ou https:// são permitidas".into());
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        std::process::Command::new("rundll32.exe")
            .args(["url.dll,FileProtocolHandler", trimmed])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("Falha ao abrir navegador: {e}"))?;
        return Ok(());
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(trimmed)
            .spawn()
            .map_err(|e| format!("Falha ao abrir navegador (xdg-open): {e}"))?;
        return Ok(());
    }
    #[cfg(not(any(windows, target_os = "linux")))]
    {
        Err("Abertura externa não suportada neste sistema".into())
    }
}

#[cfg(windows)]
struct SingleInstanceGuard(windows::Win32::Foundation::HANDLE);

#[cfg(windows)]
impl SingleInstanceGuard {
    /// Garante instância única do editor `deck-studio` e foca a janela existente caso já esteja aberto.
    fn acquire_or_focus_existing() -> Option<Self> {
        use windows::core::w;
        use windows::Win32::Foundation::{CloseHandle, GetLastError, ERROR_ALREADY_EXISTS};
        use windows::Win32::System::Threading::CreateMutexW;
        use windows::Win32::UI::WindowsAndMessaging::{
            FindWindowW, SetForegroundWindow, ShowWindow, SW_RESTORE,
        };

        let handle = unsafe {
            CreateMutexW(None, false, w!("Local\\DeckStudio.Editor.SingleInstance"))
        }
        .ok()?;
        let already_exists = unsafe { GetLastError() } == ERROR_ALREADY_EXISTS;
        if already_exists {
            if let Ok(hwnd) = unsafe { FindWindowW(None, w!("DeckStudio")) } {
                if !hwnd.0.is_null() {
                    unsafe {
                        let _ = ShowWindow(hwnd, SW_RESTORE);
                        let _ = SetForegroundWindow(hwnd);
                    }
                }
            }
            let _ = unsafe { CloseHandle(handle) };
            return None;
        }
        Some(Self(handle))
    }
}

#[cfg(windows)]
impl Drop for SingleInstanceGuard {
    fn drop(&mut self) {
        let _ = unsafe { windows::Win32::Foundation::CloseHandle(self.0) };
    }
}

#[cfg(target_os = "linux")]
struct SingleInstanceGuard {
    _file: std::fs::File,
}

#[cfg(target_os = "linux")]
impl SingleInstanceGuard {
    fn acquire_or_focus_existing() -> Option<Self> {
        use std::os::unix::io::AsRawFd;
        let lock_dir = std::env::var("XDG_RUNTIME_DIR")
            .ok()
            .filter(|s| !s.trim().is_empty())
            .map(std::path::PathBuf::from)
            .unwrap_or_else(std::env::temp_dir);
        let lock_path = lock_dir.join("deckstudio-editor.lock");
        let file = std::fs::OpenOptions::new()
            .create(true)
            .read(true)
            .write(true)
            .truncate(false)
            .open(&lock_path)
            .ok()?;
        let rc = unsafe { libc::flock(file.as_raw_fd(), libc::LOCK_EX | libc::LOCK_NB) };
        if rc == 0 {
            Some(Self { _file: file })
        } else {
            None
        }
    }
}

fn main() {
    #[cfg(any(windows, target_os = "linux"))]
    let Some(_single_instance_guard) = SingleInstanceGuard::acquire_or_focus_existing() else {
        return;
    };

    ensure_engine_started();

    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![get_ipc_token, open_external_url])
        .on_window_event(|_window, event| {
            // Encerra o processo do editor por completo ao fechar a janela (0 MB WebView2 em idle).
            if let WindowEvent::CloseRequested { .. } = event {
                std::process::exit(0);
            }
        })
        .run(tauri::generate_context!())
        .expect("Erro ao iniciar DeckStudio");
}
