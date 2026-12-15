# Graph Report - StreamDeck  (2026-12-15)

## Corpus Check
- 173 files · ~782,552 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 2, .ico 1, .nsh 1)

## Summary
- 2136 nodes · 3876 edges · 146 communities (94 shown, 52 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 207 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d5bbd5fe`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ActionConfig
- Engine Render & Color Rules
- App.tsx
- Rust Action Execution & Input
- Engine IPC Auth & CORS
- weather.rs
- Engine Bootstrap & Config Init
- Engine Shared State & Health
- Project Rules & Security Changelog
- Legacy YAML Theme & Chart Config
- v0.3.1-v0.4.0 Releases & Themes
- System Architecture Diagram
- render.py
- Release & Impact Workflow Diagram
- sensors.py
- AIDA64 Shared Memory Reader
- v0.1.0 Initial Release Notes
- Rust OBS WebSocket Client
- Tauri App Configuration
- Native Windows Sensor Monitor
- package.json
- HID 512-Byte Protocol Constants
- updater.rs
- AjazzMonitorApp
- Engine Runtime Lifecycle Diagram
- Evolution Timeline Diagram
- Rust HID Device Manager
- steps
- Physical Click Sequence Diagram
- sensors/mod.rs
- windows.rs
- main
- AKP153EDevice
- main.py
- smarthome.rs
- with
- Legacy YAML Button Actions
- tiny-skia 3x (288->96 Lanczos3)
- 1Hz Cycle Waterfall Diagram
- DeckStudio v0.6.2 — Envio Automático para o GitHub (1 Clique, Sem Login)
- Legacy YAML Widget Definitions
- Rust Navigation & Action Dispatch
- Studio TypeScript Configuration
- Workspace Directory Tree Diagram
- input_linux.rs
- DeviceManager
- Core IPC DTOs & Types
- Hardware Compatibility & Roadmap
- Legacy YAML Sensor Tile A
- Legacy YAML Temp Sensor Tile
- Legacy YAML Sensor Tile B
- smart_profile.rs
- Engine & Core Class Diagram
- ObsClient
- Legacy YAML Sensor Tile C
- Legacy YAML Temp Tile D
- Legacy YAML Sensor Tile E
- Legacy YAML Sensor Tile F
- Legacy YAML Sensor Tile G
- HID Grid Index Mapping
- Legacy YAML Subtitle Tile A
- Legacy YAML Subtitle Tile B
- Legacy YAML Subtitle Tile C
- Rust AKP153E HID Interface
- fetch
- device_proto.py
- Legacy YAML Action Group
- Legacy YAML Gauge Tile
- native_linux.rs
- app_config (Entity: config_path PK, active_theme FK, active_profile FK, device_id FK, sources_id FK)
- DeckStudio v0.5.9 — Pacote Completo de 21 Ícones SmartHome / Tuya
- Windows Autostart Registry IPC
- default_config
- config.rs
- v0.5.1/RELEASE_NOTES.md
- Legacy YAML Group Tile
- DeckStudio v0.5.7 — Navegação Refinada, Seletor Visual de Teclas & Aba `Clima`
- Shell Target & WAV Playback
- Webhook SSRF Security Guards
- Tauri Default Capabilities
- DeckStudio SVG Logo Vector
- HID Input Report Parser
- test_sensors_and_config.py
- DeckStudio 512px App Logo
- Win32 Virtual Key Hotkeys
- v0.4.7 UI Polish Release
- Tauri Desktop App Icon
- WINMM_LIB
- Json
- v0.4.10 UI Layout Release
- v0.1.0 Thread Panic Fix
- Built-in OLED Themes Docs
- CEP Weather Lookup Feature
- DeckStudio v0.6.4 — Abertura de Links Externos no Navegador
- Rust Workspace Crates
- v0.5.2/RELEASE_NOTES.md
- v0.2.1 Local AI Pipeline
- v0.4.10 Changelog Entry
- v0.4.5 Zero Warnings Release
- v0.4.9 Borderless Buttons
- DeckStudio Tauri Crate
- sensor-doctor.sh script
- DeviceConfig
- ColorRules
- v0.5.5/RELEASE_NOTES.md
- v0.5.3/RELEASE_NOTES.md
- RELEASE_NOTES.md
- v0.5.4/RELEASE_NOTES.md
- v0.5.0/RELEASE_NOTES.md
- DeckStudio v0.6.1 — Trava Anti-Spam (3 envios/dia no GitHub)
- DeckStudio v0.6.3 — Link do YouTube no App & Diagramas Archify Atualizados
- DeckStudio v0.5.8 — Ajuste Estético no Menu Lateral
- DeckStudio v0.5.6 — Aba "Automações" (Estilo Alexa) & Segurar 2s para Desligar
- App.tsx
- bundle
- build_diagnostic_bundle_inner
- ObsClient
- ObsCmd
- DeckStudio v0.6.0 — Diagnóstico USB/HID, Comunidade GitHub & Privacidade Transparente
- SensorHub (Prioridade + NIC, 1 Hz / 0ms lock)
- linux_tray.rs
- appCatalog.ts
- ._render_once
- bundle
- actions.py
- .read
- DeckTray
- weather.py
- SmartHomeConfig
- Domain Band: layout
- postinst.sh
- cross-platform.md
- req

## God Nodes (most connected - your core abstractions)
1. `EngineShared` - 78 edges
2. `DeviceManager` - 29 edges
3. `render_all_tiles()` - 29 edges
4. `ObsClient` - 28 edges
5. `ActionConfig` - 24 edges
6. `run_action_depth()` - 23 edges
7. `AjazzMonitorApp` - 22 edges
8. `DeviceManager` - 20 edges
9. `Theme` - 19 edges
10. `monitor` - 19 edges

## Surprising Connections (you probably didn't know these)
- `tiny-skia 3x (288->96 Lanczos3)` --references--> `CANVAS_SZ`  [EXTRACTED]
  docs/archify/dataflow/deckstudio-dataflow.html → deckstudio/crates/deck-engine/src/render.rs
- `tiny-skia 3x (288->96 Lanczos3)` --references--> `downsample()`  [EXTRACTED]
  docs/archify/dataflow/deckstudio-dataflow.html → deckstudio/crates/deck-engine/src/render.rs
- `action_config (Entity: id PK, kind, target, op, program)` --cites--> `ActionConfig`  [EXTRACTED]
  docs/archify/erd/deckstudio-erd.html → deckstudio/crates/deck-core/src/config.rs
- `color_rules (Entity: config_path PK/FK, temp_yellow, temp_red, mem_yellow, mem_red)` --cites--> `ColorRules`  [EXTRACTED]
  docs/archify/erd/deckstudio-erd.html → deckstudio/crates/deck-core/src/config.rs
- `Aliases + 30 pts (GPU_TEMP, CPU_UTIL..., assinatura u64)` --references--> `SensorHub`  [EXTRACTED]
  docs/archify/dataflow/deckstudio-dataflow.html → deckstudio/crates/deck-engine/src/sensors/mod.rs

## Import Cycles
- 1-file cycle: `deckstudio/crates/deck-engine/src/smart_profile.rs -> deckstudio/crates/deck-engine/src/smart_profile.rs`

## Hyperedges (group relationships)
- **Delta Rasterization and Paced HID Tile Write Phase (4-23 ms)** — docs_archify_waterfall_deckstudio_waterfall_span_render_diff, docs_archify_waterfall_deckstudio_waterfall_span_jpeg_hid, docs_archify_waterfall_deckstudio_waterfall_service_render, docs_archify_waterfall_deckstudio_waterfall_service_device [EXTRACTED 1.00]
- **1 Hz Sensor Acquisition Phase (0-4 ms)** — docs_archify_waterfall_deckstudio_waterfall_span_aida_read, docs_archify_waterfall_deckstudio_waterfall_span_libre_skip, docs_archify_waterfall_deckstudio_waterfall_span_win32_net, docs_archify_waterfall_deckstudio_waterfall_service_sensors_aida64, docs_archify_waterfall_deckstudio_waterfall_service_sensors_librehwm, docs_archify_waterfall_deckstudio_waterfall_service_sensors_native_win [EXTRACTED 1.00]
- **Complete 35 ms Wall-Clock Cycle + HID Click Budget** — docs_archify_waterfall_deckstudio_waterfall_span_tick, docs_archify_waterfall_deckstudio_waterfall_span_aida_read, docs_archify_waterfall_deckstudio_waterfall_span_libre_skip, docs_archify_waterfall_deckstudio_waterfall_span_win32_net, docs_archify_waterfall_deckstudio_waterfall_span_render_diff, docs_archify_waterfall_deckstudio_waterfall_span_jpeg_hid, docs_archify_waterfall_deckstudio_waterfall_span_hid_click [EXTRACTED 1.00]
- **deck-engine.exe 24/7 Windows Tray Process** — docs_archify_architecture_deckstudio_architecture_ipc_api, docs_archify_architecture_deckstudio_architecture_engine_core, docs_archify_architecture_deckstudio_architecture_device_mgr, docs_archify_architecture_deckstudio_architecture_render_pipe, docs_archify_architecture_deckstudio_architecture_sensor_hub, docs_archify_architecture_deckstudio_architecture_obs_weather [EXTRACTED 1.00]
- **Hardware Key-to-Tile Render Pipeline** — docs_archify_architecture_deckstudio_architecture_hw_deck, docs_archify_architecture_deckstudio_architecture_device_mgr, docs_archify_architecture_deckstudio_architecture_engine_core, docs_archify_architecture_deckstudio_architecture_render_pipe [EXTRACTED 1.00]
- **1 Hz Multi-Source Telemetry Fallback Pipeline** — docs_archify_architecture_deckstudio_architecture_engine_core, docs_archify_architecture_deckstudio_architecture_sensor_hub, docs_archify_architecture_deckstudio_architecture_telemetry_ext [EXTRACTED 1.00]
- **DeckStudio Multi-Source Telemetry Ingestion & Fallback** — docs_archify_dataflow_deckstudio_dataflow_aida_shm, docs_archify_dataflow_deckstudio_dataflow_libre_hw, docs_archify_dataflow_deckstudio_dataflow_hwinfo_shm, docs_archify_dataflow_deckstudio_dataflow_win_nvml, docs_archify_dataflow_deckstudio_dataflow_sensor_hub [EXTRACTED 1.00]
- **DeckStudio Tile Delta Cache, 3x Supersampled Rendering & Dual Output** — docs_archify_dataflow_deckstudio_dataflow_aliases_hist, docs_archify_dataflow_deckstudio_dataflow_sig_cache, docs_archify_dataflow_deckstudio_dataflow_skia_render, docs_archify_dataflow_deckstudio_dataflow_jpeg_san, docs_archify_dataflow_deckstudio_dataflow_hid_out, docs_archify_dataflow_deckstudio_dataflow_ipc_grid [EXTRACTED 1.00]
- **DeckStudio Chronological Evolution Milestones (Fase 0 to v0.2.0)** — docs_archify_timeline_deckstudio_timeline_ev_phase0, docs_archify_timeline_deckstudio_timeline_ev_py, docs_archify_timeline_deckstudio_timeline_ev_rust, docs_archify_timeline_deckstudio_timeline_ev_opt, docs_archify_timeline_deckstudio_timeline_ev_btn, docs_archify_timeline_deckstudio_timeline_ev_v010, docs_archify_timeline_deckstudio_timeline_ev_v020 [EXTRACTED 1.00]
- **StreamDeck Repository Top-Level Containment Tree** — docs_archify_tree_deckstudio_tree_repo, docs_archify_tree_deckstudio_tree_deckstudio, docs_archify_tree_deckstudio_tree_docs_dir, docs_archify_tree_deckstudio_tree_scripts_rel, docs_archify_tree_deckstudio_tree_rules_dir, docs_archify_tree_deckstudio_tree_legacy_py [EXTRACTED 1.00]
- **DeckStudio Rust + Tauri v2 Workspace Hierarchy** — docs_archify_tree_deckstudio_tree_deckstudio, docs_archify_tree_deckstudio_tree_crate_core, docs_archify_tree_deckstudio_tree_crate_engine, docs_archify_tree_deckstudio_tree_sensors_dir, docs_archify_tree_deckstudio_tree_app_studio, docs_archify_tree_deckstudio_tree_design_sys, docs_archify_tree_deckstudio_tree_assets_dir [EXTRACTED 1.00]
- **DeckStudio Change-to-Release Happy Path Pipeline** — docs_archify_workflow_deckstudio_workflow_archify_check, docs_archify_workflow_deckstudio_workflow_edit_code, docs_archify_workflow_deckstudio_workflow_unit_tests, docs_archify_workflow_deckstudio_workflow_live_bench, docs_archify_workflow_deckstudio_workflow_update_docs, docs_archify_workflow_deckstudio_workflow_build_stage, docs_archify_workflow_deckstudio_workflow_gh_release [EXTRACTED 1.00]
- **Test/Network Failure Rollback & Fix Loop** — docs_archify_workflow_deckstudio_workflow_unit_tests, docs_archify_workflow_deckstudio_workflow_live_bench, docs_archify_workflow_deckstudio_workflow_gate_fail, docs_archify_workflow_deckstudio_workflow_fix_loop, docs_archify_workflow_deckstudio_workflow_edit_code [EXTRACTED 1.00]
- **Archify Verified Source Evidence Set (rev ba55fa1)** — docs_archify_workflow_deckstudio_workflow_repo_deckstudio, docs_archify_workflow_deckstudio_workflow_ev_rule_archify, docs_archify_workflow_deckstudio_workflow_ev_design_system, docs_archify_workflow_deckstudio_workflow_ev_evolution, docs_archify_workflow_deckstudio_workflow_ev_compatibility, docs_archify_workflow_deckstudio_workflow_ev_main_rs_tests, docs_archify_workflow_deckstudio_workflow_ev_ipc_rs_press, docs_archify_workflow_deckstudio_workflow_ev_rollback_reg, docs_archify_workflow_deckstudio_workflow_ev_release_ps1_build, docs_archify_workflow_deckstudio_workflow_ev_release_ps1_tag, docs_archify_workflow_deckstudio_workflow_ev_changelog [EXTRACTED 1.00]
- **Core Device & Night Mode Configuration Chain** — docs_archify_erd_deckstudio_erd_app_config, docs_archify_erd_deckstudio_erd_device_config, docs_archify_erd_deckstudio_erd_night_mode_config [EXTRACTED 1.00]
- **Layout Hierarchy (Profile -> Tile -> Action)** — docs_archify_erd_deckstudio_erd_profile_config, docs_archify_erd_deckstudio_erd_tile_config, docs_archify_erd_deckstudio_erd_action_config [EXTRACTED 1.00]
- **Entities Keyed by config_path (1:1 Embedded Config Sections)** — docs_archify_erd_deckstudio_erd_app_config, docs_archify_erd_deckstudio_erd_color_rules, docs_archify_erd_deckstudio_erd_obs_config, docs_archify_erd_deckstudio_erd_weather_config [EXTRACTED 1.00]
- **DeckStudio 'D' Silhouette Composition** — deckstudio_assets_logo_deckstudio_svg, deckstudio_assets_logo_lcd_key_grid, deckstudio_assets_logo_telemetry_strip, deckstudio_assets_logo_letter_d_motif [EXTRACTED 1.00]
- **Crate Isolation Boundary (deck-core vs deck-engine)** — docs_archify_class_deckstudio_class_crate_isolation, docs_archify_class_deckstudio_class_deck_core_crate, docs_archify_class_deckstudio_class_deck_engine_crate, docs_archify_class_deckstudio_class_app_config, docs_archify_class_deckstudio_class_action_config [EXTRACTED]
- **EngineShared Runtime Orchestration** — docs_archify_class_deckstudio_class_engine_shared, docs_archify_class_deckstudio_class_app_config, docs_archify_class_deckstudio_class_nav_state, docs_archify_class_deckstudio_class_device_manager, docs_archify_class_deckstudio_class_sensor_hub, docs_archify_class_deckstudio_class_obs_client, docs_archify_class_deckstudio_class_action_config [EXTRACTED]
- **Active Monitoring, Pause & Clean Shutdown Cycle** — docs_archify_lifecycle_deckstudio_lifecycle_hid_open, docs_archify_lifecycle_deckstudio_lifecycle_active_monitor, docs_archify_lifecycle_deckstudio_lifecycle_engine_paused, docs_archify_lifecycle_deckstudio_lifecycle_stopped, docs_archify_lifecycle_deckstudio_lifecycle_smartprofile_nvml, docs_archify_lifecycle_deckstudio_lifecycle_usb_hid_device [EXTRACTED]
- **Independent OBS WebSocket Recording State Machine** — docs_archify_lifecycle_deckstudio_lifecycle_active_monitor, docs_archify_lifecycle_deckstudio_lifecycle_obs_live, docs_archify_lifecycle_deckstudio_lifecycle_obs_recording, docs_archify_lifecycle_deckstudio_lifecycle_obs_paused, docs_archify_lifecycle_deckstudio_lifecycle_obs_websocket_v5, docs_archify_lifecycle_deckstudio_lifecycle_independent_obs_state [EXTRACTED]
- **Startup & Exclusive HID Guard Lifecycle** — docs_archify_lifecycle_deckstudio_lifecycle_boot, docs_archify_lifecycle_deckstudio_lifecycle_check_conflict, docs_archify_lifecycle_deckstudio_lifecycle_hid_open, docs_archify_lifecycle_deckstudio_lifecycle_conflict_exit, docs_archify_lifecycle_deckstudio_lifecycle_exclusive_hid_guard, docs_archify_lifecycle_deckstudio_lifecycle_official_ajazz_app, docs_archify_lifecycle_deckstudio_lifecycle_usb_hid_device [EXTRACTED]
- **End-to-End Physical Click -> OBS v5 -> HID & Studio Preview Sequence** — docs_archify_sequence_deckstudio_sequence_akp, docs_archify_sequence_deckstudio_sequence_reader, docs_archify_sequence_deckstudio_sequence_shared, docs_archify_sequence_deckstudio_sequence_obs, docs_archify_sequence_deckstudio_sequence_render, docs_archify_sequence_deckstudio_sequence_studio [EXTRACTED]
- **DeckStudio Hardware Deck Icon Composition** — deckstudio_assets_logo_512_deckstudio_logo, deckstudio_assets_logo_512_gradient_frame, deckstudio_assets_logo_512_key_grid_2x3, deckstudio_assets_logo_512_side_control_panel, deckstudio_assets_logo_512_action_glyphs [EXTRACTED]
- **RAM & UDP Loss Optimization Arc (252,3 MB -> 18,5–20,3 MB & 4–9% -> 0% UDP)** — docs_archify_timeline_deckstudio_timeline_ev_phase0, docs_archify_timeline_deckstudio_timeline_ajazz_official_software, docs_archify_timeline_deckstudio_timeline_ev_py, docs_archify_timeline_deckstudio_timeline_ev_opt, docs_archify_timeline_deckstudio_timeline_librehwm_nvml_cache, docs_archify_timeline_deckstudio_timeline_measured_gains [INFERRED 0.95]
- **HID 512B & Win32/NVML Hardware Abstraction** — docs_archify_class_deckstudio_class_deck_engine_crate, docs_archify_class_deckstudio_class_device_manager, docs_archify_class_deckstudio_class_akp153e_proto, docs_archify_class_deckstudio_class_sensor_hub, docs_archify_class_deckstudio_class_native_monitor [INFERRED]
- **Phase 0: Clique físico HID -> Tokio Handle** — docs_archify_sequence_deckstudio_sequence_seg_hid_to_tokio, docs_archify_sequence_deckstudio_sequence_akp, docs_archify_sequence_deckstudio_sequence_reader, docs_archify_sequence_deckstudio_sequence_shared [INFERRED]
- **Phase 1: OBS WebSocket v5 & Troca de Página** — docs_archify_sequence_deckstudio_sequence_seg_obs_page, docs_archify_sequence_deckstudio_sequence_shared, docs_archify_sequence_deckstudio_sequence_obs [INFERRED]
- **Phase 2: Render Diff -> HID 512B + Preview** — docs_archify_sequence_deckstudio_sequence_seg_render_hid, docs_archify_sequence_deckstudio_sequence_shared, docs_archify_sequence_deckstudio_sequence_render, docs_archify_sequence_deckstudio_sequence_akp, docs_archify_sequence_deckstudio_sequence_studio [INFERRED]

## Communities (146 total, 52 thin omitted)

### Community 0 - "ActionConfig"
Cohesion: 0.10
Nodes (21): ActionConfig, AudioApp, AudioDevice, Brightness, Folder, FolderBack, Hotkey, Media (+13 more)

### Community 1 - "Engine Render & Color Rules"
Cohesion: 0.09
Nodes (50): DynKind, Button, Clock, CpuHealth, GpuHealth, NavNext, NavPrev, NetStrip (+42 more)

### Community 2 - "App.tsx"
Cohesion: 0.09
Nodes (33): ActionConfig, ActionStep, AppConfig, AudioDeviceInfo, AutostartStatus, BackupCandidate, ColorRules, CompatibilityReportResponse (+25 more)

### Community 4 - "Engine IPC Auth & CORS"
Cohesion: 0.05
Nodes (25): auth_and_host_middleware(), build_cors_layer(), build_ipc_router(), constant_time_eq(), CREATE_NO_WINDOW, DAILY_GITHUB_SUBMIT_LIMIT, FEEDBACK_WORKER_URL, get_audio_devices() (+17 more)

### Community 5 - "weather.rs"
Cohesion: 0.16
Nodes (16): BrasilApiCepResp, BrasilApiCoords, BrasilApiLocation, lookup_brazil_cep(), normalize_cep(), normalize_cep_formats_valid_and_rejects_invalid(), OmCurrent, OmDaily (+8 more)

### Community 6 - "Engine Bootstrap & Config Init"
Cohesion: 0.06
Nodes (12): build_v1_press_packet(), button_visual_state(), os_thread_button_dispatch_does_not_panic(), POWER_RESUME_FLAG, short_scene(), simulate_all_buttons_monitor_and_obs_pages(), start_mock_obs_v5(), test_audio_device_dynamic_visual_state() (+4 more)

### Community 7 - "Engine Shared State & Health"
Cohesion: 0.10
Nodes (6): append_engine_log(), current_process_ram_mb(), current_session_type(), EngineShared, NavState, TimerState

### Community 8 - "Project Rules & Security Changelog"
Cohesion: 0.07
Nodes (29): Release & Archify Impact Mandatory Rules, DeckStudio Changelog, v0.4.1-v0.4.4 Security Hardening & Mutual IPC Proof, v0.2.0 Brand Identity, Design System & Archify Suite, v0.3.0 Windows NSIS Installer, Auto-Boot & Sensor Doctor, v0.4.0 Long Press, WASAPI Mixer, Pomodoro & Backup, v0.4.7 Hardware Graphite Visual Polish, Studio WebView Entry HTML (index.html) (+21 more)

### Community 9 - "Legacy YAML Theme & Chart Config"
Cohesion: 0.05
Nodes (37): active_theme, background, chart, style, temp_colors, text, device, brightness (+29 more)

### Community 10 - "v0.3.1-v0.4.0 Releases & Themes"
Cohesion: 0.06
Nodes (33): DeckStudio v0.3.1, Mini Key Creator & Copy/Paste Keys, High-Contrast OLED Button Surface & Drop-Shadow (JPEG 95 <= 10 KiB), 3 New Themes (Cyberpunk Night City, Matrix Terminal TTY, Obsidian Studio Pro), 45+ Vector App & System Icons, Backup & Smart Auto-Restore (AppData, Documents, Export/Import .json), DeckStudio v0.4.0, Long Press (>= 500ms) Secondary Action (+25 more)

### Community 11 - "System Architecture Diagram"
Cohesion: 0.08
Nodes (34): config.json (%APPDATA%\DeckStudio), deck-engine.exe (Rust 24/7 — Bandeja Windows), DeviceManager (akp-writer + akp-reader), DeckStudio — Arquitetura do Sistema (Opção 2), EngineShared + Actions (Tokio rt + Bandeja, 19 MB WS), AIDA64 SHM + vigia (deckstudio/crates/deck-engine/src/sensors/aida64.rs:42-85), App React + DS (deckstudio/apps/studio/src/App.tsx:1-32), Boot e loops (deckstudio/crates/deck-engine/src/main.rs:398-489) (+26 more)

### Community 12 - "render.py"
Cohesion: 0.15
Nodes (17): _bevel_keycap(), _catmull_rom(), _cpu_chip_base(), _downsample(), _hex_to_rgb(), render_compact_health_tile(), render_cpu_chip_tile(), _render_llm_dash_card() (+9 more)

### Community 13 - "Release & Impact Workflow Diagram"
Cohesion: 0.10
Nodes (32): Matriz Archify (Avaliar impacto, obrigatório), release.ps1 (Release + ZIP + SHA256), Info Card: Entregáveis por Versão (Portable ZIP, deck-engine.exe, deck-studio.exe, SHA256SUMS.txt, Git tag, GitHub Release), DeckStudio — Fluxo de Mudança, Impacto, Testes e Release (Archify Workflow Diagram), Código + DS (Rust / Tauri / Tokens), Evidence: CHANGELOG.md (L1-L29: Registro CHANGELOG), Evidence: docs/COMPATIBILITY.md (L1-L34: Matriz compatibilidade), Evidence: docs/DESIGN_SYSTEM.md (L1-L26: Regras Design System) (+24 more)

### Community 14 - "sensors.py"
Cohesion: 0.18
Nodes (7): _get_if_octets(), _IFROW, _MBI, read_aida_raw(), main(), _MBI, read_aida_raw()

### Community 15 - "AIDA64 Shared Memory Reader"
Cohesion: 0.17
Nodes (7): cstr_latin1(), HWINFO_SIG, HwinfoHeader, HwinfoReading, parse_hwinfo_bytes(), read_hwinfo_shm(), try_read_map()

### Community 16 - "v0.1.0 Initial Release Notes"
Cohesion: 0.07
Nodes (28): AJAZZ AKP153E (VID 0x0300, PID 0x1010, 512-byte HID, 5x3 + 3x1), deck-engine.exe, deck-studio.exe, DeckStudio v0.1.0, OBS WebSocket v5 Controls, Open-Meteo Weather, Option 2 Architecture (24/7 Rust Engine + On-Demand Tauri v2 Editor), rollback/restore_stream_dock_ajazz.reg (+20 more)

### Community 17 - "Rust OBS WebSocket Client"
Cohesion: 0.12
Nodes (5): ObsClient, ObsSceneItem, ObsState, send_req(), sha256_b64()

### Community 18 - "Tauri App Configuration"
Cohesion: 0.12
Nodes (15): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+7 more)

### Community 19 - "Native Windows Sensor Monitor"
Cohesion: 0.13
Nodes (10): ft_u64(), is_virtual_or_filter(), NativeMonitor, NativeSnapshot, NvmlHandle, NvmlMemory, NvmlUtilization, sample_net_octets() (+2 more)

### Community 20 - "package.json"
Cohesion: 0.06
Nodes (42): dependencies, react@^19.0.0, react-dom@^19.0.0, devDependencies, @tauri-apps/cli@^2.5.0, @types/react@^19.0.0, @types/react-dom@^19.0.0, typescript@^5.7.0 (+34 more)

### Community 21 - "HID 512-Byte Protocol Constants"
Cohesion: 0.08
Nodes (19): BUTTON_IMAGE_MAX_SIZE, classifies_known_and_unknown_stream_decks(), classify_hid_device(), CMD_BACKLIGHT, CMD_CLEAR_ALL, CMD_FLUSH_BUFFER, CMD_IMG_ANNOUNCE, CMD_INIT (+11 more)

### Community 22 - "updater.rs"
Cohesion: 0.16
Nodes (17): check_for_update(), CURRENT_VERSION, download_and_install_update(), extract_sha256_for_file(), extracts_sha256_from_sums_file(), has_suspicious_url_parts(), is_newer_version(), is_trusted_download_url() (+9 more)

### Community 24 - "Engine Runtime Lifecycle Diagram"
Cohesion: 0.17
Nodes (19): Monitorando (1Hz + SmartProfile · NVML standby), Boot (Tokio + config.json), Conflito HID (Toolhelp32), Abortado (App oficial ativo · saída segura), DeckStudio — Ciclo de Vida em Execução (Engine + HID + OBS), Pausado (Render suspenso), HID Aberto (512B + brilho), OBS Conectado (WS v5 :4455 · op=5 eventos) (+11 more)

### Community 25 - "Evolution Timeline Diagram"
Cohesion: 0.16
Nodes (21): Official AJAZZ QtWebEngine Software (252,3 MB RAM, +13k irq/s), AKP153E 512B HID Protocol & 6x3 Calibration, akp-reader OS Thread (rt_handle + catch_unwind), DeckStudio — Linha do Tempo de Evolução (Fase 0 até v0.2.0) Archify Timeline Diagram, Fix akp-reader + Sim 16/16 (2026-11-19 11:46 UTC-03:00 — OS thread panic fix via rt_handle + catch_unwind, 16 Mock OBS v5 tests), Otimização 19 MB & 0% UDP (2026-11-19 11:32 UTC-03:00 — 30s LibreHWM backoff, NVML standby, render cache), Fase 0: gargalo AJAZZ oficial (2026-11-18 12:00 UTC-03:00 — 252,3 MB, +13k irq/s, 4–9% UDP loss at 300 Mbps), Protótipo Python 0% UDP (2026-11-18 18:00 UTC-03:00 — AKP153E 512B protocol & 6x3 calibration, 0% loss in 3/3 rounds) (+13 more)

### Community 26 - "Rust HID Device Manager"
Cohesion: 0.20
Nodes (4): DeviceManager, mark_disconnected(), PendingState, StatusCallback

### Community 27 - "steps"
Cohesion: 0.09
Nodes (28): jobs, rust, studio-frontend, os, name, on, workflow_dispatch, name (+20 more)

### Community 28 - "Physical Click Sequence Diagram"
Cohesion: 0.20
Nodes (18): AKP153E (HID 0300:1010), DeckStudio — Sequência de Clique Físico, OBS v5 e Atualização HID (Archify Sequence Diagram), ObsClient v5 (WS 127.0.0.1:4455), akp-reader (Thread OS), Render + Writer (tiny-skia + blake3), Segment 0: Clique físico HID -> Tokio Handle, Segment 1: OBS WebSocket v5 & Troca de Página, Segment 2: Render Diff -> HID 512B + Preview (+10 more)

### Community 29 - "sensors/mod.rs"
Cohesion: 0.07
Nodes (24): ensure_engine_started(), get_ipc_token(), is_engine_running(), main(), sha256_hex(), SingleInstanceGuard, fetch_librehwm(), is_loopback_librehwm_url() (+16 more)

### Community 30 - "windows.rs"
Cohesion: 0.07
Nodes (28): adjust_app_audio(), control_audio_device(), extract_volume_pct(), list_audio_devices(), list_wpctl_defaults(), parse_default_endpoints(), parse_pactl_devices_json(), parse_wpctl_volume() (+20 more)

### Community 31 - "main"
Cohesion: 0.14
Nodes (6): generate_and_persist_ipc_token(), launch_studio_editor(), main(), make_tray_icon(), PowerResumeWatcher, SingleInstanceGuard

### Community 33 - "main.py"
Cohesion: 0.13
Nodes (9): AppConfig, DeviceConfig, load_config(), ObsConfig, _parse_theme(), WeatherConfig, _tray_icon_image(), format_rate_human() (+1 more)

### Community 34 - "smarthome.rs"
Cohesion: 0.15
Nodes (11): call_ha_service(), CONTROLLABLE_DOMAINS, parse_ha_states(), parses_ha_states_and_resolves_services(), resolve_ha_service(), resolve_safe_smarthome_client(), resolve_token(), SmartHomeClient (+3 more)

### Community 35 - "with"
Cohesion: 0.09
Nodes (30): runs-on, steps, runs-on, steps, jobs, build-linux, build-windows, publish-release (+22 more)

### Community 36 - "Legacy YAML Button Actions"
Cohesion: 0.16
Nodes (16): action, type, widget, action, icon, subtitle, title, type (+8 more)

### Community 37 - "tiny-skia 3x (288->96 Lanczos3)"
Cohesion: 0.24
Nodes (12): CANVAS_SZ, Aliases + 30 pts (GPU_TEMP, CPU_UTIL..., assinatura u64), AKP153E USB HID (blake3 + 512B), Preview Editor (PNG base64 :19876), sanitize_jpeg (RGB -90° <=10KB, sem EXIF/ICC), DeckStudio — Pipeline de Telemetria, Cache e Renderização HID, Cache Delta Tile (Pula tiles iguais, pula CPU), tiny-skia 3x (288->96 Lanczos3) (+4 more)

### Community 38 - "1Hz Cycle Waterfall Diagram"
Cohesion: 0.17
Nodes (16): DeckStudio 1 Hz Cycle & HID Click Temporal Budget (35 ms / 1000 ms), OBS (Offline State & Nav/OBS Click Target), akp-reader (OS HID Click Reader Thread + rt_handle / rt.spawn), deck-engine (deckstudio/crates/deck-engine/src/main.rs L527-L542 Loop sensores e render), device (akp-writer Queue, sanitize_jpeg, blake3, HID 512B), render (tiny-skia Rasterizer + Delta Tile Cache), sensors/aida64 (AIDA64_SensorValues Shared Memory + FNV Hash), sensors/librehwm (HTTP Sensor Client with 30s Offline Backoff) (+8 more)

### Community 40 - "Legacy YAML Widget Definitions"
Cohesion: 0.16
Nodes (15): widget, type, widget, type, widget, type, widget, 5,0 (+7 more)

### Community 41 - "Rust Navigation & Action Dispatch"
Cohesion: 0.20
Nodes (12): execute_action(), NavCmd, AudioDeviceUpdated, Brightness, Folder, FolderBack, Page, Theme (+4 more)

### Community 42 - "Studio TypeScript Configuration"
Cohesion: 0.14
Nodes (13): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+5 more)

### Community 43 - "Workspace Directory Tree Diagram"
Cohesion: 0.18
Nodes (13): apps/studio (Tauri v2) — 0 MB Idle React/TS Editor (src-tauri/src/main.rs), assets/ — logo.svg + icon.ico, crates/deck-core — Config, IPC DTOs & Importer (deck-core/src/lib.rs), crates/deck-engine — 24/7 HID + OBS + IPC Daemon (deck-engine/src/main.rs), deckstudio/ — Rust + Tauri v2 Workspace (deckstudio/Cargo.toml), src/design-system/ — tokens.css + components.tsx (design-system/index.ts), DeckStudio Module Structure & Repository Containment Tree Diagram (Archify), docs/ — Compatibility, Design System, Evolution, Archify (COMPATIBILITY.md) (+5 more)

### Community 44 - "input_linux.rs"
Cohesion: 0.10
Nodes (18): EV_KEY, EV_SYN, InputEvent, InputId, parse_evdev_key(), send_hotkey(), send_media(), send_text() (+10 more)

### Community 45 - "DeviceManager"
Cohesion: 0.13
Nodes (7): DeviceManager, InputAction, FakeProto, test_button_callback_receives_grid_key(), test_deduplicates_identical_tiles(), test_rate_limits_bursts(), main()

### Community 46 - "Core IPC DTOs & Types"
Cohesion: 0.11
Nodes (20): AudioDeviceInfo, AutostartStatus, CompatibilityReportResponse, DiagnosticBundle, DiagnosticBundleRequest, DiagnosticHealthSummary, DiagnosticSubmitResponse, EngineHealth (+12 more)

### Community 47 - "Hardware Compatibility & Roadmap"
Cohesion: 0.15
Nodes (13): v0.4.11 HID Auto-Reconnect, Tray Pause & Rotating Log, v0.4.6 Brand Decoupling & classic_spark Rename, AJAZZ AKP153E (0x0300:0x1010, Verified Hardware), Safe HID 512-Byte Protocol & 96x96 JPEG Constraints, Mirabox OEM Candidate Family (AKP153, HSV293S, 293V3, Rebadges), Rotary Encoder Hardware Roadmap (AKP03, VSDinside N3/N4), Python Prototype (ajazz-monitor / legacy_monitor), Legacy Python Prototype Dependencies (requirements.txt) (+5 more)

### Community 48 - "Legacy YAML Sensor Tile A"
Cohesion: 0.17
Nodes (13): action, group, icon, id, max, min, state, style (+5 more)

### Community 49 - "Legacy YAML Temp Sensor Tile"
Cohesion: 0.17
Nodes (13): action, group, icon, id, is_temp, max, min, state (+5 more)

### Community 50 - "Legacy YAML Sensor Tile B"
Cohesion: 0.17
Nodes (13): action, group, icon, id, max, min, state, title (+5 more)

### Community 51 - "smart_profile.rs"
Cohesion: 0.11
Nodes (5): detect_active_process(), find_sway_focused_pid(), FOREGROUND_CB, ForegroundHook, win_event_proc()

### Community 52 - "Engine & Core Class Diagram"
Cohesion: 0.38
Nodes (13): ActionConfig (Enumeration · Ações executáveis: Page/Folder/FolderBack, Obs, Hotkey/Run/MultiAction) [deck-core/src/config.rs:146-170], Akp153eProto (Class · Protocolo USB HID 512B; attrs: dev, pressed_v2; methods: set_button_jpeg, read_event) [deck-engine/src/hid_proto.rs:129-234], AppConfig (Record · deck-core::config; attrs: device: DeviceConfig, sensor_sources: SensorSourcesConfig, profiles: BTreeMap<ProfileConfig>) [deck-core/src/config.rs:7-18], Isolamento entre Crates (Architectural Note), deck-core Crate (serde DTOs without Win32 or HID dependencies), deck-engine Crate (encapsulates HID 512B, Win32, NVML, and vector rendering), DeviceManager (Class · Fila limitada + threads writer/reader; attrs: state, stop; methods: start, queue_grid_image) [deck-engine/src/device.rs:48-175], DeckStudio — Structs e Contratos Principais em Rust (Archify Class Diagram, wagnerglorenz/DeckStudio @ ba55fa1) (+5 more)

### Community 53 - "ObsClient"
Cohesion: 0.10
Nodes (6): ActionDispatcher, PageManager, _DummyDevice, _DummyObs, test_page_navigation_and_obs_actions(), test_record_two_tap_confirmation_and_pause()

### Community 54 - "Legacy YAML Sensor Tile C"
Cohesion: 0.18
Nodes (12): group, icon, id, max, min, style, subtitle, title (+4 more)

### Community 55 - "Legacy YAML Temp Tile D"
Cohesion: 0.18
Nodes (12): group, icon, id, is_temp, max, min, subtitle, title (+4 more)

### Community 56 - "Legacy YAML Sensor Tile E"
Cohesion: 0.18
Nodes (12): group, icon, id, max, min, style, subtitle, title (+4 more)

### Community 57 - "Legacy YAML Sensor Tile F"
Cohesion: 0.18
Nodes (12): group, icon, id, max, min, style, subtitle, title (+4 more)

### Community 58 - "Legacy YAML Sensor Tile G"
Cohesion: 0.18
Nodes (12): group, icon, id, max, min, style, subtitle, title (+4 more)

### Community 59 - "HID Grid Index Mapping"
Cohesion: 0.18
Nodes (4): grid_mapping_matches_akp153e_photo(), grid_to_index(), index_to_grid(), DEFAULT_TILE_SIZE

### Community 60 - "Legacy YAML Subtitle Tile A"
Cohesion: 0.20
Nodes (11): group, icon, id, max, min, subtitle, title, type (+3 more)

### Community 61 - "Legacy YAML Subtitle Tile B"
Cohesion: 0.20
Nodes (11): group, icon, id, max, min, subtitle, title, type (+3 more)

### Community 62 - "Legacy YAML Subtitle Tile C"
Cohesion: 0.20
Nodes (11): group, icon, id, max, min, subtitle, title, type (+3 more)

### Community 65 - "device_proto.py"
Cohesion: 0.09
Nodes (13): find_official_app_processes(), find_vendor_hid_path(), parse_input_report(), SafeCommand, sanitize_image(), main(), test_parse_input_report(), test_sanitize_high_entropy_noise_fits_under_10kb() (+5 more)

### Community 66 - "Legacy YAML Action Group"
Cohesion: 0.36
Nodes (10): action, action, action, action, action, action, action, action (+2 more)

### Community 67 - "Legacy YAML Gauge Tile"
Cohesion: 0.20
Nodes (10): group, id, max, min, title, type, unit, widget (+2 more)

### Community 68 - "native_linux.rs"
Cohesion: 0.16
Nodes (15): is_virtual_or_filter(), NativeMonitor, NativeSnapshot, NvmlHandle, NvmlMemory, NvmlUtilization, parse_proc_meminfo(), parse_proc_net_dev() (+7 more)

### Community 69 - "app_config (Entity: config_path PK, active_theme FK, active_profile FK, device_id FK, sources_id FK)"
Cohesion: 0.17
Nodes (11): SensorSourcesConfig, WeatherConfig, app_config (Entity: config_path PK, active_theme FK, active_profile FK, device_id FK, sources_id FK), DeckStudio — Modelo de Configuração Persistente (AppConfig) ERD, color_rules (Entity: config_path PK/FK, temp_yellow, temp_red, mem_yellow, mem_red), Domain Band: telemetry, Domain Band: visual, obs_config (Entity: config_path PK/FK, host, port, password_env, password) (+3 more)

### Community 71 - "Windows Autostart Registry IPC"
Cohesion: 0.27
Nodes (10): AutostartUpdate, build_autostart_status(), get_autostart(), linux_autostart_file(), post_autostart(), reg_value_exists(), resolve_exe_paths(), set_desktop_autostart() (+2 more)

### Community 72 - "default_config"
Cohesion: 0.22
Nodes (10): AppConfig, default_config(), default_config_roundtrip(), default_themes(), default_update_feed_url(), load_or_create_config(), ObsConfig, SmartProfileRule (+2 more)

### Community 73 - "config.rs"
Cohesion: 0.24
Nodes (11): backup_search_paths(), BackupCandidate, button_tile(), find_previous_backups(), import_stream_dock_manifest_json(), import_stream_dock_manifest_parses_actions(), ProfileConfig, sensor_tile() (+3 more)

### Community 75 - "Legacy YAML Group Tile"
Cohesion: 0.25
Nodes (8): group, id, max, min, title, type, unit, 0,2

### Community 77 - "Shell Target & WAV Playback"
Cohesion: 0.25
Nodes (8): detects_shell_targets_for_urls_and_shortcuts(), expand_env_vars(), expand_env_vars_strips_quotes_and_resolves(), has_unc_or_device_prefix(), is_shell_target(), play_wav_async(), spawn_program(), webhook_ssrf_and_soundboard_guards_work()

### Community 78 - "Webhook SSRF Security Guards"
Cohesion: 0.43
Nodes (4): is_metadata_or_internal_ipc(), is_private_or_special_ip(), is_safe_webhook_url(), resolve_safe_webhook()

### Community 79 - "Tauri Default Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 80 - "DeckStudio SVG Logo Vector"
Cohesion: 0.60
Nodes (6): Dark Slate & Cyan-Sky-Green Gradient Palette (bgGrad, accentBorder, stripGrad, tileGlow), DeckStudio App Logo SVG (512x512), 2x3 LCD Key Grid (Dial, Sparkline, Pill, Dot, Bars, Play Icons), Stylized 'D' Silhouette Motif, Outer Rounded Squircle Container and Inner Bevel, Right Vertical Telemetry Strip with Mini Status Widgets

### Community 81 - "HID Input Report Parser"
Cohesion: 0.40
Nodes (5): InputAction, Press, Release, parse_input_report(), parse_input_v1_and_v2()

### Community 82 - "test_sensors_and_config.py"
Cohesion: 0.15
Nodes (9): _draw_button_icon(), _font(), render_button_tile(), render_clock_tile(), render_net_strip_tile(), render_obs_status_tile(), render_weather_tile(), test_render_tiles_sanitize_cleanly() (+1 more)

### Community 83 - "DeckStudio 512px App Logo"
Cohesion: 0.40
Nodes (5): Action Key Glyphs (Arc, Chart, Pill, Record Dot, Bars, Play), DeckStudio 512x512 App Icon Logo, Cyan-Blue-Green Gradient Rounded Square Border, 2x3 Stylized Stream Deck Key Button Grid, Right-Side Vertical Control Strip with Concentric Dial

### Community 84 - "Win32 Virtual Key Hotkeys"
Cohesion: 0.67
Nodes (3): parse_vk(), send_hotkey(), send_vk_combo()

### Community 85 - "v0.4.7 UI Polish Release"
Cohesion: 0.67
Nodes (3): DeckStudio v0.4.7, Refined Typography (400/500/600, tabular-nums), 4px Grid & :focus-visible, UiIcon Line Icons & Neutral Graphite Hairline Palette

### Community 86 - "Tauri Desktop App Icon"
Cohesion: 0.67
Nodes (3): DeckStudio Tauri Application Icon, Vertical Control Strip / Dial Panel Motif, 2x3 Stylized Stream Deck Key Grid Motif (Spinner, Sparkline, Dash, Record Dot, Bars, Play)

### Community 88 - "Json"
Cohesion: 0.13
Nodes (28): save_config(), apply_imported_config(), BackupPackage, get_backup_export(), get_compatibility_scan(), get_config(), get_ping(), get_smarthome_entities() (+20 more)

### Community 89 - "v0.4.10 UI Layout Release"
Cohesion: 0.67
Nodes (3): DeckStudio v0.4.10, Sources Tab Title Wrapping, Window Responsiveness & Live Sensor List Vertical Resize, Theme Selector Immediate Dropdown Label Update

### Community 105 - "DeviceConfig"
Cohesion: 0.43
Nodes (5): DeviceConfig, NightModeConfig, device_config (Entity: id PK, brightness, refresh_ms, max_tiles_per_s, night_mode_id FK), Domain Band: core, night_mode_config (Entity: id PK, enabled, day_hour, day_brightness, night_hour, night_brightness)

### Community 116 - "App.tsx"
Cohesion: 0.10
Nodes (10): api, App(), buildSmartHomeHoldOffAction(), GRID_KEYS, LIBRARY_TEMPLATES, STRIP_KEYS, suggestSmartHomeIcon(), TabId (+2 more)

### Community 117 - "bundle"
Cohesion: 0.10
Nodes (21): bundleMediaFramework, bundle, active, icon, linux, resources, targets, depends (+13 more)

### Community 118 - "build_diagnostic_bundle_inner"
Cohesion: 0.33
Nodes (6): build_diagnostic_bundle_inner(), build_github_issue_url(), count_today_diagnostics(), percent_encode_query(), post_diagnostic_bundle(), post_feedback_submit()

### Community 120 - "ObsCmd"
Cohesion: 0.14
Nodes (14): ObsCmd, Reconnect, SaveReplay, SetScene, SetSourceEnabled, ToggleMute, ToggleRecord, ToggleRecordPause (+6 more)

### Community 122 - "SensorHub (Prioridade + NIC, 1 Hz / 0ms lock)"
Cohesion: 0.48
Nodes (6): AIDA64 SHM (AIDA64_SensorValues, 79 sensores), HWiNFO64 SHM (HWiNFO_SENS_SM2, estruturas C), LibreHWM HTTP (:8085/data.json, backoff 30s), SensorHub (Prioridade + NIC, 1 Hz / 0ms lock), Stage 01 / Fontes, Win32 + NVML (GetIfTable + nvml.dll, standby GPU)

### Community 124 - "linux_tray.rs"
Cohesion: 0.23
Nodes (6): handle_posix_signal(), install_signal_handlers(), LINUX_POWER_RESUME, run_linux_event_loop(), SIGNAL_EXIT, spawn_logind_resume_watcher()

### Community 125 - "appCatalog.ts"
Cohesion: 0.22
Nodes (6): PAGE_TEMPLATES, PageTemplate, POPULAR_APPS, POPULAR_APPS_LINUX, PopularAppPreset, TileConfig

### Community 126 - "._render_once"
Cohesion: 0.13
Nodes (4): format_mbps(), parse_aida_xml(), SensorStore, test_parse_aida_xml_and_format()

### Community 127 - "bundle"
Cohesion: 0.14
Nodes (13): bundle, icon, resources, targets, windows, displayLanguageSelector, installerHooks, installerIcon (+5 more)

### Community 129 - ".read"
Cohesion: 0.28
Nodes (7): Aida64Reader, AidaSensorItem, extract_tag(), parse_aida_xml(), parses_aida_xml_payload(), read_aida_raw_shm(), simple_hash()

### Community 131 - "weather.py"
Cohesion: 0.14
Nodes (3): WeatherClient, WeatherData, ask_local_model()

### Community 132 - "SmartHomeConfig"
Cohesion: 0.29
Nodes (5): default_routine_icon(), default_smart_home_provider(), SmartHomeConfig, SmartHomeRoutine, SmartHomeSceneTarget

### Community 133 - "Domain Band: layout"
Cohesion: 0.83
Nodes (4): action_config (Entity: id PK, kind, target, op, program), Domain Band: layout, profile_config (Entity: id PK, name, pages, folders), tile_config (Entity: grid_key PK, profile_id PK/FK, kind, title, widget, sensor_id, action_id FK)

## Knowledge Gaps
- **162 isolated node(s):** `deck-engine`, `AudioApp`, `AudioDevice`, `Brightness`, `Folder` (+157 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 831 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **52 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `pages` connect `Legacy YAML Theme & Chart Config` to `Legacy YAML Widget Definitions`, `Legacy YAML Button Actions`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `DeviceManager` (e.g. with `ActionDispatcher` and `AKP153EDevice`) actually correct?**
  _`DeviceManager` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `deck-engine`, `AudioApp`, `AudioDevice` to the rest of the system?**
  _162 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ActionConfig` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `monitor` connect `Legacy YAML Button Actions` to `Legacy YAML Gauge Tile`, `Legacy YAML Widget Definitions`, `Legacy YAML Theme & Chart Config`, `Legacy YAML Group Tile`, `Legacy YAML Sensor Tile A`, `Legacy YAML Temp Sensor Tile`, `Legacy YAML Sensor Tile B`, `Legacy YAML Sensor Tile C`, `Legacy YAML Temp Tile D`, `Legacy YAML Sensor Tile E`, `Legacy YAML Sensor Tile F`, `Legacy YAML Sensor Tile G`, `Legacy YAML Subtitle Tile A`, `Legacy YAML Subtitle Tile B`, `Legacy YAML Subtitle Tile C`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `render_all_tiles()` (e.g. with `decode_custom_image()` and `group_accent()`) actually correct?**
  _`render_all_tiles()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Should `Engine Render & Color Rules` be split into smaller, more focused modules?**
  _Cohesion score 0.08568075117370892 - nodes in this community are weakly interconnected._