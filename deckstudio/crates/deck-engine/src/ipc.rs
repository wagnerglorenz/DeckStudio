//! API IPC HTTP local (127.0.0.1:19876) entre o `deck-engine` e o editor `deck-studio`.

use crate::actions::execute_action;
use crate::device::index_to_grid;
use crate::hid_proto::{parse_input_report, INPUT_REQUEST_PREFIX};
use crate::state::EngineShared;
use axum::body::Body;
use axum::extract::{Path as AxumPath, State};
use axum::http::{header, HeaderValue, Method, Request, StatusCode};
use axum::middleware::{self, Next};
use axum::response::Response;
use axum::routing::{get, post};
use axum::{Json, Router};
use base64::Engine as _;
use deck_core::{
    default_themes, find_previous_backups, import_stream_dock_manifest_json, save_config, ActionConfig,
    AppConfig, AudioDeviceInfo, AutostartStatus, AutostartUpdate, BackupCandidate, EngineHealth,
    GridPreviewResponse, ImportManifestRequest, ObsCatalog, SensorReading, SmartHomeStatusResponse,
    SourceStatus, SystemResetRequest, UpdateCheckResponse, UpdateInstallStatus, WeatherCepRequest,
};
use serde::Deserialize;
use image::codecs::png::PngEncoder;
use image::ImageEncoder;
use serde::Serialize;
use std::collections::{BTreeMap, HashSet};
use std::net::SocketAddr;
use std::sync::Arc;
use tower_http::cors::{AllowOrigin, CorsLayer};

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

async fn auth_and_host_middleware(
    State(st): State<Arc<EngineShared>>,
    req: Request<Body>,
    next: Next,
) -> Result<Response, StatusCode> {
    if req.method() == Method::OPTIONS {
        return Ok(next.run(req).await);
    }
    match req.headers().get(header::HOST).and_then(|v| v.to_str().ok()) {
        Some("127.0.0.1:19876") | Some("localhost:19876") | Some("[::1]:19876") => {}
        _ => return Err(StatusCode::FORBIDDEN),
    }
    if req.uri().path() == "/api/ping" {
        return Ok(next.run(req).await);
    }
    let auth = req
        .headers()
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.strip_prefix("Bearer "));
    match auth {
        Some(tok) if !st.ipc_token.is_empty() && constant_time_eq(tok.as_bytes(), st.ipc_token.as_bytes()) => {
            Ok(next.run(req).await)
        }
        _ => Err(StatusCode::UNAUTHORIZED),
    }
}

fn build_cors_layer() -> CorsLayer {
    let mut origins = vec![
        HeaderValue::from_static("http://tauri.localhost"),
        HeaderValue::from_static("https://tauri.localhost"),
        HeaderValue::from_static("tauri://localhost"),
    ];
    #[cfg(debug_assertions)]
    origins.push(HeaderValue::from_static("http://localhost:1420"));

    CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::OPTIONS])
        .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE])
}

pub fn build_ipc_router(shared: Arc<EngineShared>) -> Router {
    let cors = build_cors_layer();
    Router::new()
        .route("/api/ping", get(get_ping))
        .route("/api/health", get(get_health))
        .route("/api/config", get(get_config).put(put_config))
        .route("/api/sensors/sources", get(get_sources))
        .route("/api/sensors/readings", get(get_readings))
        .route("/api/obs/catalog", get(get_obs_catalog))
        .route("/api/audio/devices", get(get_audio_devices))
        .route("/api/smarthome/entities", get(get_smarthome_entities))
        .route("/api/smarthome/refresh", post(post_smarthome_refresh))
        .route("/api/preview/grid", get(get_preview_grid))
        .route("/api/actions/test", post(post_test_action))
        .route("/api/input/press/:pos", post(post_simulate_press))
        .route("/api/theme/:name", post(post_set_theme))
        .route("/api/brightness/:val", post(post_set_brightness))
        .route("/api/page/:name", post(post_set_page))
        .route("/api/profile/:name", post(post_set_profile))
        .route("/api/import/manifest", post(post_import_manifest))
        .route("/api/weather/cep", post(post_weather_cep))
        .route("/api/backup/export", get(get_backup_export))
        .route("/api/backup/import", post(post_backup_import))
        .route("/api/backup/sources", get(get_backup_sources))
        .route("/api/backup/restore", post(post_backup_restore))
        .route("/api/system/autostart", get(get_autostart).post(post_autostart))
        .route("/api/system/sensor-doctor", post(post_sensor_doctor))
        .route("/api/system/reset", post(post_system_reset))
        .route("/api/system/update/check", get(get_update_check))
        .route("/api/system/update/install", post(post_update_install))
        .route("/api/system/update/status", get(get_update_status))
        .route("/api/system/compatibility-scan", get(get_compatibility_scan))
        .route("/api/system/diagnostic-bundle", post(post_diagnostic_bundle))
        .route("/api/system/feedback-submit", post(post_feedback_submit))
        .layer(middleware::from_fn_with_state(Arc::clone(&shared), auth_and_host_middleware))
        .layer(cors)
        .with_state(shared)
}

pub async fn start_ipc_server(shared: Arc<EngineShared>) {
    let app = build_ipc_router(Arc::clone(&shared));
    let addr = SocketAddr::from(([127, 0, 0, 1], 19876));
    let mut listener_opt = None;
    for attempt in 0..30 {
        match tokio::net::TcpListener::bind(addr).await {
            Ok(l) => {
                listener_opt = Some(l);
                break;
            }
            Err(e) => {
                if attempt == 29 {
                    shared.push_log(format!("[IPC] Falha ao iniciar servidor em {addr}: {e}"));
                    return;
                }
                tokio::time::sleep(std::time::Duration::from_millis(100)).await;
            }
        }
    }
    let Some(listener) = listener_opt else { return };
    let shutdown_notify = Arc::clone(&shared.ipc_shutdown);
    let _ = axum::serve(listener, app)
        .with_graceful_shutdown(async move {
            shutdown_notify.notified().await;
        })
        .await;
}

async fn get_ping(
    State(st): State<Arc<EngineShared>>,
    axum::extract::Query(q): axum::extract::Query<std::collections::HashMap<String, String>>,
) -> Result<String, StatusCode> {
    use sha2::{Digest, Sha256};
    let c = q.get("c").map(String::as_str).unwrap_or("");
    if c.len() < 8 || c.len() > 128 || !c.bytes().all(|b| b.is_ascii_alphanumeric()) {
        return Err(StatusCode::BAD_REQUEST);
    }
    let mut h = Sha256::new();
    h.update(st.ipc_token.as_bytes());
    h.update(b":");
    h.update(c.as_bytes());
    Ok(format!("{:x}", h.finalize()))
}

async fn get_health(State(st): State<Arc<EngineShared>>) -> Json<EngineHealth> {
    Json(st.build_health())
}

fn redact_config_for_ipc(mut cfg: AppConfig) -> AppConfig {
    cfg.obs.password.clear();
    cfg.smart_home.token.clear();
    cfg
}

fn is_unc_or_device_path(p: &str) -> bool {
    let t = p.trim();
    let norm = t.replace('/', "\\");
    t.contains('\0')
        || norm.starts_with(r"\\")
        || norm.starts_with(r"\?")
        || norm.starts_with(r"\.")
}

async fn get_config(State(st): State<Arc<EngineShared>>) -> Json<AppConfig> {
    let cfg = st.config.read().map(|g| g.clone()).unwrap_or_default();
    Json(redact_config_for_ipc(cfg))
}

async fn put_config(
    State(st): State<Arc<EngineShared>>,
    Json(mut new_cfg): Json<AppConfig>,
) -> Result<Json<AppConfig>, (StatusCode, String)> {
    if new_cfg.obs.password.trim().is_empty() {
        if let Ok(cur) = st.config.read() {
            if new_cfg.obs.host == cur.obs.host
                && new_cfg.obs.port == cur.obs.port
                && new_cfg.obs.password_env == cur.obs.password_env
            {
                new_cfg.obs.password = cur.obs.password.clone();
            }
        }
    }
    if new_cfg.smart_home.token.trim().is_empty() {
        if let Ok(cur) = st.config.read() {
            if new_cfg.smart_home.url == cur.smart_home.url
                && new_cfg.smart_home.provider == cur.smart_home.provider
                && new_cfg.smart_home.token_env == cur.smart_home.token_env
            {
                new_cfg.smart_home.token = cur.smart_home.token.clone();
            }
        }
    }
    save_config(&st.config_path, &new_cfg).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
    if let Ok(mut g) = st.config.write() {
        *g = new_cfg.clone();
    }
    if let Ok(mut w) = st.weather_cfg.write() {
        *w = new_cfg.weather.clone();
    }
    if let Ok(mut o) = st.obs_cfg.write() {
        *o = new_cfg.obs.clone();
    }
    if let Ok(mut sh) = st.smarthome_cfg.write() {
        *sh = new_cfg.smart_home.clone();
    }
    st.sensors.lock().await.reset_backoff();
    st.clear_render_cache();
    st.device.set_brightness(new_cfg.device.brightness);
    st.device.invalidate_cache();
    st.weather_notify.notify_one();
    st.smarthome.force_refresh();
    st.notify_redraw();
    st.push_log("[CONFIG] Configuração atualizada pelo editor".into());
    Ok(Json(redact_config_for_ipc(new_cfg)))
}

async fn get_sources(State(st): State<Arc<EngineShared>>) -> Json<Vec<SourceStatus>> {
    let hub = st.sensors.lock().await;
    Json(hub.last_sources.clone())
}

async fn get_readings(State(st): State<Arc<EngineShared>>) -> Json<Vec<SensorReading>> {
    let hub = st.sensors.lock().await;
    Json(hub.last_readings.clone())
}

async fn get_obs_catalog(State(st): State<Arc<EngineShared>>) -> Json<ObsCatalog> {
    Json(st.obs.catalog())
}

async fn get_audio_devices(State(st): State<Arc<EngineShared>>) -> Json<Vec<AudioDeviceInfo>> {
    let devs = tokio::task::spawn_blocking(crate::audio::list_audio_devices)
        .await
        .unwrap_or_default();
    if let Ok(mut g) = st.audio_devices.write() {
        *g = devs.clone();
    }
    Json(devs)
}

async fn get_smarthome_entities(State(st): State<Arc<EngineShared>>) -> Json<SmartHomeStatusResponse> {
    Json(st.smarthome.snapshot_status())
}

async fn post_smarthome_refresh(State(st): State<Arc<EngineShared>>) -> Json<SmartHomeStatusResponse> {
    let res = match st.smarthome.refresh_now().await {
        Ok(snap) => snap,
        Err(_) => st.smarthome.snapshot_status(),
    };
    Json(res)
}

async fn get_preview_grid(State(st): State<Arc<EngineShared>>) -> Json<GridPreviewResponse> {
    let nav = st.nav.read().map(|g| g.clone()).unwrap_or_default();
    let tiles = st.last_previews.read().map(|g| g.clone()).unwrap_or_default();
    let mut tiles_b64 = BTreeMap::new();
    for (k, rgb) in tiles {
        let mut png_bytes = Vec::with_capacity(4096);
        let enc = PngEncoder::new(&mut png_bytes);
        if enc
            .write_image(rgb.as_raw(), rgb.width(), rgb.height(), image::ExtendedColorType::Rgb8)
            .is_ok()
        {
            tiles_b64.insert(k, base64::engine::general_purpose::STANDARD.encode(&png_bytes));
        }
    }
    Json(GridPreviewResponse {
        profile: nav.profile,
        page: nav.page,
        folder_stack: nav.folder_stack,
        tiles_b64,
    })
}

async fn post_test_action(State(st): State<Arc<EngineShared>>, Json(act): Json<ActionConfig>) -> StatusCode {
    let st_nav = Arc::clone(&st);
    let st_log = Arc::clone(&st);
    execute_action(
        &st.rt_handle,
        act,
        Arc::clone(&st.obs),
        Arc::clone(&st.smarthome),
        Arc::new(move |cmd| st_nav.handle_nav(cmd)),
        Arc::new(move |msg| st_log.push_log(msg)),
    );
    StatusCode::OK
}

#[derive(Serialize)]
struct SimulatePressResponse {
    pos: u8,
    grid_key: String,
    label: Option<String>,
    page_before: String,
    page_after: String,
    active_theme: String,
    brightness: u8,
}

async fn post_simulate_press(
    State(st): State<Arc<EngineShared>>,
    AxumPath(pos): AxumPath<u8>,
) -> Result<Json<SimulatePressResponse>, (StatusCode, String)> {
    let mut pkt = Vec::with_capacity(11);
    pkt.extend_from_slice(&INPUT_REQUEST_PREFIX);
    pkt.push(pos);
    pkt.push(0x00);

    let (parsed_pos, act) = parse_input_report(&pkt, true, &mut HashSet::new())
        .ok_or_else(|| (StatusCode::BAD_REQUEST, format!("Pacote HID inválido para pos={pos}")))?;
    let grid_key = index_to_grid(parsed_pos)
        .ok_or_else(|| (StatusCode::BAD_REQUEST, format!("Posição inválida: {parsed_pos}")))?;

    let page_before = st.nav.read().map(|g| g.page.clone()).unwrap_or_default();
    let st_thread = Arc::clone(&st);
    let gk_thread = grid_key.clone();
    let label = tokio::task::spawn_blocking(move || {
        std::thread::spawn(move || st_thread.dispatch_button_press(parsed_pos, &gk_thread, act))
            .join()
            .unwrap_or(None)
    })
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    tokio::time::sleep(std::time::Duration::from_millis(80)).await;
    let page_after = st.nav.read().map(|g| g.page.clone()).unwrap_or_default();
    let active_theme = st.config.read().map(|g| g.active_theme.clone()).unwrap_or_default();
    let brightness = st.brightness.load(std::sync::atomic::Ordering::Relaxed);

    Ok(Json(SimulatePressResponse {
        pos: parsed_pos,
        grid_key,
        label,
        page_before,
        page_after,
        active_theme,
        brightness,
    }))
}

async fn post_set_theme(State(st): State<Arc<EngineShared>>, AxumPath(name): AxumPath<String>) -> StatusCode {
    st.set_theme(&name);
    StatusCode::OK
}

async fn post_set_brightness(State(st): State<Arc<EngineShared>>, AxumPath(val): AxumPath<u8>) -> StatusCode {
    st.set_brightness(val);
    StatusCode::OK
}

async fn post_set_page(State(st): State<Arc<EngineShared>>, AxumPath(name): AxumPath<String>) -> StatusCode {
    st.handle_nav(crate::actions::NavCmd::Page(name));
    StatusCode::OK
}

async fn post_set_profile(State(st): State<Arc<EngineShared>>, AxumPath(name): AxumPath<String>) -> StatusCode {
    st.set_profile(&name, None);
    StatusCode::OK
}

async fn post_import_manifest(
    State(st): State<Arc<EngineShared>>,
    Json(req): Json<ImportManifestRequest>,
) -> Result<Json<AppConfig>, (StatusCode, String)> {
    if is_unc_or_device_path(&req.path) {
        return Err((StatusCode::BAD_REQUEST, "Caminho UNC ou inválido não permitido".into()));
    }
    let p = std::path::Path::new(&req.path);
    if !p
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.eq_ignore_ascii_case("json"))
        .unwrap_or(false)
    {
        return Err((StatusCode::BAD_REQUEST, "Apenas arquivos .json são permitidos".into()));
    }
    let canon = std::fs::canonicalize(p)
        .map_err(|_| (StatusCode::BAD_REQUEST, "Arquivo não encontrado ou inacessível".into()))?;
    if canon.to_string_lossy().starts_with(r"\\?\UNC\") || !canon.is_file() {
        return Err((StatusCode::BAD_REQUEST, "Apenas arquivos locais regulares são permitidos".into()));
    }
    use std::io::Read as _;
    let mut f = std::fs::File::open(&canon)
        .map_err(|_| (StatusCode::BAD_REQUEST, "Falha ao abrir arquivo".into()))?;
    let mut raw = String::new();
    f.by_ref()
        .take(1_048_576)
        .read_to_string(&mut raw)
        .map_err(|_| (StatusCode::BAD_REQUEST, "Falha ao ler arquivo".into()))?;
    let prof = import_stream_dock_manifest_json(&raw, &req.profile_name)
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    let updated = {
        let mut cfg = st.config.write().map_err(|_| (StatusCode::INTERNAL_SERVER_ERROR, "lock".into()))?;
        cfg.profiles.insert(req.profile_id.clone(), prof);
        cfg.active_profile = req.profile_id;
        let _ = save_config(&st.config_path, &cfg);
        cfg.clone()
    };
    st.device.clear_all();
    st.notify_redraw();
    Ok(Json(redact_config_for_ipc(updated)))
}

async fn post_weather_cep(
    State(st): State<Arc<EngineShared>>,
    Json(req): Json<WeatherCepRequest>,
) -> Result<Json<AppConfig>, (StatusCode, String)> {
    let (formatted_cep, city, lat, lon) = crate::weather::lookup_brazil_cep(&req.cep)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    let updated = {
        let mut cfg = st
            .config
            .write()
            .map_err(|_| (StatusCode::INTERNAL_SERVER_ERROR, "lock".into()))?;
        cfg.weather.cep = formatted_cep;
        cfg.weather.city = city.clone();
        cfg.weather.lat = lat;
        cfg.weather.lon = lon;
        save_config(&st.config_path, &cfg).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
        if let Ok(mut w) = st.weather_cfg.write() {
            *w = cfg.weather.clone();
        }
        cfg.clone()
    };
    st.push_log(format!("[INFO] Clima configurado via CEP para {city} ({lat:.4}, {lon:.4})"));
    st.weather_notify.notify_one();
    st.clear_render_cache();
    st.notify_redraw();
    Ok(Json(redact_config_for_ipc(updated)))
}

#[derive(Serialize, Deserialize)]
struct BackupPackage {
    exported_at: String,
    version: String,
    config: AppConfig,
}

#[derive(Deserialize)]
struct RestoreBackupRequest {
    path: String,
}

async fn get_backup_export(State(st): State<Arc<EngineShared>>) -> Result<Json<BackupPackage>, StatusCode> {
    let cfg = st.config.read().map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?.clone();
    Ok(Json(BackupPackage {
        exported_at: chrono::Local::now().to_rfc3339(),
        version: env!("CARGO_PKG_VERSION").into(),
        config: redact_config_for_ipc(cfg),
    }))
}

fn apply_imported_config(st: &Arc<EngineShared>, mut cfg: AppConfig) -> Result<AppConfig, (StatusCode, String)> {
    for (k, v) in default_themes() {
        cfg.themes.entry(k).or_insert(v);
    }
    if cfg.obs.password.trim().is_empty() {
        if let Ok(cur) = st.config.read() {
            if cfg.obs.host == cur.obs.host
                && cfg.obs.port == cur.obs.port
                && cfg.obs.password_env == cur.obs.password_env
            {
                cfg.obs.password = cur.obs.password.clone();
            }
        }
    }
    if cfg.smart_home.token.trim().is_empty() {
        if let Ok(cur) = st.config.read() {
            if cfg.smart_home.url == cur.smart_home.url
                && cfg.smart_home.provider == cur.smart_home.provider
                && cfg.smart_home.token_env == cur.smart_home.token_env
            {
                cfg.smart_home.token = cur.smart_home.token.clone();
            }
        }
    }
    if let Ok(mut w) = st.weather_cfg.write() {
        *w = cfg.weather.clone();
    }
    if let Ok(mut o) = st.obs_cfg.write() {
        *o = cfg.obs.clone();
    }
    if let Ok(mut sh) = st.smarthome_cfg.write() {
        *sh = cfg.smart_home.clone();
    }
    if let Ok(mut g) = st.config.write() {
        *g = cfg.clone();
    }
    save_config(&st.config_path, &cfg).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
    st.clear_render_cache();
    st.device.clear_all();
    st.smarthome.force_refresh();
    st.notify_redraw();
    st.push_log("[BACKUP] Configuração restaurada/importada com sucesso".into());
    Ok(redact_config_for_ipc(cfg))
}

async fn post_backup_import(
    State(st): State<Arc<EngineShared>>,
    Json(raw): Json<serde_json::Value>,
) -> Result<Json<AppConfig>, (StatusCode, String)> {
    let cfg: AppConfig = if let Some(inner) = raw.get("config") {
        serde_json::from_value(inner.clone())
    } else {
        serde_json::from_value(raw)
    }
    .map_err(|e| (StatusCode::BAD_REQUEST, format!("Backup JSON inválido: {e}")))?;

    let applied = apply_imported_config(&st, cfg)?;
    Ok(Json(applied))
}

async fn get_backup_sources(State(st): State<Arc<EngineShared>>) -> Json<Vec<BackupCandidate>> {
    Json(find_previous_backups(&st.config_path))
}

async fn post_backup_restore(
    State(st): State<Arc<EngineShared>>,
    Json(req): Json<RestoreBackupRequest>,
) -> Result<Json<AppConfig>, (StatusCode, String)> {
    if is_unc_or_device_path(&req.path) {
        return Err((StatusCode::BAD_REQUEST, "Caminho UNC não permitido".into()));
    }
    let matched_path = find_previous_backups(&st.config_path)
        .into_iter()
        .find(|c| c.path.eq_ignore_ascii_case(req.path.trim()))
        .map(|c| c.path)
        .ok_or_else(|| (StatusCode::BAD_REQUEST, "Caminho de backup fora da lista permitida".to_string()))?;
    let req_canon = std::fs::canonicalize(&matched_path)
        .map_err(|_| (StatusCode::BAD_REQUEST, "Backup não encontrado".into()))?;
    let raw = std::fs::read_to_string(&req_canon)
        .map_err(|_| (StatusCode::BAD_REQUEST, "Falha ao ler backup".into()))?;
    let val: serde_json::Value =
        serde_json::from_str(&raw).map_err(|_| (StatusCode::BAD_REQUEST, "JSON de backup inválido".into()))?;
    let cfg: AppConfig = if let Some(inner) = val.get("config") {
        serde_json::from_value(inner.clone())
    } else {
        serde_json::from_value(val)
    }
    .map_err(|_| (StatusCode::BAD_REQUEST, "Formato de config inválido".into()))?;

    let applied = apply_imported_config(&st, cfg)?;
    Ok(Json(applied))
}

#[cfg(windows)]
const RUN_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
#[cfg(windows)]
const REG_NAME_ENGINE: &str = "DeckStudioEngine";
#[cfg(windows)]
const REG_NAME_DASH: &str = "DeckStudioDash";
#[cfg(windows)]
const LEGACY_REG_NAMES: [&str; 2] = ["DeckEngine", "DeckStudio"];
#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[cfg(windows)]
fn system32_exe(name: &str) -> std::path::PathBuf {
    let root = std::env::var("SystemRoot").unwrap_or_else(|_| r"C:\Windows".into());
    std::path::PathBuf::from(root).join("System32").join(name)
}

#[cfg(windows)]
fn reg_value_exists(name: &str) -> bool {
    let mut cmd = std::process::Command::new(system32_exe("reg.exe"));
    cmd.args(["query", RUN_KEY, "/v", name]);
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    cmd.output().map(|o| o.status.success()).unwrap_or(false)
}

#[cfg(windows)]
fn set_reg_run(name: &str, exe_path: Option<&str>) -> Result<(), String> {
    let mut cmd = std::process::Command::new(system32_exe("reg.exe"));
    if let Some(p) = exe_path {
        let quoted = format!("\"{p}\"");
        cmd.args(["add", RUN_KEY, "/v", name, "/t", "REG_SZ", "/d", &quoted, "/f"]);
    } else {
        cmd.args(["delete", RUN_KEY, "/v", name, "/f"]);
    }
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    let out = cmd.output().map_err(|e| e.to_string())?;
    if !out.status.success() && exe_path.is_some() {
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    Ok(())
}

#[cfg(not(windows))]
fn linux_autostart_file(filename: &str) -> std::path::PathBuf {
    let base = std::env::var("XDG_CONFIG_HOME")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .map(std::path::PathBuf::from)
        .or_else(|| {
            std::env::var("HOME")
                .ok()
                .map(|h| std::path::PathBuf::from(h).join(".config"))
        })
        .unwrap_or_else(|| std::path::PathBuf::from("."));
    base.join("autostart").join(filename)
}

#[cfg(not(windows))]
fn set_desktop_autostart(filename: &str, name: &str, exe_path: Option<&str>) -> Result<(), String> {
    let p = linux_autostart_file(filename);
    if let Some(exe) = exe_path {
        if let Some(parent) = p.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let body = format!(
            "[Desktop Entry]\nType=Application\nName={name}\nExec=\"{exe}\"\nX-GNOME-Autostart-enabled=true\n"
        );
        std::fs::write(&p, body).map_err(|e| e.to_string())?;
    } else if p.exists() {
        let _ = std::fs::remove_file(&p);
    }
    Ok(())
}

fn resolve_exe_paths() -> (String, String) {
    let exe = std::env::current_exe().unwrap_or_default();
    let engine_str = exe.to_string_lossy().to_string();
    let dir = exe.parent().unwrap_or_else(|| std::path::Path::new("."));

    #[cfg(windows)]
    let mut candidates = vec![dir.join("DeckStudio.exe"), dir.join("deck-studio.exe")];
    #[cfg(not(windows))]
    let mut candidates = vec![
        dir.join("deck-studio"),
        dir.join("DeckStudio"),
        std::path::PathBuf::from("/usr/bin/deck-studio"),
    ];
    #[cfg(all(debug_assertions, windows))]
    {
        candidates.push(dir.join("../../apps/studio/src-tauri/target/release/deck-studio.exe"));
        candidates.push(dir.join("../../../apps/studio/src-tauri/target/release/deck-studio.exe"));
    }
    #[cfg(all(debug_assertions, not(windows)))]
    {
        candidates.push(dir.join("../../apps/studio/src-tauri/target/release/deck-studio"));
        candidates.push(dir.join("../../../apps/studio/src-tauri/target/release/deck-studio"));
    }
    let dash_str = candidates
        .iter()
        .find(|p| p.exists())
        .and_then(|p| std::fs::canonicalize(p).ok())
        .map(|p| {
            let s = p.to_string_lossy().to_string();
            s.strip_prefix(r"\\?\").unwrap_or(&s).to_string()
        })
        .unwrap_or_else(|| {
            if cfg!(windows) {
                dir.join("DeckStudio.exe").to_string_lossy().to_string()
            } else {
                dir.join("deck-studio").to_string_lossy().to_string()
            }
        });

    (engine_str, dash_str)
}

fn build_autostart_status() -> AutostartStatus {
    let (engine_path, dash_path) = resolve_exe_paths();
    #[cfg(windows)]
    let (engine_enabled, dash_enabled) = (
        reg_value_exists(REG_NAME_ENGINE),
        reg_value_exists(REG_NAME_DASH),
    );
    #[cfg(not(windows))]
    let (engine_enabled, dash_enabled) = (
        linux_autostart_file("deckstudio-engine.desktop").exists(),
        linux_autostart_file("deckstudio-studio.desktop").exists(),
    );
    AutostartStatus {
        engine_enabled,
        dash_enabled,
        engine_path,
        dash_path,
    }
}

async fn get_autostart() -> Json<AutostartStatus> {
    Json(build_autostart_status())
}

async fn post_autostart(
    State(st): State<Arc<EngineShared>>,
    Json(req): Json<AutostartUpdate>,
) -> Result<Json<AutostartStatus>, (StatusCode, String)> {
    let (engine_path, dash_path) = resolve_exe_paths();
    #[cfg(windows)]
    {
        for legacy in LEGACY_REG_NAMES {
            let _ = set_reg_run(legacy, None);
        }
        set_reg_run(REG_NAME_ENGINE, if req.engine_enabled { Some(&engine_path) } else { None })
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
        set_reg_run(REG_NAME_DASH, if req.dash_enabled { Some(&dash_path) } else { None })
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
    }
    #[cfg(not(windows))]
    {
        set_desktop_autostart(
            "deckstudio-engine.desktop",
            "DeckStudio Engine",
            if req.engine_enabled { Some(&engine_path) } else { None },
        )
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
        set_desktop_autostart(
            "deckstudio-studio.desktop",
            "DeckStudio",
            if req.dash_enabled { Some(&dash_path) } else { None },
        )
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
    }
    st.push_log(format!(
        "[BOOT] Auto-start atualizado (Engine={}, Dash={})",
        req.engine_enabled, req.dash_enabled
    ));
    Ok(Json(build_autostart_status()))
}

async fn post_sensor_doctor(State(st): State<Arc<EngineShared>>) -> Result<StatusCode, (StatusCode, String)> {
    let exe = std::env::current_exe().unwrap_or_default();
    let dir = exe.parent().unwrap_or_else(|| std::path::Path::new("."));
    #[cfg(windows)]
    {
        let mut candidates = vec![
            dir.join("scripts").join("sensor-doctor.ps1"),
            dir.join("sensor-doctor.ps1"),
        ];
        #[cfg(debug_assertions)]
        {
            candidates.push(dir.join("../../../scripts/sensor-doctor.ps1"));
            candidates.push(dir.join("../../scripts/sensor-doctor.ps1"));
        }
        let Some(script_path) = candidates.into_iter().find(|p| p.exists()) else {
            return Err((StatusCode::NOT_FOUND, "Script sensor-doctor.ps1 não encontrado".into()));
        };
        let ps_exe = system32_exe(r"WindowsPowerShell\v1.0\powershell.exe");
        let mut cmd = std::process::Command::new(ps_exe);
        cmd.args(["-NoProfile", "-NoExit", "-File"]).arg(&script_path);
        cmd.spawn().map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        st.push_log("[SENSORES] Script Sensor Doctor aberto em nova janela PowerShell".into());
        Ok(StatusCode::OK)
    }
    #[cfg(not(windows))]
    {
        let mut candidates = vec![
            dir.join("scripts").join("sensor-doctor.sh"),
            dir.join("sensor-doctor.sh"),
            std::path::PathBuf::from("/usr/lib/deckstudio/scripts/sensor-doctor.sh"),
        ];
        #[cfg(debug_assertions)]
        {
            candidates.push(dir.join("../../../scripts/sensor-doctor.sh"));
            candidates.push(dir.join("../../scripts/sensor-doctor.sh"));
        }
        let Some(script_path) = candidates.into_iter().find(|p| p.exists()) else {
            return Err((StatusCode::NOT_FOUND, "Script sensor-doctor.sh não encontrado".into()));
        };
        let out = std::process::Command::new("bash")
            .arg(&script_path)
            .output()
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        for line in String::from_utf8_lossy(&out.stdout).lines().take(20) {
            if !line.trim().is_empty() {
                st.push_log(format!("[DOCTOR] {line}"));
            }
        }
        Ok(StatusCode::OK)
    }
}

async fn post_system_reset(
    State(st): State<Arc<EngineShared>>,
    Json(req): Json<SystemResetRequest>,
) -> StatusCode {
    if req.mode.eq_ignore_ascii_case("hard") {
        st.request_hard_restart("Reinício completo do Engine solicitado via Studio");
        StatusCode::ACCEPTED
    } else {
        st.soft_reset("Reconectar / Redesenhar solicitado via Studio");
        StatusCode::OK
    }
}

#[derive(Deserialize)]
struct InstallUpdateRequest {
    download_url: String,
    sha256: Option<String>,
}

async fn get_update_check(State(st): State<Arc<EngineShared>>) -> Json<UpdateCheckResponse> {
    let feed_url = st
        .config
        .read()
        .map(|g| g.update_feed_url.clone())
        .unwrap_or_else(|_| deck_core::default_update_feed_url());
    let res = crate::updater::check_for_update(&feed_url).await;
    if res.update_available {
        if let Ok(mut g) = st.last_update_check.write() {
            *g = Some(res.clone());
        }
    }
    Json(res)
}

async fn get_update_status(State(st): State<Arc<EngineShared>>) -> Json<UpdateInstallStatus> {
    let snap = st.update_status.read().map(|g| g.clone()).unwrap_or_default();
    Json(snap)
}

async fn post_update_install(
    State(st): State<Arc<EngineShared>>,
    Json(req): Json<InstallUpdateRequest>,
) -> StatusCode {
    if !crate::updater::is_trusted_download_url(&req.download_url)
        || !crate::updater::is_valid_sha256(req.sha256.as_deref())
    {
        return StatusCode::BAD_REQUEST;
    }
    let pinned_ok = st
        .last_update_check
        .read()
        .ok()
        .and_then(|g| g.clone())
        .map(|chk| {
            chk.update_available
                && chk.download_url == req.download_url
                && chk.sha256.as_deref().map(str::to_ascii_lowercase)
                    == req.sha256.as_deref().map(str::to_ascii_lowercase)
        })
        .unwrap_or(false);
    if !pinned_ok {
        return StatusCode::BAD_REQUEST;
    }
    if st
        .update_in_flight
        .compare_exchange(false, true, std::sync::atomic::Ordering::SeqCst, std::sync::atomic::Ordering::SeqCst)
        .is_err()
    {
        return StatusCode::CONFLICT;
    }
    let status_arc = Arc::clone(&st.update_status);
    let st_flag = Arc::clone(&st);
    st.push_log("[UPDATER] Baixando atualização oficial verificada".into());
    st.rt_handle.spawn(async move {
        crate::updater::download_and_install_update(req.download_url, req.sha256, status_arc).await;
        st_flag.update_in_flight.store(false, std::sync::atomic::Ordering::SeqCst);
    });
    StatusCode::ACCEPTED
}

/// Remove dados pessoais, CEP, endereço, cidade, IPs domésticos, tokens e senhas de qualquer texto/log.
pub fn sanitize_diagnostic_text(raw: &str, cfg: &AppConfig, ipc_token: &str) -> String {
    let mut out = raw.to_string();

    for secret in [
        cfg.smart_home.token.as_str(),
        cfg.smart_home.url.as_str(),
        cfg.obs.password.as_str(),
        ipc_token,
        cfg.weather.cep.as_str(),
    ] {
        let s = secret.trim();
        if s.len() >= 3 {
            out = out.replace(s, "[REDIGIDO]");
        }
    }

    let city = cfg.weather.city.trim();
    if city.len() >= 3 {
        out = out.replace(city, "[CIDADE_REDIGIDA]");
    }

    // Redige coordenadas exatas se aparecerem nos logs
    let lat_s = format!("{:.2}", cfg.weather.lat);
    let lon_s = format!("{:.2}", cfg.weather.lon);
    if cfg.weather.lat.abs() > 0.01 {
        out = out.replace(&lat_s, "[LAT]");
    }
    if cfg.weather.lon.abs() > 0.01 {
        out = out.replace(&lon_s, "[LON]");
    }

    // Redige nome de usuário do Windows em caminhos (C:\Users\<user> ou C:/Users/<user>)
    for prefix in ["C:\\Users\\", "c:\\Users\\", "C:/Users/", "c:/Users/"] {
        while let Some(idx) = out.find(prefix) {
            let start = idx + prefix.len();
            let rest = &out[start..];
            if rest.starts_with("[REDIGIDO]") {
                break;
            }
            let end = rest
                .find(|c: char| c == '\\' || c == '/' || c.is_whitespace() || c == '"' || c == '\'')
                .unwrap_or(rest.len());
            if end == 0 {
                break;
            }
            let mut next = String::with_capacity(out.len());
            next.push_str(&out[..start]);
            next.push_str("[REDIGIDO]");
            next.push_str(&out[start + end..]);
            out = next;
        }
    }

    // Redige CEPs (00000-000), Bearer tokens e IPs privados/domésticos (exceto 127.0.0.1)
    let mut masked_tokens = Vec::new();
    for part in out.split(|c: char| c.is_whitespace() || matches!(c, ',' | ';' | '=' | '(' | ')' | '[' | ']' | '"' | '\'' | '<' | '>')) {
        let trimmed = part.trim_start_matches("http://").trim_start_matches("https://");
        let host_only = trimmed.split('/').next().unwrap_or(trimmed);
        if is_cep_like(part) {
            masked_tokens.push((part.to_string(), "[CEP_REDIGIDO]".to_string()));
        } else if is_private_or_lan_ipv4(host_only) {
            masked_tokens.push((host_only.to_string(), "[IP_REDIGIDO]".to_string()));
        }
    }
    for (from, to) in masked_tokens {
        out = out.replace(&from, &to);
    }

    if let Some(idx) = out.find("Bearer ") {
        let rest = &out[idx + 7..];
        let end = rest.find(char::is_whitespace).unwrap_or(rest.len());
        if end > 0 {
            let tok = &rest[..end];
            if tok != "[REDIGIDO]" {
                out = out.replace(tok, "[REDIGIDO]");
            }
        }
    }

    out
}

fn is_cep_like(s: &str) -> bool {
    let b = s.as_bytes();
    b.len() == 9
        && b[5] == b'-'
        && b[0..5].iter().all(|c| c.is_ascii_digit())
        && b[6..9].iter().all(|c| c.is_ascii_digit())
}

fn is_private_or_lan_ipv4(s: &str) -> bool {
    let host = s.split(':').next().unwrap_or(s);
    let Ok(ip) = host.parse::<std::net::Ipv4Addr>() else {
        return false;
    };
    !ip.is_loopback() && (ip.is_private() || ip.is_link_local())
}

fn percent_encode_query(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
            b' ' => out.push_str("%20"),
            b'\n' => out.push_str("%0A"),
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

fn build_diagnostic_bundle_inner(
    st: &Arc<EngineShared>,
    req: &deck_core::DiagnosticBundleRequest,
    save_to_disk: bool,
) -> deck_core::DiagnosticBundle {
    let cfg = st.config.read().map(|g| g.clone()).unwrap_or_default();
    let health_full = st.build_health();
    let compatibility = crate::hid_proto::scan_hid_compatibility(health_full.hid_connected);
    let recent_logs: Vec<String> = st
        .logs
        .lock()
        .map(|g| {
            g.iter()
                .rev()
                .take(80)
                .collect::<Vec<_>>()
                .into_iter()
                .rev()
                .map(|l| sanitize_diagnostic_text(l, &cfg, &st.ipc_token))
                .collect()
        })
        .unwrap_or_default();

    let created_at = chrono::Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let ts_file = chrono::Local::now().format("%Y%m%d-%H%M%S").to_string();
    let bundle_id = format!("diag-{ts_file}");
    let report_kind = if req.report_kind.trim().is_empty() {
        "feedback".to_string()
    } else {
        req.report_kind.trim().to_string()
    };

    let mut bundle = deck_core::DiagnosticBundle {
        bundle_id: bundle_id.clone(),
        created_at,
        report_kind,
        app_version: env!("CARGO_PKG_VERSION").to_string(),
        os: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        health: deck_core::DiagnosticHealthSummary {
            app_version: env!("CARGO_PKG_VERSION").to_string(),
            device_connected: health_full.hid_connected,
            engine_rss_mb: health_full.ram_mb as f64,
            hid_tiles_per_s: health_full.hid_tiles_per_s,
            obs_connected: health_full.obs_connected,
            smart_home_connected: health_full.smart_home_connected,
        },
        compatibility,
        sanitized_logs: recent_logs,
        user_message: sanitize_diagnostic_text(req.user_message.trim(), &cfg, &st.ipc_token),
        user_contact: req.user_contact.trim().chars().take(120).collect(),
        device_label: req.device_label.trim().chars().take(120).collect(),
        saved_path: None,
        privacy_notice: "Nenhum CEP, endereço, cidade, coordenada, IP doméstico, token, senha ou nome de usuário do Windows é incluído neste pacote.".into(),
    };

    if save_to_disk {
        if let Some(parent) = st.config_path.parent() {
            let diag_dir = parent.join("diagnostics");
            if std::fs::create_dir_all(&diag_dir).is_ok() {
                let file_path = diag_dir.join(format!("{bundle_id}.json"));
                if let Ok(json) = serde_json::to_string_pretty(&bundle) {
                    if std::fs::write(&file_path, json).is_ok() {
                        bundle.saved_path = Some(file_path.to_string_lossy().to_string());
                    }
                }
            }
        }
    }

    bundle
}

fn build_github_issue_url(bundle: &deck_core::DiagnosticBundle) -> String {
    let primary_dev = bundle
        .compatibility
        .devices
        .first()
        .map(|d| format!("{} ({}:{})", if d.product.is_empty() { "HID" } else { &d.product }, d.vid_hex, d.pid_hex))
        .unwrap_or_else(|| "Nenhum HID detectado".into());

    let (label, prefix) = match bundle.report_kind.as_str() {
        "compatibility" => ("compatibilidade", "[Compatibilidade]"),
        "bug_logs" => ("bug", "[Logs/Erro]"),
        _ => ("feedback", "[Recado/Feedback]"),
    };
    let title = format!(
        "{prefix} DeckStudio v{} — {}",
        bundle.app_version,
        if bundle.device_label.is_empty() { &primary_dev } else { &bundle.device_label }
    );

    let devices_md = if bundle.compatibility.devices.is_empty() {
        "- Nenhum dispositivo HID vendor-defined detectado".to_string()
    } else {
        bundle
            .compatibility
            .devices
            .iter()
            .take(5)
            .map(|d| {
                format!(
                    "- `{}:{}` — {} {} (`{}`)",
                    d.vid_hex, d.pid_hex, d.manufacturer, d.product, d.compatibility_tier
                )
            })
            .collect::<Vec<_>>()
            .join("\n")
    };

    let logs_tail = bundle
        .sanitized_logs
        .iter()
        .rev()
        .take(20)
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .cloned()
        .collect::<Vec<_>>()
        .join("\n");

    let mut body = format!(
        "### Relato do Usuário\n- **Versão:** v{} ({}/{})\n- **Dispositivo informado:** {}\n- **Contato opcional (para aviso de melhoria):** {}\n\n**Mensagem:**\n{}\n\n### Dispositivos HID Detectados\n{}\n\n### Saúde do Engine\n- HID conectado: `{}` | RAM: `{:.1} MB` | OBS: `{}` | SmartHome: `{}`\n\n### Últimos Logs Sanitizados\n```text\n{}\n```\n\n> _Privacidade: nenhum CEP, endereço, cidade, coordenada, IP doméstico, token ou usuário do Windows foi incluído._",
        bundle.app_version,
        bundle.os,
        bundle.arch,
        if bundle.device_label.is_empty() { "—" } else { &bundle.device_label },
        if bundle.user_contact.is_empty() { "Não informado" } else { &bundle.user_contact },
        if bundle.user_message.is_empty() { "(sem mensagem)" } else { &bundle.user_message },
        devices_md,
        bundle.health.device_connected,
        bundle.health.engine_rss_mb,
        bundle.health.obs_connected,
        bundle.health.smart_home_connected,
        if logs_tail.is_empty() { "(sem logs)" } else { &logs_tail },
    );
    if body.len() > 3200 {
        body.truncate(3200);
        body.push_str("\n... (truncado para URL — anexe o JSON salvo se precisar)");
    }

    format!(
        "https://github.com/wagnerglorenz/DeckStudio/issues/new?title={}&labels={}&body={}",
        percent_encode_query(&title),
        percent_encode_query(label),
        percent_encode_query(&body),
    )
}

async fn get_compatibility_scan(State(st): State<Arc<EngineShared>>) -> Json<deck_core::CompatibilityReportResponse> {
    let connected = st.device.is_connected();
    let report = tokio::task::spawn_blocking(move || crate::hid_proto::scan_hid_compatibility(connected))
        .await
        .unwrap_or_default();
    Json(report)
}

async fn post_diagnostic_bundle(
    State(st): State<Arc<EngineShared>>,
    Json(req): Json<deck_core::DiagnosticBundleRequest>,
) -> Json<deck_core::DiagnosticBundle> {
    let bundle = build_diagnostic_bundle_inner(&st, &req, false);
    Json(bundle)
}

const DAILY_GITHUB_SUBMIT_LIMIT: usize = 3;
const FEEDBACK_WORKER_URL: &str = "https://deckstudio-feedback.wagnerglorenz.workers.dev/";

fn count_today_diagnostics(diag_dir: &std::path::Path, today_ymd: &str) -> usize {
    let prefix = format!("diag-{today_ymd}-");
    let Ok(rd) = std::fs::read_dir(diag_dir) else {
        return 0;
    };
    rd.flatten()
        .filter(|e| {
            e.file_name()
                .to_str()
                .map(|n| n.starts_with(&prefix) && n.ends_with(".json"))
                .unwrap_or(false)
        })
        .count()
}

async fn post_feedback_submit(
    State(st): State<Arc<EngineShared>>,
    Json(req): Json<deck_core::DiagnosticBundleRequest>,
) -> Json<deck_core::DiagnosticSubmitResponse> {
    let today_ymd = chrono::Local::now().format("%Y%m%d").to_string();
    let used_before = st
        .config_path
        .parent()
        .map(|p| count_today_diagnostics(&p.join("diagnostics"), &today_ymd))
        .unwrap_or(0);

    if used_before >= DAILY_GITHUB_SUBMIT_LIMIT {
        st.push_log(format!(
            "[DIAGNOSTIC] Limite diário atingido ({used_before}/{DAILY_GITHUB_SUBMIT_LIMIT} envios hoje)."
        ));
        return Json(deck_core::DiagnosticSubmitResponse {
            submitted_remotely: false,
            saved_path: None,
            issue_url: None,
            message: format!(
                "Limite diário atingido ({DAILY_GITHUB_SUBMIT_LIMIT} envios para o GitHub por dia para evitar spam). Tente novamente amanhã."
            ),
            rate_limited: true,
            used_today: used_before as u8,
            daily_limit: DAILY_GITHUB_SUBMIT_LIMIT as u8,
        });
    }

    let bundle = build_diagnostic_bundle_inner(&st, &req, true);
    let fallback_issue_url = build_github_issue_url(&bundle);
    let saved_path = bundle.saved_path.clone();
    let used_after = (used_before + 1).min(DAILY_GITHUB_SUBMIT_LIMIT) as u8;

    let endpoint = std::env::var("DECKSTUDIO_FEEDBACK_URL")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| FEEDBACK_WORKER_URL.to_string());

    if let Ok(client) = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(8))
        .build()
    {
        if let Ok(resp) = client.post(&endpoint).json(&bundle).send().await {
            if resp.status().is_success() {
                if let Ok(body) = resp.json::<serde_json::Value>().await {
                    if body.get("ok").and_then(|v| v.as_bool()) == Some(true) {
                        let issue_num = body.get("issue_number").and_then(|v| v.as_u64());
                        let issue_url = body
                            .get("issue_url")
                            .and_then(|v| v.as_str())
                            .map(str::to_string);
                        st.push_log(format!(
                            "[DIAGNOSTIC] Enviado automaticamente ao GitHub ({used_after}/{DAILY_GITHUB_SUBMIT_LIMIT} hoje)."
                        ));
                        return Json(deck_core::DiagnosticSubmitResponse {
                            submitted_remotely: true,
                            saved_path,
                            issue_url,
                            message: match issue_num {
                                Some(n) => format!(
                                    "Enviado automaticamente para o GitHub! Issue #{n} criada ({used_after}/{DAILY_GITHUB_SUBMIT_LIMIT} hoje)."
                                ),
                                None => format!(
                                    "Enviado automaticamente para o GitHub ({used_after}/{DAILY_GITHUB_SUBMIT_LIMIT} hoje)!"
                                ),
                            },
                            rate_limited: false,
                            used_today: used_after,
                            daily_limit: DAILY_GITHUB_SUBMIT_LIMIT as u8,
                        });
                    }
                }
            }
        }
    }

    st.push_log(format!(
        "[DIAGNOSTIC] Pacote sanitizado {} salvo; usando fallback GitHub ({used_after}/{DAILY_GITHUB_SUBMIT_LIMIT} hoje).",
        bundle.bundle_id
    ));
    Json(deck_core::DiagnosticSubmitResponse {
        submitted_remotely: false,
        saved_path,
        issue_url: Some(fallback_issue_url),
        message: format!(
            "Pacote sanitizado salvo ({used_after}/{DAILY_GITHUB_SUBMIT_LIMIT} envios hoje) e link do GitHub Issue pronto!"
        ),
        rate_limited: false,
        used_today: used_after,
        daily_limit: DAILY_GITHUB_SUBMIT_LIMIT as u8,
    })
}

#[cfg(test)]
mod diagnostic_tests {
    use super::*;

    #[test]
    fn sanitize_diagnostic_redacts_cep_city_ip_user_and_tokens() {
        let mut cfg = AppConfig::default();
        cfg.weather.cep = "97010-110".into();
        cfg.weather.city = "Santa Maria".into();
        cfg.weather.lat = -29.68417;
        cfg.weather.lon = -53.80694;
        cfg.smart_home.token = "secret_ha_token_123".into();
        cfg.smart_home.url = "http://192.168.0.166:8123".into();
        cfg.obs.password = "obs_pass_999".into();

        let raw = "Clima Santa Maria (97010-110) lat=-29.68 lon=-53.81; path=C:\\Users\\wagne\\Documents\\DeckStudio; url=http://192.168.0.166:8123 tok=secret_ha_token_123 obs=obs_pass_999 cep2=01310-100 ip2=10.0.0.42";
        let clean = sanitize_diagnostic_text(raw, &cfg, "ipc_tok_abc");

        assert!(!clean.contains("97010-110"));
        assert!(!clean.contains("01310-100"));
        assert!(!clean.contains("Santa Maria"));
        assert!(!clean.contains("192.168.0.166"));
        assert!(!clean.contains("10.0.0.42"));
        assert!(!clean.contains("wagne"));
        assert!(!clean.contains("secret_ha_token_123"));
        assert!(!clean.contains("obs_pass_999"));
        assert!(!clean.contains("-29.68"));
        assert!(!clean.contains("-53.81"));
    }
}
