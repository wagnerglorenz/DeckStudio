//! Bandeja Linux (StatusNotifierItem via `ksni` / D-Bus puro) + loop de eventos sem GTK3.

use crate::state::EngineShared;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

static SIGNAL_EXIT: AtomicBool = AtomicBool::new(false);

extern "C" fn handle_posix_signal(_sig: libc::c_int) {
    SIGNAL_EXIT.store(true, Ordering::Relaxed);
}

fn install_signal_handlers() {
    unsafe {
        libc::signal(libc::SIGINT, handle_posix_signal as *const () as usize);
        libc::signal(libc::SIGTERM, handle_posix_signal as *const () as usize);
    }
}

struct DeckTray {
    shared: Arc<EngineShared>,
    launch_editor: fn(),
}

impl ksni::Tray for DeckTray {
    fn id(&self) -> String {
        "deckstudio-engine".into()
    }

    fn title(&self) -> String {
        let paused = self.shared.paused.load(Ordering::Relaxed);
        let hid_ok = self.shared.device.is_connected();
        if paused {
            "DeckStudio Engine (Pausado)".into()
        } else if !hid_ok {
            "DeckStudio Engine (Aguardando USB)".into()
        } else {
            "DeckStudio Engine".into()
        }
    }

    fn icon_pixmap(&self) -> Vec<ksni::Icon> {
        let mut argb = Vec::with_capacity(32 * 32 * 4);
        for y in 0..32u32 {
            for x in 0..32u32 {
                let on_border = !(3..29).contains(&x) || !(3..29).contains(&y);
                let in_key = (6..=11).contains(&x) || (13..=18).contains(&x);
                let in_row = (6..=11).contains(&y) || (13..=18).contains(&y) || (20..=25).contains(&y);
                let in_strip = (20..=25).contains(&x) && (6..=25).contains(&y);
                let (r, g, b) = if on_border {
                    (34, 211, 238)
                } else if in_strip {
                    (34, 197, 94)
                } else if in_key && in_row {
                    (56, 189, 248)
                } else {
                    (13, 17, 23)
                };
                // ARGB big-endian (network byte order) exigido pelo StatusNotifierItem
                argb.extend_from_slice(&[255, r, g, b]);
            }
        }
        vec![ksni::Icon {
            width: 32,
            height: 32,
            data: argb,
        }]
    }

    fn menu(&self) -> Vec<ksni::MenuItem<Self>> {
        use ksni::menu::*;
        let paused = self.shared.paused.load(Ordering::Relaxed);
        let pause_label = if paused { "Retomar" } else { "Pausar" };
        vec![
            StandardItem {
                label: "Abrir DeckStudio".into(),
                activate: Box::new(|this: &mut Self| (this.launch_editor)()),
                ..Default::default()
            }
            .into(),
            MenuItem::Separator,
            SubMenu {
                label: "Brilho".into(),
                submenu: [20u8, 40, 60, 80, 100]
                    .into_iter()
                    .map(|val| {
                        StandardItem {
                            label: format!("{val}%"),
                            activate: Box::new(move |this: &mut Self| this.shared.set_brightness(val)),
                            ..Default::default()
                        }
                        .into()
                    })
                    .collect(),
                ..Default::default()
            }
            .into(),
            StandardItem {
                label: pause_label.into(),
                activate: Box::new(|this: &mut Self| {
                    let next_paused = !this.shared.paused.load(Ordering::Relaxed);
                    this.shared.paused.store(next_paused, Ordering::Relaxed);
                    if next_paused {
                        this.shared.push_log("[TRAY] Renderização pausada pelo usuário".into());
                    } else {
                        this.shared.push_log("[TRAY] Renderização retomada pelo usuário".into());
                        this.shared.clear_render_cache();
                        this.shared.device.invalidate_cache();
                        this.shared.notify_redraw();
                    }
                }),
                ..Default::default()
            }
            .into(),
            MenuItem::Separator,
            StandardItem {
                label: "Reconectar / Redesenhar".into(),
                activate: Box::new(|this: &mut Self| {
                    this.shared
                        .soft_reset("Reconectar / Redesenhar acionado pela bandeja");
                }),
                ..Default::default()
            }
            .into(),
            StandardItem {
                label: "Reiniciar Engine".into(),
                activate: Box::new(|this: &mut Self| {
                    this.shared
                        .request_hard_restart("Reiniciar Engine acionado pela bandeja");
                }),
                ..Default::default()
            }
            .into(),
            MenuItem::Separator,
            StandardItem {
                label: "Sair".into(),
                activate: Box::new(|this: &mut Self| {
                    this.shared.ipc_shutdown.notify_waiters();
                    this.shared.should_exit.store(true, Ordering::Relaxed);
                }),
                ..Default::default()
            }
            .into(),
        ]
    }
}

pub fn run_linux_event_loop(shared: &Arc<EngineShared>, launch_editor: fn()) {
    use ksni::blocking::TrayMethods;

    install_signal_handlers();

    let handle = DeckTray {
        shared: Arc::clone(shared),
        launch_editor,
    }
    .spawn()
    .ok();

    let mut last_wall = std::time::SystemTime::now();
    let mut last_resume_reset = Instant::now() - Duration::from_secs(10);
    let mut last_state = (
        shared.paused.load(Ordering::Relaxed),
        shared.device.is_connected(),
    );

    while !shared.should_exit.load(Ordering::Relaxed) {
        if SIGNAL_EXIT.load(Ordering::Relaxed) {
            shared.ipc_shutdown.notify_waiters();
            shared.should_exit.store(true, Ordering::Relaxed);
            break;
        }

        let now_wall = std::time::SystemTime::now();
        let wall_jumped = now_wall
            .duration_since(last_wall)
            .map(|d| d > Duration::from_secs(12))
            .unwrap_or(false);
        last_wall = now_wall;

        if wall_jumped && last_resume_reset.elapsed() >= Duration::from_secs(3) {
            last_resume_reset = Instant::now();
            shared.soft_reset("Retorno de suspensão do sistema detectado");
        }

        let cur_state = (
            shared.paused.load(Ordering::Relaxed),
            shared.device.is_connected(),
        );
        if cur_state != last_state {
            last_state = cur_state;
            if let Some(ref h) = handle {
                h.update(|_| {});
            }
        }

        std::thread::sleep(Duration::from_millis(100));
    }

    if let Some(h) = handle {
        h.shutdown();
    }
}
