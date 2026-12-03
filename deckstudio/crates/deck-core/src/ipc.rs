use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EngineHealth {
    pub ram_mb: f64,
    pub cpu_pct: f64,
    pub hid_connected: bool,
    pub hid_tiles_per_s: f32,
    pub nic_name: String,
    pub nic_discards: u64,
    pub uptime_s: u64,
    pub obs_connected: bool,
    pub obs_recording: bool,
    pub obs_paused: bool,
    pub obs_scene: String,
    #[serde(default)]
    pub smart_home_connected: bool,
    pub weather_temp_c: Option<f64>,
    pub weather_tmin: Option<f64>,
    pub weather_tmax: Option<f64>,
    pub weather_city: String,
    pub active_profile: String,
    pub active_page: String,
    pub folder_stack: Vec<String>,
    pub active_theme: String,
    pub brightness: u8,
    pub paused: bool,
    pub recent_logs: Vec<String>,
    #[serde(default)]
    pub platform: String,
    #[serde(default)]
    pub session_type: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourceStatus {
    pub id: String,
    pub name: String,
    pub active: bool,
    pub sensor_count: usize,
    pub status_text: String,
    pub setup_guide: Vec<String>,
    pub endpoint: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SensorReading {
    pub id: String,
    pub label: String,
    pub source: String,
    pub value: f64,
    pub unit: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ObsCatalog {
    pub connected: bool,
    pub current_scene: String,
    pub scenes: Vec<String>,
    pub audio_inputs: Vec<String>,
    #[serde(default)]
    pub sources: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GridPreviewResponse {
    pub profile: String,
    pub page: String,
    pub folder_stack: Vec<String>,
    pub tiles_b64: BTreeMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImportManifestRequest {
    pub path: String,
    pub profile_id: String,
    pub profile_name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WeatherCepRequest {
    pub cep: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct AutostartStatus {
    pub engine_enabled: bool,
    pub dash_enabled: bool,
    pub engine_path: String,
    pub dash_path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AutostartUpdate {
    pub engine_enabled: bool,
    pub dash_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct UpdateCheckResponse {
    pub current_version: String,
    pub latest_version: String,
    pub update_available: bool,
    pub release_notes: String,
    pub download_url: String,
    pub sha256: Option<String>,
    pub published_at: String,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct UpdateInstallStatus {
    pub state: String, // "idle" | "downloading" | "verifying" | "installing" | "error"
    pub progress_pct: u8,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct AudioDeviceInfo {
    pub id: String,
    pub name: String,
    pub flow: String, // "render" | "capture"
    pub is_default: bool,
    pub volume_pct: u8,
    pub muted: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemResetRequest {
    #[serde(default)]
    pub mode: String, // "soft" | "hard"
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SmartHomeEntityInfo {
    pub entity_id: String,
    pub name: String,
    pub domain: String,
    pub state: String,
    pub brightness_pct: Option<u8>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SmartHomeStatusResponse {
    pub connected: bool,
    pub provider: String,
    pub entity_count: usize,
    pub error: Option<String>,
    pub entities: Vec<SmartHomeEntityInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct HidDeviceProbe {
    pub vid: u16,
    pub pid: u16,
    pub vid_hex: String,
    pub pid_hex: String,
    pub manufacturer: String,
    pub product: String,
    pub usage_page: u16,
    pub usage: u16,
    pub compatibility_tier: String, // "verified" | "candidate_mirabox" | "roadmap_knobs" | "incompatible" | "unknown"
    pub compatibility_note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct CompatibilityReportResponse {
    pub active_device_connected: bool,
    pub devices: Vec<HidDeviceProbe>,
    pub conflicting_processes: Vec<String>,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct DiagnosticHealthSummary {
    pub app_version: String,
    pub device_connected: bool,
    pub engine_rss_mb: f64,
    pub hid_tiles_per_s: f32,
    pub obs_connected: bool,
    pub smart_home_connected: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct DiagnosticBundleRequest {
    #[serde(default)]
    pub report_kind: String, // "compatibility" | "bug_logs" | "feedback"
    #[serde(default)]
    pub user_message: String,
    #[serde(default)]
    pub user_contact: String,
    #[serde(default)]
    pub device_label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct DiagnosticBundle {
    pub bundle_id: String,
    pub created_at: String,
    pub report_kind: String,
    pub app_version: String,
    pub os: String,
    pub arch: String,
    pub health: DiagnosticHealthSummary,
    pub compatibility: CompatibilityReportResponse,
    pub sanitized_logs: Vec<String>,
    pub user_message: String,
    pub user_contact: String,
    pub device_label: String,
    pub saved_path: Option<String>,
    pub privacy_notice: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct DiagnosticSubmitResponse {
    pub submitted_remotely: bool,
    pub saved_path: Option<String>,
    pub issue_url: Option<String>,
    pub message: String,
    #[serde(default)]
    pub rate_limited: bool,
    #[serde(default)]
    pub used_today: u8,
    #[serde(default)]
    pub daily_limit: u8,
}
