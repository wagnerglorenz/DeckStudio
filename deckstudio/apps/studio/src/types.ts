export interface NightModeConfig {
  enabled: boolean;
  day_hour: number;
  day_brightness: number;
  night_hour: number;
  night_brightness: number;
}

export interface DeviceConfig {
  brightness: number;
  refresh_ms: number;
  max_tiles_per_s: number;
  night_mode: NightModeConfig;
}

export interface ThemeConfig {
  name: string;
  style: "llm_dash" | "classic_spark" | "cyberpunk" | "matrix" | "obsidian_pro" | string;
  surface_style?: string;
  background: string;
  card_bg: string;
  card_border: string;
  chart: string;
  text: string;
  muted: string;
  active: string;
  accent: string;
  glow_color?: string;
  temp_colors: boolean;
}

export interface ColorRules {
  temp_yellow: number;
  temp_red: number;
  mem_yellow: number;
  mem_red: number;
}

export interface SensorSourcesConfig {
  priority: string[];
  aida64_enabled: boolean;
  aida64_watchdog: boolean;
  librehwm_enabled: boolean;
  librehwm_url: string;
  hwinfo_enabled: boolean;
  native_nvml_enabled: boolean;
  vram_total_mb: number;
}

export interface ObsConfig {
  host: string;
  port: number;
  password_env: string;
  password: string;
}

export interface WeatherConfig {
  cep?: string;
  city: string;
  lat: number;
  lon: number;
  refresh_minutes: number;
}

export interface SmartProfileRule {
  id: string;
  name: string;
  exe_name: string;
  profile: string;
  page?: string | null;
  enabled: boolean;
}

export interface SmartProfilesConfig {
  enabled: boolean;
  rules: SmartProfileRule[];
}

export interface SmartHomeRoutine {
  id: string;
  name: string;
  icon: string;
  color?: string | null;
  targets: SmartHomeSceneTarget[];
  hold_to_off: boolean;
}

export interface SmartHomeConfig {
  provider: string;
  enabled: boolean;
  url: string;
  token: string;
  token_env: string;
  favorite_entities: string[];
  routines?: SmartHomeRoutine[];
}

export interface SmartHomeSceneTarget {
  entity_id: string;
  name: string;
  state: "on" | "off" | "toggle" | string;
  brightness_pct?: number | null;
}

export interface SmartHomeEntityInfo {
  entity_id: string;
  name: string;
  domain: string;
  state: string;
  brightness_pct?: number | null;
}

export interface SmartHomeStatusResponse {
  connected: boolean;
  provider: string;
  entity_count: number;
  error?: string | null;
  entities: SmartHomeEntityInfo[];
}

export type ActionStep =
  | { step_kind: "delay"; ms: number }
  | { step_kind: "action"; action: ActionConfig };

export type ActionConfig =
  | { kind: "page"; target: string }
  | { kind: "folder"; target: string }
  | { kind: "folder_back" }
  | { kind: "theme"; target: string }
  | { kind: "brightness"; value: number; relative: boolean }
  | {
      kind: "obs";
      op: string;
      name?: string | null;
      input?: string | null;
      source?: string | null;
      scene?: string | null;
    }
  | { kind: "hotkey"; keys: string[] }
  | { kind: "run"; program: string; args: string[] }
  | { kind: "text"; content: string }
  | { kind: "media"; op: string }
  | { kind: "soundboard"; path: string }
  | { kind: "webhook"; url: string; method: string; allow_lan?: boolean }
  | {
      kind: "smart_home";
      op: "toggle" | "turn_on" | "turn_off" | "scene" | string;
      entity_id: string;
      entity_name: string;
      brightness_pct?: number | null;
      targets: SmartHomeSceneTarget[];
    }
  | { kind: "audio_app"; op: "vol_up" | "vol_down" | "mute" | string; process: string; step?: number }
  | {
      kind: "audio_device";
      op: "vol_up" | "vol_down" | "toggle_mute" | "mute_on" | "unmute" | "set_volume" | string;
      flow: "render" | "capture" | string;
      device_id: string;
      device_name: string;
      step?: number;
      level?: number;
    }
  | { kind: "timer"; op: "toggle" | "reset" | "pomodoro" | string; seconds: number }
  | { kind: "multi_action"; name: string; steps: ActionStep[] };

export interface BackupCandidate {
  path: string;
  source: string;
  modified_ts: number;
  profiles_count: number;
}

export interface TileConfig {
  type: "sensor" | "button" | "folder" | string;
  title: string;
  subtitle: string;
  icon?: string | null;
  custom_image_b64?: string | null;
  widget?: string | null;
  id?: string | null;
  unit: string;
  decimals: number;
  min?: number | null;
  max?: number | null;
  group?: string | null;
  style?: "ring" | "card" | string | null;
  is_temp: boolean;
  state?: string | null;
  bg_color?: string | null;
  border_color?: string | null;
  text_color?: string | null;
  icon_color?: string | null;
  action?: ActionConfig | null;
  long_press_action?: ActionConfig | null;
  long_press_ms?: number | null;
}

export interface ProfileConfig {
  name: string;
  page_order?: string[];
  pages: Record<string, Record<string, TileConfig>>;
  folders?: Record<string, Record<string, TileConfig>>;
}

export interface AppConfig {
  device: DeviceConfig;
  active_theme: string;
  themes: Record<string, ThemeConfig>;
  color_rules: ColorRules;
  sensor_sources: SensorSourcesConfig;
  obs: ObsConfig;
  weather: WeatherConfig;
  smart_profiles: SmartProfilesConfig;
  smart_home?: SmartHomeConfig;
  active_profile: string;
  profiles: Record<string, ProfileConfig>;
  update_feed_url?: string;
}

export interface EngineHealth {
  ram_mb: number;
  cpu_pct: number;
  hid_connected: boolean;
  hid_tiles_per_s: number;
  nic_name: string;
  nic_discards: number;
  uptime_s: number;
  obs_connected: boolean;
  obs_recording: boolean;
  obs_paused: boolean;
  obs_scene: string;
  smart_home_connected?: boolean;
  weather_temp_c: number | null;
  weather_tmin: number | null;
  weather_tmax: number | null;
  weather_city: string;
  active_profile: string;
  active_page: string;
  folder_stack: string[];
  active_theme: string;
  brightness: number;
  paused: boolean;
  recent_logs: string[];
  platform?: "windows" | "linux" | string;
  session_type?: string | null;
}

export interface SourceStatus {
  id: string;
  name: string;
  active: boolean;
  sensor_count: number;
  status_text: string;
  setup_guide: string[];
  endpoint?: string | null;
}

export interface SensorReading {
  id: string;
  label: string;
  source: string;
  value: number;
  unit: string;
}

export interface AudioDeviceInfo {
  id: string;
  name: string;
  flow: "render" | "capture" | string;
  is_default: boolean;
  volume_pct: number;
  muted: boolean;
}

export interface ObsCatalog {
  connected: boolean;
  current_scene: string;
  scenes: string[];
  audio_inputs: string[];
  sources?: string[];
}

export interface GridPreviewResponse {
  profile: string;
  page: string;
  folder_stack: string[];
  tiles_b64: Record<string, string>;
}

export interface AutostartStatus {
  engine_enabled: boolean;
  dash_enabled: boolean;
  engine_path: string;
  dash_path: string;
}

export interface UpdateCheckResponse {
  current_version: string;
  latest_version: string;
  update_available: boolean;
  release_notes: string;
  download_url: string;
  sha256?: string | null;
  published_at: string;
  error?: string | null;
}

export interface HidDeviceProbe {
  vid: number;
  pid: number;
  vid_hex: string;
  pid_hex: string;
  manufacturer: string;
  product: string;
  usage_page: number;
  usage: number;
  compatibility_tier: "verified" | "candidate_mirabox" | "roadmap_knobs" | "incompatible" | "unknown" | string;
  compatibility_note: string;
}

export interface CompatibilityReportResponse {
  active_device_connected: boolean;
  devices: HidDeviceProbe[];
  conflicting_processes: string[];
  summary: string;
}

export interface DiagnosticHealthSummary {
  app_version: string;
  device_connected: boolean;
  engine_rss_mb: number;
  hid_tiles_per_s: number;
  obs_connected: boolean;
  smart_home_connected: boolean;
}

export interface DiagnosticBundleRequest {
  report_kind: "compatibility" | "bug_logs" | "feedback";
  user_message: string;
  user_contact: string;
  device_label: string;
}

export interface DiagnosticBundle {
  bundle_id: string;
  created_at: string;
  report_kind: string;
  app_version: string;
  os: string;
  arch: string;
  health: DiagnosticHealthSummary;
  compatibility: CompatibilityReportResponse;
  sanitized_logs: string[];
  user_message: string;
  user_contact: string;
  device_label: string;
  saved_path?: string | null;
  privacy_notice: string;
}

export interface DiagnosticSubmitResponse {
  submitted_remotely: boolean;
  saved_path?: string | null;
  issue_url?: string | null;
  message: string;
  rate_limited?: boolean;
  used_today?: number;
  daily_limit?: number;
}

export interface UpdateInstallStatus {
  state: "idle" | "downloading" | "verifying" | "installing" | "error" | string;
  progress_pct: number;
  message: string;
}
