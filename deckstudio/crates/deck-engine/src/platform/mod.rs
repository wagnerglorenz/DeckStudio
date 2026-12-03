//! Abstrações de ciclo de vida específico por sistema operacional (bandeja, single-instance).

#[cfg(target_os = "linux")]
pub mod linux_tray;
