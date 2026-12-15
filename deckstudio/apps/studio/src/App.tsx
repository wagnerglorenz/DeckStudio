import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import { getPopularApps, PAGE_TEMPLATES } from "./appCatalog";
import { AppLogoIcon, Button, Card, DeckLogo, ICON_CATALOG, KpiCard, ObsSourcesInspector, StatusPill, UiIcon, type UiIconName } from "./design-system";
import type {
  ActionConfig,
  ActionStep,
  AppConfig,
  AudioDeviceInfo,
  AutostartStatus,
  BackupCandidate,
  CompatibilityReportResponse,
  DiagnosticBundle,
  DiagnosticSubmitResponse,
  EngineHealth,
  GridPreviewResponse,
  ObsCatalog,
  SensorReading,
  SmartHomeConfig,
  SmartHomeRoutine,
  SmartHomeSceneTarget,
  SmartHomeStatusResponse,
  SourceStatus,
  TileConfig,
  UpdateCheckResponse,
  UpdateInstallStatus,
} from "./types";

type TabId = "editor" | "themes" | "profiles" | "sources" | "health" | "automations" | "weather" | "about";

function buildSmartHomeHoldOffAction(act: ActionConfig): ActionConfig | null {
  if (act.kind !== "smart_home") return null;
  if (act.op === "scene") {
    const offTargets = act.targets
      .filter((t) => t.entity_id.trim())
      .map((t) => ({ ...t, state: "off", brightness_pct: null }));
    return {
      kind: "smart_home",
      op: "scene",
      entity_id: "",
      entity_name: act.entity_name || "Desligar Tudo",
      brightness_pct: null,
      targets: offTargets,
    };
  }
  if (!act.entity_id.trim()) return null;
  return {
    kind: "smart_home",
    op: "turn_off",
    entity_id: act.entity_id,
    entity_name: act.entity_name,
    brightness_pct: null,
    targets: [],
  };
}

function suggestSmartHomeIcon(entityId: string, name: string): string {
  const s = `${entityId} ${name}`.toLowerCase();
  if (s.includes("sukuna") || s.includes("vacuum") || s.includes("robo")) return "robot_vacuum";
  if (s.includes("ar_condicionado") || s.includes("ar-condicionado") || s.includes("ar condicionado") || s.includes("midea") || entityId.startsWith("climate.")) return "ac_unit";
  if (s.includes("toca_disco") || s.includes("toca disco")) return "lamp_vinyl";
  if (s.includes("teto_pc") || s.includes("teto pc")) return "lamp_ceiling";
  if (s.includes("mesa_pc") || s.includes("mesa pc")) return "lamp_desk";
  if (s.includes("movel") || s.includes("móvel")) return "lamp_furniture";
  if (s.includes("led_parede") || s.includes("led parede")) return "lamp_strip";
  if (s.includes("chao") || s.includes("chão")) return "lamp_floor";
  if (s.includes("canto")) return "lamp_corner";
  if (s.includes("sofa") || s.includes("sofá")) return "lamp_sofa";
  if (s.includes("luz_tv") || s.includes("luz tv")) return "lamp_tv";
  if (s.includes("samsung") || s.includes("xbox") || entityId.startsWith("media_player.")) return "smart_tv";
  if (s.includes("carro") || s.includes("garagem")) return "lamp_garage";
  if (s.includes("sacada") || s.includes("frente") || s.includes("fundos")) return "lamp_balcony";
  if (s.includes("quarto") || s.includes("caio")) return "lamp_bedroom";
  if (s.includes("sala")) return "lamp_living";
  if (s.includes("cachorro") || s.includes("amarula") || s.includes("pirata") || s.includes("pet")) return "lamp_pets";
  if (s.includes("tomada") || s.includes("outlet")) return "smart_plug";
  return "lightbulb";
}

const GRID_KEYS: string[] = [];
for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 5; c++) GRID_KEYS.push(`${c},${r}`);
}
const STRIP_KEYS = ["5,0", "5,1", "5,2"];

const LIBRARY_TEMPLATES: Array<{ label: string; badge: string; color: string; tile: TileConfig }> = [
  {
    label: "Sensor Hardware (AIDA/NVML)",
    badge: "SNS",
    color: "#22C55E",
    tile: { type: "sensor", title: "GPU °C", subtitle: "", id: "GPU_TEMP", unit: "°", decimals: 0, min: 0, max: 100, group: "gpu", is_temp: true },
  },
  {
    label: "Rede (Download / Upload)",
    badge: "NET",
    color: "#22D3EE",
    tile: { type: "sensor", title: "DOWN", subtitle: "", id: "NET_DL", unit: "Mbps", decimals: 0, min: 0, max: 1000, group: "net_down", is_temp: false },
  },
  {
    label: "OBS: Gravar / Parar",
    badge: "REC",
    color: "#EF4444",
    tile: { type: "button", title: "Gravar", subtitle: "CLIQUE", icon: "record", unit: "", decimals: 0, is_temp: false, state: "record", action: { kind: "obs", op: "toggle_record" } },
  },
  {
    label: "OBS: Pausar Gravação",
    badge: "PAU",
    color: "#EAB308",
    tile: { type: "button", title: "Pausar", subtitle: "REC ATIVO", icon: "pause", unit: "", decimals: 0, is_temp: false, state: "record_pause", action: { kind: "obs", op: "toggle_record_pause" } },
  },
  {
    label: "OBS: Trocar Cena",
    badge: "SCN",
    color: "#38BDF8",
    tile: { type: "button", title: "Cena", subtitle: "OBS", icon: "studio", unit: "", decimals: 0, is_temp: false, action: { kind: "obs", op: "scene", name: "" } },
  },
  {
    label: "OBS: Ativar/Desativar Fonte",
    badge: "SRC",
    color: "#38BDF8",
    tile: { type: "button", title: "Fonte", subtitle: "TOGGLE", icon: "cam4k", unit: "", decimals: 0, is_temp: false, action: { kind: "obs", op: "toggle_source", source: "" } },
  },
  {
    label: "OBS: Mutar Áudio",
    badge: "VOL",
    color: "#38BDF8",
    tile: { type: "button", title: "Som", subtitle: "ATIVO", icon: "audio", unit: "", decimals: 0, is_temp: false, state: "mute", action: { kind: "obs", op: "toggle_mute", input: "Áudio do Jogo (A50 X Game)" } },
  },
  {
    label: "Áudio: Aumentar Volume (Fone)",
    badge: "VOL+",
    color: "#22D3EE",
    tile: {
      type: "button",
      title: "Fone +",
      subtitle: "",
      icon: "volume_up",
      unit: "",
      decimals: 0,
      is_temp: false,
      action: { kind: "audio_device", op: "vol_up", flow: "render", device_id: "", device_name: "", step: 0.05 },
    },
  },
  {
    label: "Áudio: Baixar Volume (Fone)",
    badge: "VOL-",
    color: "#22D3EE",
    tile: {
      type: "button",
      title: "Fone -",
      subtitle: "",
      icon: "volume_down",
      unit: "",
      decimals: 0,
      is_temp: false,
      action: { kind: "audio_device", op: "vol_down", flow: "render", device_id: "", device_name: "", step: 0.05 },
    },
  },
  {
    label: "Áudio: Mutar Microfone (Windows)",
    badge: "MIC",
    color: "#22C55E",
    tile: {
      type: "button",
      title: "Mic",
      subtitle: "",
      icon: "mic",
      unit: "",
      decimals: 0,
      is_temp: false,
      action: { kind: "audio_device", op: "toggle_mute", flow: "capture", device_id: "", device_name: "", step: 0.05 },
    },
  },
  {
    label: "Áudio: Volume Microfone (+)",
    badge: "MIC+",
    color: "#22C55E",
    tile: {
      type: "button",
      title: "Mic +",
      subtitle: "",
      icon: "mic",
      unit: "",
      decimals: 0,
      is_temp: false,
      action: { kind: "audio_device", op: "vol_up", flow: "capture", device_id: "", device_name: "", step: 0.05 },
    },
  },
  {
    label: "OBS: Transmissão (Live)",
    badge: "LIVE",
    color: "#EC4899",
    tile: { type: "button", title: "Live", subtitle: "STREAM", icon: "studio", unit: "", decimals: 0, is_temp: false, action: { kind: "obs", op: "toggle_stream" } },
  },
  {
    label: "OBS: Câmera Virtual",
    badge: "CAM",
    color: "#22D3EE",
    tile: { type: "button", title: "Cam Virt", subtitle: "LIGAR", icon: "cam4k", unit: "", decimals: 0, is_temp: false, action: { kind: "obs", op: "toggle_virtualcam" } },
  },
  {
    label: "OBS: Salvar Replay",
    badge: "RPL",
    color: "#F59E0B",
    tile: { type: "button", title: "Replay", subtitle: "SALVAR", icon: "multi", unit: "", decimals: 0, is_temp: false, action: { kind: "obs", op: "save_replay" } },
  },
  {
    label: "OBS: Modo Estúdio",
    badge: "STD",
    color: "#8B5CF6",
    tile: { type: "button", title: "Estúdio", subtitle: "MODO", icon: "studio", unit: "", decimals: 0, is_temp: false, action: { kind: "obs", op: "toggle_studio_mode" } },
  },
  {
    label: "Multi-Action (Sequência)",
    badge: "M+",
    color: "#A855F7",
    tile: { type: "button", title: "Macro", subtitle: "SEQ", icon: "multi", unit: "", decimals: 0, is_temp: false, action: { kind: "multi_action", name: "Nova Sequência", steps: [{ step_kind: "delay", ms: 250 }] } },
  },
  {
    label: "Atalho de Teclado (Hotkey)",
    badge: "KEY",
    color: "#94A3B8",
    tile: { type: "button", title: "Atalho", subtitle: "CTRL+S", unit: "", decimals: 0, is_temp: false, action: { kind: "hotkey", keys: ["CTRL", "S"] } },
  },
  {
    label: "Abrir App: OBS Studio",
    badge: "OBS",
    color: "#38BDF8",
    tile: { type: "button", title: "OBS", subtitle: "ABRIR", icon: "obs", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe", args: [] } },
  },
  {
    label: "Abrir App: Discord",
    badge: "APP",
    color: "#5865F2",
    tile: { type: "button", title: "Discord", subtitle: "ABRIR", icon: "discord", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "%LOCALAPPDATA%\\Discord\\Update.exe", args: ["--processStart", "Discord.exe"] } },
  },
  {
    label: "Abrir App: Spotify",
    badge: "APP",
    color: "#1DB954",
    tile: { type: "button", title: "Spotify", subtitle: "ABRIR", icon: "spotify", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "%APPDATA%\\Spotify\\Spotify.exe", args: [] } },
  },
  {
    label: "Abrir App: Google Chrome",
    badge: "WEB",
    color: "#4285F4",
    tile: { type: "button", title: "Chrome", subtitle: "ABRIR", icon: "chrome", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", args: [] } },
  },
  {
    label: "Abrir App: VS Code",
    badge: "DEV",
    color: "#007ACC",
    tile: { type: "button", title: "VS Code", subtitle: "ABRIR", icon: "vscode", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "%LOCALAPPDATA%\\Programs\\Microsoft VS Code\\Code.exe", args: [] } },
  },
  {
    label: "Abrir App: Steam",
    badge: "GAM",
    color: "#66C0F4",
    tile: { type: "button", title: "Steam", subtitle: "ABRIR", icon: "steam", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "C:\\Program Files (x86)\\Steam\\steam.exe", args: [] } },
  },
  {
    label: "Abrir App: Antigravity",
    badge: "AGY",
    color: "#38BDF8",
    tile: { type: "button", title: "Antigravity", subtitle: "ABRIR", icon: "antigravity", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "%LOCALAPPDATA%\\Programs\\antigravity\\Antigravity.exe", args: [] } },
  },
  {
    label: "Abrir App: Claude Code",
    badge: "CLI",
    color: "#D97757",
    tile: { type: "button", title: "Claude", subtitle: "CODE", icon: "claude_code", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "wt.exe", args: ["new-tab", "--title", "Claude Code", "cmd", "/k", "%USERPROFILE%\\.local\\bin\\claude.exe"] } },
  },
  {
    label: "Abrir App: NVIDIA Broadcast",
    badge: "NV",
    color: "#76B900",
    tile: { type: "button", title: "Broadcast", subtitle: "ABRIR", icon: "nvidia_broadcast", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "C:\\Program Files\\NVIDIA Corporation\\NVIDIA Broadcast\\NVIDIA Broadcast.exe", args: [] } },
  },
  {
    label: "Abrir App: Paseo",
    badge: "PAS",
    color: "#22D3EE",
    tile: { type: "button", title: "Paseo", subtitle: "ABRIR", icon: "paseo", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "%LOCALAPPDATA%\\Programs\\Paseo\\Paseo.exe", args: [] } },
  },
  {
    label: "Abrir App: DaVinci Resolve",
    badge: "VID",
    color: "#F59E0B",
    tile: { type: "button", title: "DaVinci", subtitle: "ABRIR", icon: "davinci", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "C:\\Program Files\\Blackmagic Design\\DaVinci Resolve\\Resolve.exe", args: [] } },
  },
  {
    label: "Abrir App: AIDA64 Extreme",
    badge: "SYS",
    color: "#EF4444",
    tile: { type: "button", title: "AIDA64", subtitle: "ABRIR", icon: "aida64", unit: "", decimals: 0, is_temp: false, action: { kind: "run", program: "C:\\Program Files (x86)\\FinalWire\\AIDA64 Extreme\\aida64.exe", args: [] } },
  },
  {
    label: "Trocar Página",
    badge: "PAG",
    color: "#F59E0B",
    tile: { type: "button", title: "Página", subtitle: "IR", widget: "nav_next", unit: "", decimals: 0, is_temp: false, action: { kind: "page", target: "next" } },
  },
  {
    label: "Navegação: Página Anterior (<)",
    badge: "NAV<",
    color: "#22C55E",
    tile: { type: "button", title: "Anterior", subtitle: "", widget: "nav_prev", unit: "", decimals: 0, is_temp: false, action: { kind: "page", target: "prev" } },
  },
  {
    label: "Navegação: Próxima Página (>)",
    badge: "NAV>",
    color: "#22C55E",
    tile: { type: "button", title: "Próxima", subtitle: "", widget: "nav_next", unit: "", decimals: 0, is_temp: false, action: { kind: "page", target: "next" } },
  },
  {
    label: "Soundboard (WAV)",
    badge: "WAV",
    color: "#34D399",
    tile: { type: "button", title: "Som", subtitle: "WAV", icon: "audio", unit: "", decimals: 0, is_temp: false, action: { kind: "soundboard", path: "" } },
  },
  {
    label: "Casa: Alternar Luz / Tomada",
    badge: "LUZ",
    color: "#FBBF24",
    tile: {
      type: "button",
      title: "Luz PC",
      subtitle: "",
      icon: "lightbulb",
      unit: "",
      decimals: 0,
      is_temp: false,
      action: { kind: "smart_home", op: "toggle", entity_id: "", entity_name: "", targets: [] },
    },
  },
  {
    label: "Casa: Cena / Modo (Jogar)",
    badge: "MODO",
    color: "#F59E0B",
    tile: {
      type: "button",
      title: "Jogar",
      subtitle: "CENA",
      icon: "lightbulb",
      unit: "",
      decimals: 0,
      is_temp: false,
      action: { kind: "smart_home", op: "scene", entity_id: "", entity_name: "", targets: [] },
    },
  },
];

export default function App() {
  const [tab, setTab] = useState<TabId>("editor");
  const [savedCfg, setSavedCfg] = useState<AppConfig | null>(null);
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  const [history, setHistory] = useState<AppConfig[]>([]);
  const [future, setFuture] = useState<AppConfig[]>([]);
  const [saving, setSaving] = useState(false);
  const [draftPageId, setDraftPageId] = useState<string | null>(null);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showPageModal, setShowPageModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("obs");
  const [newPageSlug, setNewPageSlug] = useState<string>("obs");

  const [health, setHealth] = useState<EngineHealth | null>(null);
  const [preview, setPreview] = useState<GridPreviewResponse | null>(null);
  const [sources, setSources] = useState<SourceStatus[]>([]);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [obsCat, setObsCat] = useState<ObsCatalog>({ connected: false, current_scene: "", scenes: [], audio_inputs: [] });
  const [audioDevices, setAudioDevices] = useState<AudioDeviceInfo[]>([]);
  const [smartHomeStatus, setSmartHomeStatus] = useState<SmartHomeStatusResponse>({
    connected: false,
    provider: "home_assistant",
    entity_count: 0,
    entities: [],
  });
  const [shSearch, setShSearch] = useState("");
  const [shHideCloudAndDiag, setShHideCloudAndDiag] = useState(true);
  const [expandedPickerRoutineId, setExpandedPickerRoutineId] = useState<string | null>(null);
  const [pickerPageId, setPickerPageId] = useState<string>("");
  const [compatReport, setCompatReport] = useState<CompatibilityReportResponse | null>(null);
  const [compatLoading, setCompatLoading] = useState(false);
  const [diagKind, setDiagKind] = useState<"compatibility" | "bug_logs" | "feedback">("compatibility");
  const [diagDeviceLabel, setDiagDeviceLabel] = useState("");
  const [diagMessage, setDiagMessage] = useState("");
  const [diagContact, setDiagContact] = useState("");
  const [diagPreview, setDiagPreview] = useState<DiagnosticBundle | null>(null);
  const [diagPreviewOpen, setDiagPreviewOpen] = useState(false);
  const [diagSubmitting, setDiagSubmitting] = useState(false);
  const [diagResult, setDiagResult] = useState<DiagnosticSubmitResponse | null>(null);
  const [aboutPreviewOpen, setAboutPreviewOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string>("1,0");
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [draggingTileKey, setDraggingTileKey] = useState<string | null>(null);
  const [dropTargetTileKey, setDropTargetTileKey] = useState<string | null>(null);
  const [draggingPageId, setDraggingPageId] = useState<string | null>(null);
  const [dropTargetPageId, setDropTargetPageId] = useState<string | null>(null);
  const tileDragRef = useRef<{ key: string; startX: number; startY: number; active: boolean } | null>(null);
  const pageDragRef = useRef<{ id: string; startX: number; startY: number; active: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const [dragLibIdx, setDragLibIdx] = useState<number | null>(null);
  const [libFilter, setLibFilter] = useState("");
  const [sensorSearch, setSensorSearch] = useState("");
  const [sensorSourceFilter, setSensorSourceFilter] = useState("all");
  const [manifestPath, setManifestPath] = useState(
    "%APPDATA%\\HotSpot\\StreamDock\\profiles\\<seu-perfil>.sdProfile\\manifest.json",
  );
  const [toast, setToast] = useState<string>("");
  const [multiSteps, setMultiSteps] = useState<ActionStep[]>([
    { step_kind: "action", action: { kind: "obs", op: "scene", name: "2. ACC - Jogo Puro + Cam Sobreposta (16:9)" } },
    { step_kind: "delay", ms: 500 },
    { step_kind: "action", action: { kind: "obs", op: "toggle_record" } },
  ]);
  const [multiName, setMultiName] = useState("Modo Gravar Corrida (ACC)");
  const [autostart, setAutostart] = useState<AutostartStatus | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResponse | null>(null);
  const [updateStatus, setUpdateStatus] = useState<UpdateInstallStatus | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [cepSearching, setCepSearching] = useState(false);
  const [copiedTile, setCopiedTile] = useState<TileConfig | null>(null);
  const [backupSources, setBackupSources] = useState<BackupCandidate[]>([]);

  const lastEditGroupRef = useRef<{ key: string; ts: number }>({ key: "", ts: 0 });
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  const refreshRuntime = useCallback(async () => {
    try {
      const [h, p] = await Promise.all([api.getHealth(), api.getPreviewGrid()]);
      setHealth(h);
      setPreview(p);
    } catch {
      // Ignora falha transitória
    }
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [c, h, p, s, r, o] = await Promise.all([
        api.getConfig(),
        api.getHealth(),
        api.getPreviewGrid(),
        api.getSources(),
        api.getReadings(),
        api.getObsCatalog(),
      ]);
      setSavedCfg(c);
      setCfg(c);
      setHistory([]);
      setFuture([]);
      setHealth(h);
      setPreview(p);
      setSources(s);
      setReadings(r);
      setObsCat(o);
      api.getAutostart().then(setAutostart).catch(() => {});
      api.getAudioDevices().then(setAudioDevices).catch(() => {});
      api.getSmartHomeEntities().then(setSmartHomeStatus).catch(() => {});
      api.checkUpdate().then(setUpdateInfo).catch(() => {});
      api.getBackupSources().then(setBackupSources).catch(() => {});
    } catch {
      // Engine pode estar inicializando
    }
  }, []);

  useEffect(() => {
    refreshAll();
    const id = setInterval(async () => {
      try {
        const [h, p, s, r, o] = await Promise.all([
          api.getHealth(),
          api.getPreviewGrid(),
          api.getSources(),
          api.getReadings(),
          api.getObsCatalog(),
        ]);
        setHealth(h);
        setPreview(p);
        setSources(s);
        setReadings(r);
        setObsCat(o);
      } catch {
        // Ignora falha transitória
      }
    }, 1000);
    return () => clearInterval(id);
  }, [refreshAll]);

  const isDirty = useMemo(() => {
    if (!cfg || !savedCfg) return false;
    return JSON.stringify(cfg) !== JSON.stringify(savedCfg);
  }, [cfg, savedCfg]);

  const applyDraft = useCallback(
    (next: AppConfig, okMsg?: string, groupKey?: string) => {
      if (!cfg) return;
      const now = Date.now();
      const shouldCoalesce =
        Boolean(groupKey) &&
        lastEditGroupRef.current.key === groupKey &&
        now - lastEditGroupRef.current.ts < 700;

      if (!shouldCoalesce) {
        setHistory((prev) => [...prev.slice(-59), cfg]);
      }
      lastEditGroupRef.current = { key: groupKey ?? "", ts: now };
      setFuture([]);
      setCfg(next);
      if (okMsg) notify(okMsg);
    },
    [cfg, notify],
  );

  const undo = useCallback(() => {
    if (!cfg || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [cfg, ...f]);
    setCfg(prev);
    lastEditGroupRef.current = { key: "", ts: 0 };
    notify("Ação desfeita (clique em Salvar para aplicar)");
  }, [cfg, history, notify]);

  const redo = useCallback(() => {
    if (!cfg || future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, cfg]);
    setCfg(next);
    lastEditGroupRef.current = { key: "", ts: 0 };
    notify("Ação refeita (clique em Salvar para aplicar)");
  }, [cfg, future, notify]);

  const saveAll = useCallback(async () => {
    if (!cfg || saving) return;
    setSaving(true);
    try {
      const saved = await api.saveConfig(cfg);
      setSavedCfg(saved);
      setCfg(saved);
      await refreshRuntime();
      notify("Alterações salvas e aplicadas ao vivo");
    } catch (e) {
      notify(`Erro ao salvar: ${String(e)}`);
    } finally {
      setSaving(false);
    }
  }, [cfg, saving, refreshRuntime, notify]);

  const copiedTileRef = useRef<TileConfig | null>(null);
  copiedTileRef.current = copiedTile;
  const selectedTileRef = useRef<TileConfig | undefined>(undefined);
  const updateSelectedTileRef = useRef<((patch: Partial<TileConfig>, groupKey?: string) => void) | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (k === "y" || (k === "z" && e.shiftKey)) {
        e.preventDefault();
        redo();
      } else if (k === "s") {
        e.preventDefault();
        saveAll();
      } else if (k === "c" || k === "v") {
        const activeEl = document.activeElement as HTMLElement | null;
        const tag = activeEl?.tagName ?? "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || activeEl?.isContentEditable) {
          return;
        }
        if (k === "c") {
          const selText = window.getSelection()?.toString() ?? "";
          if (selText.length > 0) return;
          if (selectedTileRef.current) {
            e.preventDefault();
            setCopiedTile(JSON.parse(JSON.stringify(selectedTileRef.current)));
            notify("Tecla copiada! Vá para qualquer posição/página e aperte Ctrl+V");
          }
        } else if (k === "v" && copiedTileRef.current && updateSelectedTileRef.current) {
          e.preventDefault();
          updateSelectedTileRef.current(JSON.parse(JSON.stringify(copiedTileRef.current)));
          notify("Tecla colada (Ctrl+V)");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo, saveAll, notify]);

  const activeProfileId = health?.active_profile ?? cfg?.active_profile ?? "default";
  const currentProfile = cfg?.profiles[activeProfileId];
  const rawPageKeys = Object.keys(currentProfile?.pages ?? {});
  const profilePageKeys = useMemo(() => {
    const order = currentProfile?.page_order ?? [];
    const out: string[] = [];
    for (const k of order) {
      if (rawPageKeys.includes(k) && !out.includes(k)) out.push(k);
    }
    for (const k of rawPageKeys) {
      if (!out.includes(k)) out.push(k);
    }
    return out;
  }, [currentProfile?.page_order, rawPageKeys]);
  const activePageId =
    draftPageId && currentProfile?.pages[draftPageId]
      ? draftPageId
      : health?.active_page && currentProfile?.pages[health.active_page]
        ? health.active_page
        : profilePageKeys[0] ?? "monitor";
  const currentPageTiles = currentProfile?.pages[activePageId] ?? {};
  const selectedTile = currentPageTiles[selectedKey];
  selectedTileRef.current = selectedTile;

  const updateSelectedTile = (patch: Partial<TileConfig>, groupKey?: string) => {
    if (!cfg || !currentProfile) return;
    const base: TileConfig = selectedTile ?? {
      type: "button",
      title: "Novo",
      subtitle: "",
      unit: "",
      decimals: 0,
      is_temp: false,
    };
    const nextCfg: AppConfig = {
      ...cfg,
      profiles: {
        ...cfg.profiles,
        [activeProfileId]: {
          ...currentProfile,
          pages: {
            ...currentProfile.pages,
            [activePageId]: {
              ...currentPageTiles,
              [selectedKey]: { ...base, ...patch },
            },
          },
        },
      },
    };
    applyDraft(nextCfg, undefined, groupKey);
  };
  updateSelectedTileRef.current = updateSelectedTile;

  const swapTileKeys = useCallback(
    (srcKey: string, targetKey: string) => {
      if (!cfg || !currentProfile || srcKey === targetKey) return;
      const pageMap = { ...currentPageTiles };
      const src = pageMap[srcKey];
      const dst = pageMap[targetKey];
      if (src) pageMap[targetKey] = src;
      else delete pageMap[targetKey];
      if (dst) pageMap[srcKey] = dst;
      else delete pageMap[srcKey];
      setSelectedKey(targetKey);
      applyDraft(
        {
          ...cfg,
          profiles: {
            ...cfg.profiles,
            [activeProfileId]: {
              ...currentProfile,
              pages: { ...currentProfile.pages, [activePageId]: pageMap },
            },
          },
        },
        `Botão movido (${srcKey} ↔ ${targetKey})`,
      );
    },
    [activePageId, activeProfileId, applyDraft, cfg, currentPageTiles, currentProfile],
  );

  const reorderPages = useCallback(
    (srcPage: string, targetPage: string) => {
      if (!cfg || !currentProfile || srcPage === targetPage) return;
      const nextOrder = profilePageKeys.filter((k) => k !== srcPage);
      const targetIdx = nextOrder.indexOf(targetPage);
      nextOrder.splice(targetIdx >= 0 ? targetIdx : nextOrder.length, 0, srcPage);
      applyDraft(
        {
          ...cfg,
          profiles: {
            ...cfg.profiles,
            [activeProfileId]: { ...currentProfile, page_order: nextOrder },
          },
        },
        `Ordem das páginas atualizada`,
      );
    },
    [activeProfileId, applyDraft, cfg, currentProfile, profilePageKeys],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const td = tileDragRef.current;
      if (td) {
        if (!td.active && Math.hypot(e.clientX - td.startX, e.clientY - td.startY) > 6) {
          td.active = true;
          setDraggingTileKey(td.key);
        }
        if (td.active) {
          const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-tile-key]") as HTMLElement | null;
          setDropTargetTileKey(el?.dataset.tileKey ?? null);
        }
      }
      const pd = pageDragRef.current;
      if (pd) {
        if (!pd.active && Math.hypot(e.clientX - pd.startX, e.clientY - pd.startY) > 6) {
          pd.active = true;
          setDraggingPageId(pd.id);
        }
        if (pd.active) {
          const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-page-id]") as HTMLElement | null;
          setDropTargetPageId(el?.dataset.pageId ?? null);
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      const td = tileDragRef.current;
      if (td) {
        tileDragRef.current = null;
        if (td.active) {
          suppressClickRef.current = true;
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 80);
          const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-tile-key]") as HTMLElement | null;
          const targetKey = el?.dataset.tileKey;
          if (targetKey && targetKey !== td.key) {
            swapTileKeys(td.key, targetKey);
          }
        }
        setDraggingTileKey(null);
        setDropTargetTileKey(null);
      }
      const pd = pageDragRef.current;
      if (pd) {
        pageDragRef.current = null;
        if (pd.active) {
          suppressClickRef.current = true;
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 80);
          const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-page-id]") as HTMLElement | null;
          const targetPage = el?.dataset.pageId;
          if (targetPage && targetPage !== pd.id) {
            reorderPages(pd.id, targetPage);
          }
        }
        setDraggingPageId(null);
        setDropTargetPageId(null);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [reorderPages, swapTileKeys]);

  const handleDropOnKey = (targetKey: string) => {
    if (!cfg || !currentProfile) return;
    const pageMap = { ...currentPageTiles };
    if (dragKey && dragKey !== targetKey) {
      const src = pageMap[dragKey];
      const dst = pageMap[targetKey];
      if (src) pageMap[targetKey] = src;
      else delete pageMap[targetKey];
      if (dst) pageMap[dragKey] = dst;
      else delete pageMap[dragKey];
    } else if (dragLibIdx !== null) {
      const tpl = LIBRARY_TEMPLATES[dragLibIdx];
      if (tpl) pageMap[targetKey] = JSON.parse(JSON.stringify(tpl.tile));
    }
    setDragKey(null);
    setDragLibIdx(null);
    setSelectedKey(targetKey);
    applyDraft(
      {
        ...cfg,
        profiles: {
          ...cfg.profiles,
          [activeProfileId]: {
            ...currentProfile,
            pages: { ...currentProfile.pages, [activePageId]: pageMap },
          },
        },
      },
      "Posição atualizada (rascunho)",
    );
  };

  const filteredReadings = useMemo(() => {
    const q = sensorSearch.trim().toLowerCase();
    return readings.filter((r) => {
      if (sensorSourceFilter !== "all" && r.source !== sensorSourceFilter) return false;
      if (!q) return true;
      return r.id.toLowerCase().includes(q) || r.label.toLowerCase().includes(q);
    });
  }, [readings, sensorSearch, sensorSourceFilter]);

  if (!cfg) {
    return (
      <div className="app-shell" style={{ alignItems: "center", justifyContent: "center", gap: 12 }}>
        <DeckLogo size={52} />
        <h2>Conectando ao DeckStudio Engine (127.0.0.1:19876)...</h2>
        <p style={{ color: "var(--ds-text-muted)", fontSize: 13 }}>Certifique-se de que o <code>deck-engine.exe</code> está rodando na bandeja.</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Top Status Bar */}
      <div className="status-bar">
        <div className="brand">
          <DeckLogo size={26} />
          <strong>DeckStudio</strong>
          <StatusPill>v0.2.0 · HID 0300:1010 (512B)</StatusPill>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <StatusPill dot={health?.hid_connected ? "green" : "red"}>
            Engine: {health?.ram_mb.toFixed(1) ?? "?"} MB RAM
          </StatusPill>
          <StatusPill dot={health?.nic_discards === 0 ? "green" : "cyan"}>
            Descartes NIC: {health?.nic_discards ?? 0}
          </StatusPill>
          <StatusPill dot={health?.obs_connected ? "green" : "gray"}>
            OBS v5: {health?.obs_connected ? "Conectado" : "Offline"}
          </StatusPill>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {toast && <StatusPill accent="var(--ds-brand-cyan)">{toast}</StatusPill>}
          <Button
            onClick={undo}
            disabled={history.length === 0}
            title="Voltar / Desfazer última ação (Ctrl+Z)"
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14L4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
            <span>Desfazer</span>
          </Button>
          <Button
            onClick={redo}
            disabled={future.length === 0}
            title="Ir para frente / Refazer ação (Ctrl+Y)"
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 14l5-5-5-5" />
              <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
            </svg>
            <span>Refazer</span>
          </Button>
          <Button
            variant={isDirty ? "success" : "default"}
            onClick={saveAll}
            disabled={!isDirty || saving}
            title="Salvar alterações no Engine (Ctrl+S)"
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            <span>{saving ? "Salvando..." : isDirty ? "Salvar*" : "Salvo"}</span>
          </Button>
        </div>
      </div>

      <div className="main-area">
        {/* Left Nav Rail */}
        <div className="nav-rail">
          {[
            { id: "editor" as TabId, label: "Editor", icon: "grid" as UiIconName },
            { id: "themes" as TabId, label: "Temas", icon: "sliders" as UiIconName },
            { id: "profiles" as TabId, label: "Perfis", icon: "activity" as UiIconName },
            { id: "sources" as TabId, label: "Fontes", icon: "plug" as UiIconName },
            { id: "automations" as TabId, label: "Automação", icon: "zap" as UiIconName },
            { id: "weather" as TabId, label: "Clima", icon: "sun" as UiIconName },
            { id: "health" as TabId, label: "Configurações", icon: "settings" as UiIconName },
            { id: "about" as TabId, label: "Sobre", icon: "info" as UiIconName },
          ].map((item) => (
            <button
              key={item.id}
              className={`nav-btn ${tab === item.id ? "active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <UiIcon name={item.icon} size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="workspace">
          {updateInfo?.update_available && !updateDismissed && (
            <div
              style={{
                background: "var(--ds-bg-elevated)",
                borderBottom: "1px solid var(--ds-border-default)",
                padding: "8px 20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                fontSize: 12.5,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <UiIcon name="download" size={16} />
                <span>
                  <strong style={{ fontWeight: 600 }}>Nova versão v{updateInfo.latest_version} disponível</strong>{" "}
                  <span style={{ color: "var(--ds-text-muted)" }}>
                    (Instalada: v{updateInfo.current_version})
                  </span>
                </span>
                {updateStatus && updateStatus.state !== "idle" && (
                  <span style={{ color: "var(--ds-brand-cyan)", fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
                    {updateStatus.message} ({updateStatus.progress_pct}%)
                  </span>
                )}
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  className="btn"
                  style={{ fontSize: 11, padding: "4px 12px" }}
                  onClick={() => setTab("about")}
                >
                  Ver Novidades
                </button>
                <button
                  className="btn primary"
                  style={{ fontSize: 11, padding: "4px 12px" }}
                  disabled={updateStatus?.state === "downloading" || updateStatus?.state === "verifying" || updateStatus?.state === "installing"}
                  onClick={async () => {
                    try {
                      await api.installUpdate(updateInfo.download_url, updateInfo.sha256);
                      const poll = window.setInterval(async () => {
                        try {
                          const st = await api.getUpdateStatus();
                          setUpdateStatus(st);
                          if (st.state === "error" || st.state === "installing") {
                            window.clearInterval(poll);
                          }
                        } catch {
                          window.clearInterval(poll);
                        }
                      }, 500);
                    } catch (e) {
                      notify(`Erro ao iniciar atualização: ${String(e)}`);
                    }
                  }}
                >
                  {updateStatus?.state === "downloading" || updateStatus?.state === "verifying"
                    ? `Atualizando (${updateStatus.progress_pct}%)...`
                    : "Atualizar Agora"}
                </button>
                <button
                  className="btn"
                  style={{ fontSize: 11, padding: "4px 8px" }}
                  onClick={() => setUpdateDismissed(true)}
                  title="Ocultar aviso nesta sessão"
                  aria-label="Ocultar aviso"
                >
                  <UiIcon name="close" size={14} />
                </button>
              </div>
            </div>
          )}
          {/* ==================== TAB 1: EDITOR ==================== */}
          {tab === "editor" && (
            <>
              <div className="topbar">
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <select
                    value={activeProfileId}
                    onChange={(e) => {
                      setDraftPageId(null);
                      api.setProfile(e.target.value).then(refreshRuntime);
                    }}
                  >
                    {Object.entries(cfg.profiles).map(([pid, p]) => (
                      <option key={pid} value={pid}>Perfil: {p.name}</option>
                    ))}
                  </select>
                  <select
                    value={cfg.active_theme}
                    onChange={(e) => {
                      const nextTheme = e.target.value;
                      setCfg({ ...cfg, active_theme: nextTheme });
                      setSavedCfg((prev) => (prev ? { ...prev, active_theme: nextTheme } : prev));
                      api.setTheme(nextTheme).then(refreshRuntime);
                    }}
                  >
                    {Object.keys(cfg.themes).map((t) => {
                      const labels: Record<string, string> = {
                        llm_dash: "LLM Dashboard",
                        classic_spark: "Spark Clássico",
                        cyberpunk: "Cyberpunk",
                        matrix: "Matrix",
                        obsidian_pro: "Obsidian Pro",
                      };
                      return (
                        <option key={t} value={t}>Tema: {labels[t] ?? t}</option>
                      );
                    })}
                  </select>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "#94A3B8" }}>Brilho {health?.brightness ?? cfg.device.brightness}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={health?.brightness ?? cfg.device.brightness}
                    onChange={(e) => api.setBrightness(Number(e.target.value))}
                  />
                  <button
                    className="btn"
                    onClick={() => {
                      const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" });
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(blob);
                      a.download = "deckstudio-config.json";
                      a.click();
                    }}
                  >
                    Exportar JSON
                  </button>
                </div>
              </div>

              <div className="editor-layout">
                <div className="editor-center">
                  <div className="deck-shell">
                    <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div className="page-bar">
                        {profilePageKeys.map((pg) => (
                          <div
                            key={pg}
                            data-page-id={pg}
                            className="page-pill-wrap"
                            style={{
                              opacity: draggingPageId === pg ? 0.5 : 1,
                              outline:
                                dropTargetPageId === pg && draggingPageId !== pg
                                  ? "2px dashed var(--ds-brand-cyan)"
                                  : undefined,
                              borderRadius: 8,
                              userSelect: "none",
                            }}
                            onPointerDown={(e) => {
                              if (e.button !== 0 || (e.target as HTMLElement).closest(".page-del-btn")) return;
                              pageDragRef.current = { id: pg, startX: e.clientX, startY: e.clientY, active: false };
                            }}
                            title="Arraste para reordenar as páginas · Clique para editar"
                          >
                            <button
                              className={`page-pill ${activePageId === pg ? "active" : ""}`}
                              style={{ cursor: draggingPageId === pg ? "grabbing" : "grab" }}
                              onClick={() => {
                                if (suppressClickRef.current) return;
                                setDraftPageId(pg);
                                if (savedCfg?.profiles[activeProfileId]?.pages[pg]) {
                                  api.setPage(pg).then(refreshRuntime);
                                }
                              }}
                            >
                              {pg.toUpperCase()}
                            </button>
                            {profilePageKeys.length > 1 && (
                              <button
                                className="page-del-btn"
                                title={`Remover página ${pg}`}
                                onClick={() => {
                                  if (!currentProfile) return;
                                  const nextPages = { ...currentProfile.pages };
                                  delete nextPages[pg];
                                  const nextOrder = profilePageKeys.filter((k) => k !== pg);
                                  const fallback = nextOrder[0] ?? Object.keys(nextPages)[0] ?? null;
                                  setDraftPageId(fallback);
                                  applyDraft(
                                    {
                                      ...cfg,
                                      profiles: {
                                        ...cfg.profiles,
                                        [activeProfileId]: {
                                          ...currentProfile,
                                          page_order: nextOrder,
                                          pages: nextPages,
                                        },
                                      },
                                    },
                                    `Página "${pg}" removida (rascunho)`,
                                  );
                                }}
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          className="page-pill"
                          onClick={() => {
                            setSelectedTemplateId("obs");
                            setNewPageSlug(currentProfile?.pages["obs"] ? "obs-2" : "obs");
                            setShowPageModal(true);
                          }}
                        >
                          + Página / Modelo
                        </button>
                      </div>
                      <span style={{ fontSize: 11, color: "#94A3B8" }}>
                        {isDirty ? "Alterações não salvas · Ctrl+Z desfaz · Ctrl+S salva" : "Arraste para trocar de posição · Clique para editar"}
                      </span>
                    </div>

                    <div className="deck-grid-wrap">
                      <div className="deck-keys">
                        {GRID_KEYS.map((k) => {
                          const draftTile = currentPageTiles[k];
                          const savedTile = savedCfg?.profiles[activeProfileId]?.pages[activePageId]?.[k];
                          const tileChanged =
                            preview?.page !== activePageId ||
                            JSON.stringify(draftTile ?? null) !== JSON.stringify(savedTile ?? null);
                          const b64 = !tileChanged ? preview?.tiles_b64[k] : undefined;
                          return (
                            <div
                              key={k}
                              data-tile-key={k}
                              className={`tile-slot ${selectedKey === k ? "selected" : ""}`}
                              style={{
                                opacity: draggingTileKey === k ? 0.45 : 1,
                                outline:
                                  dropTargetTileKey === k && draggingTileKey !== k
                                    ? "2px dashed var(--ds-brand-cyan)"
                                    : undefined,
                                cursor: draggingTileKey === k ? "grabbing" : "grab",
                                userSelect: "none",
                              }}
                              onPointerDown={(e) => {
                                if (e.button !== 0) return;
                                tileDragRef.current = { key: k, startX: e.clientX, startY: e.clientY, active: false };
                              }}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => handleDropOnKey(k)}
                              onClick={() => {
                                if (suppressClickRef.current) return;
                                setSelectedKey(k);
                              }}
                            >
                              {b64 ? (
                                <img
                                  src={`data:image/png;base64,${b64}`}
                                  alt={k}
                                  draggable={false}
                                  style={{ pointerEvents: "none" }}
                                />
                              ) : draftTile ? (
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, padding: 4, textAlign: "center", pointerEvents: "none" }}>
                                  {draftTile.custom_image_b64 && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(draftTile.custom_image_b64) ? (
                                    <img src={draftTile.custom_image_b64} alt={draftTile.title} draggable={false} style={{ width: 32, height: 32, objectFit: "contain", borderRadius: 4 }} />
                                  ) : (
                                    <AppLogoIcon
                                      name={
                                        draftTile.widget === "nav_prev" || draftTile.widget === "nav_next"
                                          ? draftTile.widget
                                          : (draftTile.icon ?? (draftTile.type === "sensor" ? "nvidia" : "logo"))
                                      }
                                      size={draftTile.widget === "nav_prev" || draftTile.widget === "nav_next" ? 34 : 26}
                                    />
                                  )}
                                  {draftTile.widget !== "nav_prev" && draftTile.widget !== "nav_next" && (
                                    <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--ds-text-primary)", lineHeight: 1.1 }}>
                                      {draftTile.title || draftTile.widget || draftTile.id || k}
                                    </span>
                                  )}
                                  {draftTile.subtitle && draftTile.widget !== "nav_prev" && draftTile.widget !== "nav_next" && (
                                    <span style={{ fontSize: 9, color: "var(--ds-brand-cyan)", lineHeight: 1 }}>
                                      {draftTile.subtitle}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span style={{ fontSize: 11, color: "#475569", pointerEvents: "none" }}>{k}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="deck-strip">
                        {STRIP_KEYS.map((k) => {
                          const draftTile = currentPageTiles[k];
                          const savedTile = savedCfg?.profiles[activeProfileId]?.pages[activePageId]?.[k];
                          const tileChanged =
                            preview?.page !== activePageId ||
                            JSON.stringify(draftTile ?? null) !== JSON.stringify(savedTile ?? null);
                          const b64 = !tileChanged ? preview?.tiles_b64[k] : undefined;
                          return (
                            <div
                              key={k}
                              className={`tile-slot strip-slot ${selectedKey === k ? "selected" : ""}`}
                              onClick={() => setSelectedKey(k)}
                            >
                              {b64 ? (
                                <img src={`data:image/png;base64,${b64}`} alt={k} />
                              ) : draftTile ? (
                                <span style={{ fontSize: 10, fontWeight: 700, color: "var(--ds-brand-cyan)", textAlign: "center", padding: 4 }}>
                                  {draftTile.widget ?? draftTile.title ?? k}
                                </span>
                              ) : (
                                <span style={{ fontSize: 11, color: "#475569" }}>{k}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Property Inspector */}
                  <div className="inspector">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>
                        <span className="pill" style={{ marginRight: 8, color: "#22D3EE" }}>Posição {selectedKey}</span>
                        {selectedTile ? `${selectedTile.type.toUpperCase()} — ${selectedTile.title || selectedTile.widget || "Slot"}` : "Tecla Vazia"}
                      </strong>
                      <div style={{ display: "flex", gap: 8 }}>
                        {selectedTile?.action && (
                          <button className="btn" onClick={() => api.testAction(selectedTile.action!)}>
                            Testar Ação
                          </button>
                        )}
                        {selectedTile && (
                          <button
                            className="btn"
                            onClick={() => {
                              setCopiedTile(JSON.parse(JSON.stringify(selectedTile)));
                              notify("Tecla copiada");
                            }}
                          >
                            Copiar
                          </button>
                        )}
                        {copiedTile && currentProfile && (
                          <button
                            className="btn"
                            onClick={() => {
                              const p = { ...currentPageTiles, [selectedKey]: JSON.parse(JSON.stringify(copiedTile)) };
                              applyDraft({
                                ...cfg,
                                profiles: {
                                  ...cfg.profiles,
                                  [activeProfileId]: {
                                    ...currentProfile,
                                    pages: { ...currentProfile.pages, [activePageId]: p },
                                  },
                                },
                              }, "Tecla colada (rascunho)");
                            }}
                          >
                            Colar
                          </button>
                        )}
                        <button
                          className="btn danger"
                          onClick={() => {
                            if (!currentProfile) return;
                            const p = { ...currentPageTiles };
                            delete p[selectedKey];
                            applyDraft({
                              ...cfg,
                              profiles: {
                                ...cfg.profiles,
                                [activeProfileId]: {
                                  ...currentProfile,
                                  pages: { ...currentProfile.pages, [activePageId]: p },
                                },
                              },
                            }, "Tecla limpa (rascunho)");
                          }}
                        >
                          Limpar Tecla
                        </button>
                      </div>
                    </div>

                    <div className="insp-grid">
                      <div className="field">
                        <label>Tipo</label>
                        <select
                          value={selectedTile?.type ?? "button"}
                          onChange={(e) => updateSelectedTile({ type: e.target.value })}
                        >
                          <option value="sensor">Sensor</option>
                          <option value="button">Botão / Ação</option>
                          <option value="folder">Pasta</option>
                        </select>
                      </div>

                      <div className="field">
                        <label>Título na Tecla</label>
                        <input
                          className="input"
                          value={selectedTile?.title ?? ""}
                          onChange={(e) => updateSelectedTile({ title: e.target.value }, `title-${selectedKey}`)}
                        />
                      </div>

                      <div className="field">
                        <label>Subtítulo / Widget</label>
                        <input
                          className="input"
                          value={selectedTile?.widget ?? selectedTile?.subtitle ?? ""}
                          placeholder="ex.: clock, obs_status, weather"
                          onChange={(e) => updateSelectedTile({ subtitle: e.target.value }, `sub-${selectedKey}`)}
                        />
                      </div>

                      {selectedTile?.type === "sensor" ? (
                        <>
                          <div className="field">
                            <label>Sensor (Alias ou ID)</label>
                            <select
                              value={selectedTile.id ?? "GPU_TEMP"}
                              onChange={(e) => updateSelectedTile({ id: e.target.value })}
                            >
                              <optgroup label="Aliases Universais (Fallback Automático)">
                                {["GPU_UTIL", "GPU_TEMP", "GPU_WATT", "GPU_FAN", "VRAM_PCT", "CPU_UTIL", "CPU_TEMP", "CPU_WATT", "CPU_CLOCK", "RAM_UTIL", "NET_DL", "NET_UL", "FPS"].map((id) => (
                                  <option key={id} value={id}>{id}</option>
                                ))}
                              </optgroup>
                              <optgroup label="Sensores Detectados ao Vivo">
                                {readings.map((r) => (
                                  <option key={`${r.source}_${r.id}`} value={r.id}>
                                    {r.id} ({r.label}) [{r.source}]
                                  </option>
                                ))}
                              </optgroup>
                            </select>
                          </div>

                          <div className="field">
                            <label>Estilo &amp; Cor Temperatura</label>
                            <div style={{ display: "flex", gap: 8 }}>
                              <select
                                style={{ flex: 1 }}
                                value={selectedTile.style ?? "card"}
                                onChange={(e) => updateSelectedTile({ style: e.target.value })}
                              >
                                <option value="card">Card Métrico</option>
                                <option value="ring">Anel de Progresso</option>
                              </select>
                              <button
                                className={`btn ${selectedTile.is_temp ? "success" : ""}`}
                                onClick={() => updateSelectedTile({ is_temp: !selectedTile.is_temp })}
                              >
                                {selectedTile.is_temp ? "Temp: ON" : "Temp: OFF"}
                              </button>
                            </div>
                          </div>

                          <div className="field">
                            <label>Unidade / Máximo</label>
                            <div style={{ display: "flex", gap: 6 }}>
                              <input
                                className="input"
                                style={{ width: 70 }}
                                value={selectedTile.unit ?? ""}
                                onChange={(e) => updateSelectedTile({ unit: e.target.value }, `unit-${selectedKey}`)}
                              />
                              <input
                                className="input"
                                type="number"
                                style={{ flex: 1 }}
                                value={selectedTile.max ?? 100}
                                onChange={(e) => updateSelectedTile({ max: Number(e.target.value) }, `max-${selectedKey}`)}
                              />
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="field" style={{ gridColumn: showIconPicker ? "1 / -1" : undefined }}>
                            <label>Logo / Ícone ou Imagem PNG</label>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <button
                                type="button"
                                className="btn"
                                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
                                onClick={() => setShowIconPicker((v) => !v)}
                              >
                                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                  {selectedTile?.icon ? <AppLogoIcon name={selectedTile.icon} size={18} /> : null}
                                  <span>{selectedTile?.icon ? ICON_CATALOG.find((c) => c.id === selectedTile.icon)?.label ?? selectedTile.icon : "Sem ícone"}</span>
                                </span>
                                <span style={{ fontSize: 10, color: "var(--ds-text-muted)" }}>{showIconPicker ? "▲" : "▼"}</span>
                              </button>
                              <label className="btn" style={{ cursor: "pointer" }}>
                                PNG
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  style={{ display: "none" }}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    if (file.size > 512 * 1024) {
                                      notify("Imagem excede 512 KiB");
                                      return;
                                    }
                                    const rd = new FileReader();
                                    rd.onload = () => updateSelectedTile({ custom_image_b64: String(rd.result) });
                                    rd.readAsDataURL(file);
                                  }}
                                />
                              </label>
                            </div>
                            {showIconPicker && (
                              <div className="icon-picker-grid" style={{ marginTop: 6 }}>
                                <button
                                  type="button"
                                  className={`icon-picker-btn ${!selectedTile?.icon ? "active" : ""}`}
                                  onClick={() => {
                                    updateSelectedTile({ icon: null, custom_image_b64: null });
                                    setShowIconPicker(false);
                                  }}
                                >
                                  <span style={{ fontSize: 16 }}>∅</span>
                                  <span>Nenhum</span>
                                </button>
                                {ICON_CATALOG.map((ic) => (
                                  <button
                                    type="button"
                                    key={ic.id}
                                    className={`icon-picker-btn ${selectedTile?.icon === ic.id ? "active" : ""}`}
                                    onClick={() => {
                                      const patch: Partial<TileConfig> = {
                                        icon: ic.id,
                                        custom_image_b64: null,
                                      };
                                      if (ic.id === "nav_prev" || ic.id === "nav_next") {
                                        patch.widget = ic.id;
                                      } else if (selectedTile?.widget === "nav_prev" || selectedTile?.widget === "nav_next") {
                                        patch.widget = null;
                                      }
                                      updateSelectedTile(patch);
                                      setShowIconPicker(false);
                                    }}
                                  >
                                    <AppLogoIcon name={ic.id} size={22} />
                                    <span>{ic.label}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="field" style={{ gridColumn: "1 / -1" }}>
                            <label>Key Creator — Cores Customizadas da Tecla</label>
                            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                              {(
                                [
                                  ["bg_color", "Fundo", "#04070E"],
                                  ["border_color", "Borda", "#22D3EE"],
                                  ["text_color", "Texto", "#FFFFFF"],
                                  ["icon_color", "Ícone", "#FFFFFF"],
                                ] as const
                              ).map(([field, lbl, def]) => (
                                <label
                                  key={field}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 5,
                                    fontSize: 11,
                                    color: "var(--ds-text-muted)",
                                    background: "var(--ds-bg-input)",
                                    border: "1px solid var(--ds-border-default)",
                                    borderRadius: "var(--ds-radius-xs)",
                                    padding: "4px 8px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <span>{lbl}</span>
                                  <input
                                    type="color"
                                    value={(selectedTile?.[field] as string | undefined) || def}
                                    onChange={(e) => updateSelectedTile({ [field]: e.target.value })}
                                    style={{ width: 20, height: 20, border: "none", background: "transparent", padding: 0, cursor: "pointer" }}
                                  />
                                </label>
                              ))}
                              {(selectedTile?.bg_color || selectedTile?.border_color || selectedTile?.text_color || selectedTile?.icon_color) && (
                                <button
                                  type="button"
                                  className="btn"
                                  onClick={() =>
                                    updateSelectedTile({
                                      bg_color: null,
                                      border_color: null,
                                      text_color: null,
                                      icon_color: null,
                                    })
                                  }
                                >
                                  Usar Tema
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="field">
                            <label>Ação ao Pressionar</label>
                            <select
                              value={selectedTile?.action?.kind ?? "obs"}
                              onChange={(e) => {
                                const k = e.target.value;
                                const defaults: Record<string, ActionConfig> = {
                                  obs: { kind: "obs", op: "scene", name: obsCat.scenes[0] ?? "" },
                                  page: { kind: "page", target: "next" },
                                  hotkey: { kind: "hotkey", keys: ["CTRL", "SHIFT", "M"] },
                                  run: { kind: "run", program: "C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe", args: [] },
                                  soundboard: { kind: "soundboard", path: "" },
                                  webhook: { kind: "webhook", url: "http://127.0.0.1:8080/hook", method: "POST", allow_lan: false },
                                  smart_home: {
                                    kind: "smart_home",
                                    op: "toggle",
                                    entity_id: "",
                                    entity_name: "",
                                    targets: [],
                                  },
                                  theme: { kind: "theme", target: "next" },
                                  audio_device: {
                                    kind: "audio_device",
                                    op: "vol_up",
                                    flow: "render",
                                    device_id: "",
                                    device_name: "",
                                    step: 0.05,
                                  },
                                  audio_app: { kind: "audio_app", op: "mute", process: "spotify.exe", step: 0.08 },
                                  timer: { kind: "timer", op: "toggle", seconds: 1500 },
                                };
                                updateSelectedTile({
                                  action: defaults[k] ?? defaults.obs,
                                  widget: k === "timer" ? "timer" : selectedTile?.widget === "timer" ? null : selectedTile?.widget,
                                });
                              }}
                            >
                              <option value="obs">OBS Studio</option>
                              <option value="smart_home">Casa Inteligente (Luzes / Cenas)</option>
                              <option value="audio_device">Áudio: Dispositivo (Fone / Microfone)</option>
                              <option value="audio_app">Mixer de Áudio por App (WASAPI)</option>
                              <option value="page">Trocar Página</option>
                              <option value="hotkey">Atalho (Hotkey)</option>
                              <option value="run">Abrir App / Comando</option>
                              <option value="timer">Cronômetro / Pomodoro</option>
                              <option value="soundboard">Soundboard (WAV)</option>
                              <option value="webhook">Webhook HTTP</option>
                              <option value="theme">Trocar Tema</option>
                            </select>
                          </div>

                          {selectedTile?.action?.kind === "smart_home" && (() => {
                            const act = selectedTile.action;
                            const favs = new Set(cfg?.smart_home?.favorite_entities ?? []);
                            const filteredEntities = smartHomeStatus.entities.filter((ent) => {
                              if (favs.has(ent.entity_id)) return true;
                              if (
                                ent.entity_id.endsWith("_nuvem") ||
                                ent.entity_id.endsWith("_do_not_disturb") ||
                                ent.entity_id.endsWith("_overcharge_protection") ||
                                ent.entity_id.endsWith("_bloqueio_para_criancas")
                              ) {
                                return false;
                              }
                              return true;
                            });
                            const sortedEntities = [...filteredEntities].sort((a, b) => {
                              const af = favs.has(a.entity_id) ? 0 : 1;
                              const bf = favs.has(b.entity_id) ? 0 : 1;
                              return af - bf || a.name.localeCompare(b.name);
                            });

                            return (
                              <div className="field" style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 8 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <label>Casa Inteligente (Home Assistant / Tuya Local)</label>
                                  <button
                                    type="button"
                                    className="btn"
                                    style={{ fontSize: 11, padding: "2px 8px" }}
                                    onClick={async () => {
                                      try {
                                        const res = await api.refreshSmartHome();
                                        setSmartHomeStatus(res);
                                        notify(
                                          res.connected
                                            ? `${res.entity_count} dispositivos carregados`
                                            : res.error ?? "Home Assistant desconectado (configure na aba Automações)",
                                        );
                                      } catch (e) {
                                        notify(`Erro ao atualizar Casa Inteligente: ${String(e)}`);
                                      }
                                    }}
                                  >
                                    <UiIcon name="refresh" size={13} /> Atualizar ({smartHomeStatus.entity_count})
                                  </button>
                                </div>

                                {!smartHomeStatus.connected && (
                                  <div style={{ fontSize: 11.5, color: "var(--ds-semantic-warning)" }}>
                                    Configure a URL e o Token do Jetson Nano / Home Assistant na aba <strong>Automações</strong>.
                                  </div>
                                )}

                                <div className="grid-2">
                                  <div className="field">
                                    <label>Modo do Botão</label>
                                    <select
                                      value={act.op === "scene" ? "scene" : "device"}
                                      onChange={(e) => {
                                        const isScene = e.target.value === "scene";
                                        updateSelectedTile({
                                          icon: "lightbulb",
                                          action: {
                                            ...act,
                                            op: isScene ? "scene" : "toggle",
                                          },
                                        });
                                      }}
                                    >
                                      <option value="device">Dispositivo Individual (Luz / Tomada)</option>
                                      <option value="scene">Cena / Modo (Várias Luzes de 1 vez)</option>
                                    </select>
                                  </div>

                                  {act.op !== "scene" && (
                                    <div className="field">
                                      <label>Ação</label>
                                      <select
                                        value={act.op}
                                        onChange={(e) =>
                                          updateSelectedTile({
                                            action: { ...act, op: e.target.value },
                                          })
                                        }
                                      >
                                        <option value="toggle">Alternar (Liga / Desliga)</option>
                                        <option value="turn_on">Ligar</option>
                                        <option value="turn_off">Desligar</option>
                                      </select>
                                    </div>
                                  )}
                                </div>

                                {act.op === "scene" && (cfg?.smart_home?.routines?.length ?? 0) > 0 && (
                                  <div className="field">
                                    <label>Carregar Esquema / Rotina salva (Automações)</label>
                                    <select
                                      value=""
                                      onChange={(e) => {
                                        const rid = e.target.value;
                                        const routine = (cfg?.smart_home?.routines ?? []).find((r) => r.id === rid);
                                        if (!routine) return;
                                        const nextAct: ActionConfig = {
                                          kind: "smart_home",
                                          op: "scene",
                                          entity_id: "",
                                          entity_name: routine.name,
                                          brightness_pct: null,
                                          targets: routine.targets.map((t) => ({ ...t })),
                                        };
                                        updateSelectedTile({
                                          title: routine.name,
                                          icon: routine.icon || "lightbulb",
                                          icon_color: routine.color ?? selectedTile?.icon_color ?? null,
                                          action: nextAct,
                                          long_press_action: routine.hold_to_off
                                            ? buildSmartHomeHoldOffAction(nextAct)
                                            : null,
                                          long_press_ms: routine.hold_to_off ? 2000 : null,
                                        });
                                        notify(`Rotina '${routine.name}' carregada na tecla!`);
                                      }}
                                    >
                                      <option value="">Selecionar rotina para aplicar...</option>
                                      {(cfg?.smart_home?.routines ?? []).map((r) => (
                                        <option key={r.id} value={r.id}>
                                          {r.name} ({r.targets.length} dispositivos{r.hold_to_off ? " · Segurar 2s desliga" : ""})
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                )}

                                {act.op !== "scene" ? (
                                  <div style={{ display: "flex", gap: 8 }}>
                                    <div className="field" style={{ flex: 1 }}>
                                      <label>Dispositivo ({favs.size > 0 ? "Favoritos no topo" : "Todos"})</label>
                                      <select
                                        value={act.entity_id}
                                        onChange={(e) => {
                                          const eid = e.target.value;
                                          const found = smartHomeStatus.entities.find((x) => x.entity_id === eid);
                                          const autoIcon = suggestSmartHomeIcon(eid, found?.name ?? eid);
                                          updateSelectedTile({
                                            icon:
                                              !selectedTile.icon || selectedTile.icon === "lightbulb"
                                                ? autoIcon
                                                : selectedTile.icon,
                                            action: {
                                              ...act,
                                              entity_id: eid,
                                              entity_name: found?.name ?? eid,
                                            },
                                          });
                                        }}
                                      >
                                        <option value="">Selecionar dispositivo...</option>
                                        {act.entity_id && !sortedEntities.some((x) => x.entity_id === act.entity_id) && (
                                          <option value={act.entity_id}>{act.entity_name || act.entity_id}</option>
                                        )}
                                        {sortedEntities.map((ent) => (
                                          <option key={ent.entity_id} value={ent.entity_id}>
                                            {favs.has(ent.entity_id) ? "★ " : ""}
                                            {ent.name} ({ent.state === "on" ? "LIGADA" : ent.state === "off" ? "OFF" : ent.state})
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    {act.op === "turn_on" && (
                                      <div className="field" style={{ width: 110 }}>
                                        <label>Brilho % (opc.)</label>
                                        <input
                                          className="input"
                                          type="number"
                                          min={1}
                                          max={100}
                                          placeholder="Atual"
                                          value={act.brightness_pct ?? ""}
                                          onChange={(e) => {
                                            const raw = e.target.value.trim();
                                            updateSelectedTile({
                                              action: {
                                                ...act,
                                                brightness_pct: raw ? Math.max(1, Math.min(100, Number(raw) || 100)) : null,
                                              },
                                            });
                                          }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                      <label style={{ fontSize: 11.5, color: "var(--ds-text-muted)" }}>
                                        Dispositivos da Cena ({act.targets.length})
                                      </label>
                                      <button
                                        type="button"
                                        className="btn"
                                        style={{ fontSize: 11, padding: "2px 8px" }}
                                        onClick={() => {
                                          const first = sortedEntities[0];
                                          updateSelectedTile({
                                            action: {
                                              ...act,
                                              targets: [
                                                ...act.targets,
                                                {
                                                  entity_id: first?.entity_id ?? "",
                                                  name: first?.name ?? "",
                                                  state: "on",
                                                  brightness_pct: null,
                                                },
                                              ],
                                            },
                                          });
                                        }}
                                      >
                                        + Adicionar Dispositivo
                                      </button>
                                    </div>
                                    {act.targets.length === 0 && (
                                      <div style={{ fontSize: 11.5, color: "var(--ds-text-muted)" }}>
                                        Clique em &quot;+ Adicionar Dispositivo&quot; para montar um modo (ex: Jogar = Ligar LED + Desligar Teto PC).
                                      </div>
                                    )}
                                    {act.targets.map((tgt, idx) => (
                                      <div key={idx} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                        <select
                                          style={{ flex: 1 }}
                                          value={tgt.entity_id}
                                          onChange={(e) => {
                                            const eid = e.target.value;
                                            const found = smartHomeStatus.entities.find((x) => x.entity_id === eid);
                                            const nextTargets = act.targets.map((item, i) =>
                                              i === idx ? { ...item, entity_id: eid, name: found?.name ?? eid } : item,
                                            );
                                            updateSelectedTile({ action: { ...act, targets: nextTargets } });
                                          }}
                                        >
                                          <option value="">Selecionar...</option>
                                          {tgt.entity_id && !sortedEntities.some((x) => x.entity_id === tgt.entity_id) && (
                                            <option value={tgt.entity_id}>{tgt.name || tgt.entity_id}</option>
                                          )}
                                          {sortedEntities.map((ent) => (
                                            <option key={ent.entity_id} value={ent.entity_id}>
                                              {favs.has(ent.entity_id) ? "★ " : ""}
                                              {ent.name}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          style={{ width: 115 }}
                                          value={tgt.state}
                                          onChange={(e) => {
                                            const nextTargets = act.targets.map((item, i) =>
                                              i === idx ? { ...item, state: e.target.value } : item,
                                            );
                                            updateSelectedTile({ action: { ...act, targets: nextTargets } });
                                          }}
                                        >
                                          <option value="on">Ligar</option>
                                          <option value="off">Desligar</option>
                                          <option value="toggle">Alternar</option>
                                        </select>
                                        <button
                                          type="button"
                                          className="btn danger"
                                          style={{ padding: "4px 8px", fontSize: 11 }}
                                          onClick={() => {
                                            const nextTargets = act.targets.filter((_, i) => i !== idx);
                                            updateSelectedTile({ action: { ...act, targets: nextTargets } });
                                          }}
                                        >
                                          ×
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {act.op !== "turn_off" && (
                                  <label
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 8,
                                      fontSize: 12,
                                      cursor: "pointer",
                                      padding: "6px 8px",
                                      borderRadius: 6,
                                      background: "var(--ds-bg-input)",
                                      border: "1px solid var(--ds-border-subtle)",
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={
                                        selectedTile.long_press_action?.kind === "smart_home" &&
                                        (selectedTile.long_press_ms ?? 500) >= 1500
                                      }
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          updateSelectedTile({
                                            long_press_action: buildSmartHomeHoldOffAction(act),
                                            long_press_ms: 2000,
                                          });
                                        } else {
                                          updateSelectedTile({
                                            long_press_action: null,
                                            long_press_ms: null,
                                          });
                                        }
                                      }}
                                    />
                                    <span>
                                      <strong>Segurar 2s desliga tudo</strong> (clique liga e acende as cores · segurar 2s desliga e apaga as cores)
                                    </span>
                                  </label>
                                )}
                              </div>
                            );
                          })()}

                          {selectedTile?.action?.kind === "audio_device" && (() => {
                            const act = selectedTile.action;
                            const flowDevices = audioDevices.filter((d) => d.flow === act.flow);
                            const hasSavedMissing =
                              Boolean(act.device_id) && !flowDevices.some((d) => d.id === act.device_id);
                            const stepPct = Math.round((act.step ?? 0.05) * 100);
                            const levelPct = Math.round(((act.level ?? 0.5) > 1 ? (act.level ?? 50) : (act.level ?? 0.5) * 100));
                            return (
                              <div className="field" style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 8 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <label>Controle de Áudio por Dispositivo (WASAPI)</label>
                                  <button
                                    type="button"
                                    className="btn"
                                    style={{ fontSize: 11, padding: "2px 8px" }}
                                    onClick={async () => {
                                      try {
                                        const devs = await api.getAudioDevices();
                                        setAudioDevices(devs);
                                        notify(`${devs.length} dispositivos de áudio encontrados`);
                                      } catch (e) {
                                        notify(`Erro ao listar áudio: ${String(e)}`);
                                      }
                                    }}
                                  >
                                    <UiIcon name="refresh" size={13} /> Atualizar ({audioDevices.length})
                                  </button>
                                </div>

                                <div className="grid-2">
                                  <div className="field">
                                    <label>Tipo</label>
                                    <select
                                      value={act.flow}
                                      onChange={(e) => {
                                        const nextFlow = e.target.value;
                                        updateSelectedTile({
                                          icon: nextFlow === "capture" ? "mic" : selectedTile.icon ?? "audio",
                                          action: {
                                            ...act,
                                            flow: nextFlow,
                                            device_id: "",
                                            device_name: "",
                                          },
                                        });
                                      }}
                                    >
                                      <option value="render">Saída (Fone / Caixa de Som)</option>
                                      <option value="capture">Entrada (Microfone)</option>
                                    </select>
                                  </div>

                                  <div className="field">
                                    <label>Operação</label>
                                    <select
                                      value={act.op}
                                      onChange={(e) => {
                                        const nextOp = e.target.value;
                                        const suggestedIcon =
                                          act.flow === "capture"
                                            ? "mic"
                                            : nextOp === "vol_up"
                                              ? "volume_up"
                                              : nextOp === "vol_down"
                                                ? "volume_down"
                                                : nextOp === "toggle_mute" || nextOp === "mute_on"
                                                  ? "mute_all"
                                                  : "audio";
                                        updateSelectedTile({
                                          icon: suggestedIcon,
                                          action: {
                                            ...act,
                                            op: nextOp,
                                            level: nextOp === "set_volume" ? (act.level ?? 0.5) : act.level,
                                          },
                                        });
                                      }}
                                    >
                                      <option value="vol_up">Aumentar Volume (+)</option>
                                      <option value="vol_down">Baixar Volume (-)</option>
                                      <option value="toggle_mute">Mutar / Desmutar (Alternar)</option>
                                      <option value="mute_on">Forçar Mudo</option>
                                      <option value="unmute">Desmutar</option>
                                      <option value="set_volume">Definir Volume Fixo (%)</option>
                                    </select>
                                  </div>
                                </div>

                                <div style={{ display: "flex", gap: 8 }}>
                                  <div className="field" style={{ flex: 1 }}>
                                    <label>Dispositivo</label>
                                    <select
                                      value={act.device_id}
                                      onChange={(e) => {
                                        const chosenId = e.target.value;
                                        const chosen = flowDevices.find((d) => d.id === chosenId);
                                        updateSelectedTile({
                                          action: {
                                            ...act,
                                            device_id: chosenId,
                                            device_name: chosen ? chosen.name : "",
                                          },
                                        });
                                      }}
                                    >
                                      <option value="">
                                        {act.flow === "capture"
                                          ? "Microfone Padrão do Windows (Automático)"
                                          : "Saída Padrão do Windows (Automático)"}
                                      </option>
                                      {hasSavedMissing && (
                                        <option value={act.device_id}>
                                          {act.device_name || act.device_id} (Configurado · Desconectado)
                                        </option>
                                      )}
                                      {flowDevices.map((d) => (
                                        <option key={d.id} value={d.id}>
                                          {d.name}
                                          {d.is_default ? " [Padrão]" : ""} · {d.muted ? "MUDO" : `${d.volume_pct}%`}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  {(act.op === "vol_up" || act.op === "vol_down") && (
                                    <div className="field" style={{ width: 120 }}>
                                      <label>Passo (%)</label>
                                      <select
                                        value={String(stepPct)}
                                        onChange={(e) =>
                                          updateSelectedTile({
                                            action: {
                                              ...act,
                                              step: Number(e.target.value) / 100,
                                            },
                                          })
                                        }
                                      >
                                        {[2, 5, 8, 10, 15, 20].map((p) => (
                                          <option key={p} value={String(p)}>
                                            {act.op === "vol_up" ? `+${p}%` : `-${p}%`}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  )}

                                  {act.op === "set_volume" && (
                                    <div className="field" style={{ width: 120 }}>
                                      <label>Volume (%)</label>
                                      <input
                                        className="input"
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={levelPct}
                                        onChange={(e) => {
                                          const clamped = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                                          updateSelectedTile({
                                            action: {
                                              ...act,
                                              level: clamped / 100,
                                            },
                                          });
                                        }}
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {selectedTile?.action?.kind === "audio_app" && (
                            <div className="field" style={{ gridColumn: "1 / -1" }}>
                              <label>Mixer WASAPI (App .exe ou vazio para Master)</label>
                              <div style={{ display: "flex", gap: 6 }}>
                                <select
                                  value={selectedTile.action.op}
                                  onChange={(e) =>
                                    updateSelectedTile({
                                      action: {
                                        ...(selectedTile.action as Extract<ActionConfig, { kind: "audio_app" }>),
                                        op: e.target.value,
                                      },
                                    })
                                  }
                                >
                                  <option value="mute">Mutar / Desmutar</option>
                                  <option value="vol_up">Aumentar Volume (+8%)</option>
                                  <option value="vol_down">Diminuir Volume (-8%)</option>
                                </select>
                                <input
                                  className="input"
                                  style={{ flex: 1 }}
                                  placeholder="ex: spotify.exe, discord.exe (vazio = Master)"
                                  value={selectedTile.action.process}
                                  onChange={(e) =>
                                    updateSelectedTile({
                                      action: {
                                        ...(selectedTile.action as Extract<ActionConfig, { kind: "audio_app" }>),
                                        process: e.target.value,
                                      },
                                    })
                                  }
                                />
                              </div>
                            </div>
                          )}

                          {selectedTile?.action?.kind === "timer" && (
                            <div className="field" style={{ gridColumn: "1 / -1" }}>
                              <label>Cronômetro / Pomodoro</label>
                              <div style={{ display: "flex", gap: 6 }}>
                                <select
                                  value={selectedTile.action.op}
                                  onChange={(e) =>
                                    updateSelectedTile({
                                      action: {
                                        ...(selectedTile.action as Extract<ActionConfig, { kind: "timer" }>),
                                        op: e.target.value,
                                      },
                                    })
                                  }
                                >
                                  <option value="toggle">Iniciar / Pausar</option>
                                  <option value="pomodoro">Iniciar Pomodoro (25 min)</option>
                                  <option value="reset">Resetar</option>
                                </select>
                                <input
                                  className="input"
                                  type="number"
                                  style={{ width: 90 }}
                                  value={selectedTile.action.seconds}
                                  onChange={(e) =>
                                    updateSelectedTile({
                                      action: {
                                        ...(selectedTile.action as Extract<ActionConfig, { kind: "timer" }>),
                                        seconds: Number(e.target.value),
                                      },
                                    })
                                  }
                                />
                              </div>
                            </div>
                          )}

                          <div className="field" style={{ gridColumn: "1 / -1" }}>
                            <label>
                              Segurar Tecla (Long Press ≥ {selectedTile?.long_press_ms ?? 500}ms)
                            </label>
                            <div style={{ display: "flex", gap: 8 }}>
                              <select
                                style={{ flex: 1 }}
                                value={
                                  !selectedTile?.long_press_action
                                    ? "none"
                                    : selectedTile.long_press_action.kind === "smart_home"
                                      ? "smart_home_off"
                                      : selectedTile.long_press_action.kind === "timer"
                                        ? "timer_reset"
                                        : selectedTile.long_press_action.kind === "audio_device" &&
                                            selectedTile.long_press_action.flow === "capture"
                                          ? "mic_mute"
                                          : selectedTile.long_press_action.kind === "audio_device"
                                            ? "headset_mute"
                                            : selectedTile.long_press_action.kind === "audio_app"
                                              ? "audio_mute"
                                              : selectedTile.long_press_action.kind === "theme"
                                                ? "theme_next"
                                                : selectedTile.long_press_action.kind === "page"
                                                  ? "page_next"
                                                  : selectedTile.long_press_action.kind === "obs"
                                                    ? "obs_record"
                                                    : "none"
                                }
                                onChange={(e) => {
                                  const k = e.target.value;
                                  const lpDefaults: Record<string, ActionConfig | null> = {
                                    none: null,
                                    smart_home_off:
                                      selectedTile?.action?.kind === "smart_home"
                                        ? buildSmartHomeHoldOffAction(selectedTile.action)
                                        : null,
                                    mic_mute: {
                                      kind: "audio_device",
                                      op: "toggle_mute",
                                      flow: "capture",
                                      device_id: "",
                                      device_name: "",
                                    },
                                    headset_mute: {
                                      kind: "audio_device",
                                      op: "toggle_mute",
                                      flow: "render",
                                      device_id: "",
                                      device_name: "",
                                    },
                                    timer_reset: { kind: "timer", op: "reset", seconds: 1500 },
                                    audio_mute: { kind: "audio_app", op: "mute", process: "", step: 0.08 },
                                    theme_next: { kind: "theme", target: "next" },
                                    page_next: { kind: "page", target: "next" },
                                    obs_record: { kind: "obs", op: "toggle_record" },
                                  };
                                  updateSelectedTile({
                                    long_press_action: lpDefaults[k] ?? null,
                                    long_press_ms: k === "smart_home_off" ? 2000 : k === "none" ? null : selectedTile?.long_press_ms ?? 500,
                                  });
                                }}
                              >
                                <option value="none">Desativado (apenas clique normal)</option>
                                {selectedTile?.action?.kind === "smart_home" && (
                                  <option value="smart_home_off">Casa Inteligente: Desligar dispositivos deste botão</option>
                                )}
                                <option value="mic_mute">Mutar / Desmutar Microfone Padrão</option>
                                <option value="headset_mute">Mutar / Desmutar Fone / Saída Padrão</option>
                                <option value="timer_reset">Resetar Cronômetro / Pomodoro</option>
                                <option value="audio_mute">Mutar Áudio Master (Mixer App)</option>
                                <option value="theme_next">Alternar Próximo Tema</option>
                                <option value="page_next">Ir para Próxima Página</option>
                                <option value="obs_record">OBS: Gravar / Parar</option>
                              </select>
                              {selectedTile?.long_press_action && (
                                <select
                                  style={{ width: 130 }}
                                  value={String(selectedTile.long_press_ms ?? 500)}
                                  onChange={(e) =>
                                    updateSelectedTile({ long_press_ms: Number(e.target.value) || 500 })
                                  }
                                >
                                  <option value="500">0,5 seg (500ms)</option>
                                  <option value="1000">1 segundo</option>
                                  <option value="2000">2 segundos</option>
                                  <option value="3000">3 segundos</option>
                                </select>
                              )}
                            </div>
                          </div>

                          {selectedTile?.action?.kind === "obs" && (
                            <div className="field">
                              <label>Operação OBS</label>
                              <select
                                value={selectedTile.action.op}
                                onChange={(e) => {
                                  const op = e.target.value;
                                  if (op === "scene") {
                                    updateSelectedTile({
                                      action: { kind: "obs", op: "scene", name: obsCat.scenes[0] ?? "" },
                                    });
                                  } else if (op === "toggle_source" || op === "show_source" || op === "hide_source") {
                                    updateSelectedTile({
                                      action: {
                                        kind: "obs",
                                        op,
                                        source: obsCat.sources?.[0] ?? "",
                                        scene: null,
                                      },
                                    });
                                  } else if (op === "toggle_mute") {
                                    updateSelectedTile({
                                      action: { kind: "obs", op: "toggle_mute", input: obsCat.audio_inputs[0] ?? "Mic/Aux" },
                                    });
                                  } else {
                                    updateSelectedTile({
                                      action: { kind: "obs", op },
                                    });
                                  }
                                }}
                              >
                                <optgroup label="Cenas">
                                  <option value="scene">Trocar Cena</option>
                                  <option value="toggle_studio_mode">Modo Estúdio (Ligar/Desligar)</option>
                                  <option value="trigger_studio_transition">Transição do Modo Estúdio</option>
                                </optgroup>
                                <optgroup label="Fontes &amp; Elementos">
                                  <option value="toggle_source">Ativar / Desativar Fonte na Cena</option>
                                  <option value="show_source">Exibir Fonte (Ligar)</option>
                                  <option value="hide_source">Ocultar Fonte (Desligar)</option>
                                </optgroup>
                                <optgroup label="Gravação &amp; Transmissão">
                                  <option value="toggle_record">Gravar / Parar Gravação</option>
                                  <option value="toggle_record_pause">Pausar / Retomar Gravação</option>
                                  <option value="toggle_stream">Iniciar / Parar Transmissão (Live)</option>
                                  <option value="toggle_virtualcam">Câmera Virtual (Ligar/Desligar)</option>
                                  <option value="save_replay">Salvar Replay Instantâneo</option>
                                  <option value="toggle_replay">Iniciar / Parar Replay Buffer</option>
                                </optgroup>
                                <optgroup label="Áudio">
                                  <option value="toggle_mute">Mutar / Desmutar Áudio</option>
                                </optgroup>
                              </select>
                            </div>
                          )}

                          {selectedTile?.action?.kind !== "smart_home" &&
                            selectedTile?.action?.kind !== "audio_device" &&
                            selectedTile?.action?.kind !== "audio_app" &&
                            selectedTile?.action?.kind !== "timer" &&
                            selectedTile?.action?.kind !== "theme" && (
                          <div className="field">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <label>
                                {selectedTile?.action?.kind === "run"
                                  ? "App Rápido ou Caminho"
                                  : selectedTile?.action?.kind === "obs" && selectedTile.action.op === "scene"
                                    ? "Cena do OBS"
                                    : selectedTile?.action?.kind === "obs" &&
                                      (selectedTile.action.op === "toggle_source" ||
                                        selectedTile.action.op === "show_source" ||
                                        selectedTile.action.op === "hide_source")
                                      ? "Configuração da Fonte"
                                      : selectedTile?.action?.kind === "obs" && selectedTile.action.op === "toggle_mute"
                                        ? "Fonte de Áudio OBS"
                                        : "Parâmetro da Ação"}
                              </label>
                              {selectedTile?.action?.kind === "obs" && (
                                <button
                                  type="button"
                                  className="btn"
                                  style={{ fontSize: 10, padding: "2px 6px" }}
                                  onClick={async () => {
                                    try {
                                      const o = await api.getObsCatalog();
                                      setObsCat(o);
                                      notify(`OBS atualizado: ${o.scenes.length} cenas e ${o.sources?.length ?? 0} fontes`);
                                    } catch (e) {
                                      notify(`Erro ao consultar OBS: ${String(e)}`);
                                    }
                                  }}
                                  title="Recarregar cenas e fontes do OBS agora"
                                >
                                  <UiIcon name="refresh" size={14} /> Atualizar ({obsCat.scenes.length} cenas / {obsCat.sources?.length ?? 0} fontes)
                                </button>
                              )}
                            </div>

                            {selectedTile?.action?.kind === "obs" && selectedTile.action.op === "scene" ? (
                              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                <select
                                  value={selectedTile.action.name ?? ""}
                                  onChange={(e) =>
                                    updateSelectedTile({ action: { kind: "obs", op: "scene", name: e.target.value } })
                                  }
                                >
                                  <option value="">Selecionar cena do OBS...</option>
                                  {selectedTile.action.name && !obsCat.scenes.includes(selectedTile.action.name) && (
                                    <option value={selectedTile.action.name}>
                                      {selectedTile.action.name} (Atual/Manual)
                                    </option>
                                  )}
                                  {obsCat.scenes.map((sc) => (
                                    <option key={sc} value={sc}>{sc}</option>
                                  ))}
                                </select>
                                <input
                                  className="input"
                                  placeholder="Ou digite o nome exato da cena no OBS"
                                  value={selectedTile.action.name ?? ""}
                                  onChange={(e) =>
                                    updateSelectedTile(
                                      { action: { kind: "obs", op: "scene", name: e.target.value } },
                                      `obs-sc-${selectedKey}`,
                                    )
                                  }
                                />
                              </div>
                            ) : selectedTile?.action?.kind === "obs" &&
                              (selectedTile.action.op === "toggle_source" ||
                                selectedTile.action.op === "show_source" ||
                                selectedTile.action.op === "hide_source") ? (
                              (() => {
                                const obsAct = selectedTile.action as Extract<ActionConfig, { kind: "obs" }>;
                                return (
                                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                    <div>
                                      <span style={{ fontSize: 11, color: "var(--ds-text-secondary)", marginBottom: 3, display: "block" }}>
                                        Fonte / Elemento
                                      </span>
                                      <select
                                        value={obsAct.source ?? obsAct.name ?? ""}
                                        onChange={(e) =>
                                          updateSelectedTile({
                                            action: { ...obsAct, source: e.target.value, name: e.target.value },
                                          })
                                        }
                                      >
                                        <option value="">Selecionar fonte do OBS...</option>
                                        {(obsAct.source || obsAct.name) &&
                                          !obsCat.sources?.includes(obsAct.source || obsAct.name || "") && (
                                            <option value={obsAct.source || obsAct.name || ""}>
                                              {obsAct.source || obsAct.name} (Atual/Manual)
                                            </option>
                                          )}
                                        {obsCat.sources?.map((s) => (
                                          <option key={s} value={s}>{s}</option>
                                        ))}
                                      </select>
                                      <input
                                        className="input"
                                        style={{ marginTop: 4 }}
                                        placeholder="Ou digite o nome da fonte (ex: Brio 4k, Canal, Borda)"
                                        value={obsAct.source ?? obsAct.name ?? ""}
                                        onChange={(e) =>
                                          updateSelectedTile(
                                            { action: { ...obsAct, source: e.target.value, name: e.target.value } },
                                            `obs-src-${selectedKey}`,
                                          )
                                        }
                                      />
                                    </div>
                                    <div>
                                      <span style={{ fontSize: 11, color: "var(--ds-text-secondary)", marginBottom: 3, display: "block" }}>
                                        Cena Específica (Opcional)
                                      </span>
                                      <select
                                        value={obsAct.scene ?? ""}
                                        onChange={(e) =>
                                          updateSelectedTile({
                                            action: { ...obsAct, scene: e.target.value || null },
                                          })
                                        }
                                      >
                                        <option value="">[Cena Ativa no Momento]</option>
                                        {obsCat.scenes.map((sc) => (
                                          <option key={sc} value={sc}>{sc}</option>
                                        ))}
                                      </select>
                                    </div>

                                    <ObsSourcesInspector
                                      sources={obsCat.sources ?? []}
                                      selectedSource={obsAct.source ?? obsAct.name ?? ""}
                                      activeScene={obsAct.scene || obsCat.current_scene}
                                      onSelectSource={(src) => {
                                        updateSelectedTile({
                                          action: { ...obsAct, source: src, name: src },
                                          title: selectedTile.title === "Fonte" || !selectedTile.title ? src : selectedTile.title,
                                        });
                                      }}
                                      onRefresh={async () => {
                                        try {
                                          const o = await api.getObsCatalog();
                                          setObsCat(o);
                                          notify(`OBS atualizado: ${o.scenes.length} cenas e ${o.sources?.length ?? 0} fontes`);
                                        } catch (e) {
                                          notify(`Erro ao consultar OBS: ${String(e)}`);
                                        }
                                      }}
                                    />
                                  </div>
                                );
                              })()
                            ) : selectedTile?.action?.kind === "obs" && selectedTile.action.op === "toggle_mute" ? (
                              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                <select
                                  value={selectedTile.action.input ?? ""}
                                  onChange={(e) =>
                                    updateSelectedTile({ action: { kind: "obs", op: "toggle_mute", input: e.target.value } })
                                  }
                                >
                                  <option value="">Selecionar entrada de áudio...</option>
                                  {selectedTile.action.input && !obsCat.audio_inputs.includes(selectedTile.action.input) && (
                                    <option value={selectedTile.action.input}>
                                      {selectedTile.action.input} (Atual)
                                    </option>
                                  )}
                                  {obsCat.audio_inputs.map((inp) => (
                                    <option key={inp} value={inp}>{inp}</option>
                                  ))}
                                </select>
                                <input
                                  className="input"
                                  placeholder="Ou digite o nome da fonte de áudio"
                                  value={selectedTile.action.input ?? ""}
                                  onChange={(e) =>
                                    updateSelectedTile(
                                      { action: { kind: "obs", op: "toggle_mute", input: e.target.value } },
                                      `obs-in-${selectedKey}`,
                                    )
                                  }
                                />
                              </div>
                            ) : selectedTile?.action?.kind === "obs" ? (
                              <div style={{ fontSize: 12, color: "var(--ds-text-muted)", padding: "4px 0" }}>
                                {selectedTile.action.op === "toggle_record" && "Alterna gravação do OBS (Gravar / Parar com feedback visual)."}
                                {selectedTile.action.op === "toggle_record_pause" && "Pausa ou retoma a gravação atual do OBS."}
                                {selectedTile.action.op === "toggle_stream" && "Inicia ou interrompe a transmissão (live) no OBS."}
                                {selectedTile.action.op === "toggle_virtualcam" && "Ativa ou desativa a Câmera Virtual do OBS."}
                                {selectedTile.action.op === "save_replay" && "Salva o buffer de replay instantâneo do OBS."}
                                {selectedTile.action.op === "toggle_replay" && "Inicia ou interrompe a captura do buffer de replay."}
                                {selectedTile.action.op === "toggle_studio_mode" && "Alterna a visualização entre Modo Normal e Modo Estúdio."}
                                {selectedTile.action.op === "trigger_studio_transition" && "Dispara a transição da cena prévia para o programa no Modo Estúdio."}
                              </div>
                            ) : selectedTile?.action?.kind === "run" ? (
                              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                <select
                                  value={
                                    getPopularApps(health?.platform).find(
                                      (a) => selectedTile.action?.kind === "run" && a.program === selectedTile.action.program,
                                    )?.id ?? ""
                                  }
                                  onChange={(e) => {
                                    const preset = getPopularApps(health?.platform).find((a) => a.id === e.target.value);
                                    if (!preset) return;
                                    updateSelectedTile({
                                      type: "button",
                                      title: preset.title,
                                      subtitle: preset.subtitle,
                                      icon: preset.icon,
                                      custom_image_b64: null,
                                      action: { kind: "run", program: preset.program, args: [...preset.args] },
                                    });
                                  }}
                                >
                                  <option value="">Escolher app popular (OBS, Discord, Spotify...)</option>
                                  {getPopularApps(health?.platform).map((a) => (
                                    <option key={a.id} value={a.id}>{a.name}</option>
                                  ))}
                                </select>
                                <input
                                  className="input"
                                  placeholder="Caminho do .exe ou URL"
                                  value={selectedTile.action.program}
                                  onChange={(e) =>
                                    updateSelectedTile(
                                      { action: { kind: "run", program: e.target.value, args: selectedTile.action?.kind === "run" ? selectedTile.action.args : [] } },
                                      `run-prog-${selectedKey}`,
                                    )
                                  }
                                />
                                <input
                                  className="input"
                                  placeholder="Argumentos (separados por espaço)"
                                  value={selectedTile.action.args.join(" ")}
                                  onChange={(e) =>
                                    updateSelectedTile(
                                      {
                                        action: {
                                          kind: "run",
                                          program: selectedTile.action?.kind === "run" ? selectedTile.action.program : "",
                                          args: e.target.value.split(/\s+/).filter(Boolean),
                                        },
                                      },
                                      `run-args-${selectedKey}`,
                                    )
                                  }
                                />
                              </div>
                            ) : (
                              <input
                                className="input"
                                value={
                                  selectedTile?.action?.kind === "hotkey"
                                    ? selectedTile.action.keys.join("+")
                                    : selectedTile?.action?.kind === "page"
                                      ? selectedTile.action.target
                                      : selectedTile?.action?.kind === "soundboard"
                                        ? selectedTile.action.path
                                        : selectedTile?.action?.kind === "webhook"
                                          ? selectedTile.action.url
                                          : ""
                                }
                                onChange={(e) => {
                                  const v = e.target.value;
                                  const act = selectedTile?.action;
                                  if (!act) return;
                                  if (act.kind === "hotkey") {
                                    updateSelectedTile({ action: { kind: "hotkey", keys: v.split("+").map((x) => x.trim()).filter(Boolean) } }, `act-${selectedKey}`);
                                  } else if (act.kind === "page") {
                                    const autoWidget =
                                      v === "prev"
                                        ? "nav_prev"
                                        : v === "next"
                                          ? "nav_next"
                                          : selectedTile?.widget === "nav_prev" || selectedTile?.widget === "nav_next"
                                            ? null
                                            : selectedTile?.widget;
                                    updateSelectedTile({ action: { kind: "page", target: v }, widget: autoWidget }, `act-${selectedKey}`);
                                  } else if (act.kind === "soundboard") {
                                    updateSelectedTile({ action: { kind: "soundboard", path: v } }, `act-${selectedKey}`);
                                    } else if (act.kind === "webhook") {
                                      updateSelectedTile({ action: { ...act, url: v } }, `act-${selectedKey}`);
                                    }
                                  }}
                                />
                              )}
                              {selectedTile?.action?.kind === "webhook" && (
                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, marginTop: 6, cursor: "pointer" }}>
                                  <input
                                    type="checkbox"
                                    checked={Boolean(selectedTile.action.allow_lan)}
                                    onChange={(e) =>
                                      updateSelectedTile({
                                        action: {
                                          ...(selectedTile.action as Extract<ActionConfig, { kind: "webhook" }>),
                                          allow_lan: e.target.checked,
                                        },
                                      })
                                    }
                                  />
                                  <span>Permitir Rede Local (LAN / Localhost, ex: 192.168.x.x)</span>
                                </label>
                              )}
                          </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Action Library */}
                <div className="library">
                  <input
                    className="input"
                    placeholder="Buscar ação na biblioteca..."
                    value={libFilter}
                    onChange={(e) => setLibFilter(e.target.value)}
                  />
                  {LIBRARY_TEMPLATES.map((tpl, idx) => ({ tpl, idx }))
                    .filter(({ tpl }) => tpl.label.toLowerCase().includes(libFilter.toLowerCase()))
                    .map(({ tpl, idx }) => (
                      <div
                        key={tpl.label}
                        className="act-item"
                        draggable
                        onDragStart={() => {
                          setDragLibIdx(idx);
                          setDragKey(null);
                        }}
                        onClick={() => updateSelectedTile(JSON.parse(JSON.stringify(tpl.tile)))}
                      >
                        {tpl.tile.icon ? (
                          <AppLogoIcon name={tpl.tile.icon} size={20} />
                        ) : (
                          <span className="act-badge" style={{ background: `${tpl.color}22`, color: tpl.color }}>{tpl.badge}</span>
                        )}
                        <span>{tpl.label}</span>
                      </div>
                    ))}
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 2: TEMAS & CORES ==================== */}
          {tab === "themes" && (
            <div className="panel-scroll">
              <div className="grid-2">
                <div className="card">
                  <h2>Temas Visuais (Troca Instantânea)</h2>
                  <div className="grid-2">
                    {Object.entries(cfg.themes).map(([tname, th]) => {
                      const meta: Record<string, { label: string; desc: string }> = {
                        llm_dash: {
                          label: "LLM Dashboard (OLED)",
                          desc: "Fundo preto profundo sem penumbra + anéis + moldura ciano",
                        },
                        classic_spark: {
                          label: "Spark Clássico",
                          desc: "Sparkline degradê magenta + unidades sobrescritas",
                        },
                        cyberpunk: {
                          label: "Cyberpunk · Night City",
                          desc: "HUD chanfrado + Amarelo Elétrico + Ciano Neon + barras em blocos",
                        },
                        matrix: {
                          label: "Matrix · Terminal TTY",
                          desc: "Scanlines sutis + Verde Fósforo + medidores estilo terminal Unix",
                        },
                        obsidian_pro: {
                          label: "Obsidian Studio Pro",
                          desc: "Preto OLED puro + Titânio + Ouro Quente (conforto noturno)",
                        },
                      };
                      const info = meta[tname] ?? {
                        label: th.name || tname,
                        desc: th.surface_style || th.style,
                      };
                      const isActive = cfg.active_theme === tname;
                      return (
                        <div
                          key={tname}
                          className="row-box"
                          style={{
                            flexDirection: "column",
                            alignItems: "flex-start",
                            gap: 8,
                            background: th.background,
                            borderColor: isActive ? th.accent : th.card_border,
                            boxShadow: isActive ? `0 0 14px ${th.accent}33` : undefined,
                            cursor: "pointer",
                          }}
                          onClick={() => api.setTheme(tname).then(refreshAll)}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                            <strong style={{ color: th.text }}>{info.label}</strong>
                            <div style={{ display: "flex", gap: 4 }}>
                              {[th.background, th.card_border, th.accent, th.chart].map((c, idx) => (
                                <span
                                  key={idx}
                                  style={{
                                    width: 12,
                                    height: 12,
                                    borderRadius: 3,
                                    background: c,
                                    border: "1px solid rgba(255,255,255,0.22)",
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          <span style={{ fontSize: 12, color: "var(--ds-text-muted)" }}>{info.desc}</span>
                          <span className="pill" style={{ color: isActive ? th.accent : "var(--ds-text-subtle)" }}>
                            {isActive ? "ATIVO" : "Selecionar"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="card">
                  <h2>Regras Globais de Cor &amp; Modo Noturno</h2>
                  <div className="row-box">
                    <div>
                      <strong>Temperaturas (°C) — Amarelo / Vermelho</strong>
                      <div style={{ fontSize: 11, color: "#94A3B8" }}>Verde abaixo · Amarelo entre · Vermelho acima</div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input
                        className="input"
                        type="number"
                        style={{ width: 64 }}
                        value={cfg.color_rules.temp_yellow}
                        onChange={(e) => applyDraft({ ...cfg, color_rules: { ...cfg.color_rules, temp_yellow: Number(e.target.value) } })}
                      />
                      <input
                        className="input"
                        type="number"
                        style={{ width: 64 }}
                        value={cfg.color_rules.temp_red}
                        onChange={(e) => applyDraft({ ...cfg, color_rules: { ...cfg.color_rules, temp_red: Number(e.target.value) } })}
                      />
                    </div>
                  </div>
                  <div className="row-box">
                    <div>
                      <strong>Memórias (RAM / VRAM %) — Amarelo / Vermelho</strong>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input
                        className="input"
                        type="number"
                        style={{ width: 64 }}
                        value={cfg.color_rules.mem_yellow}
                        onChange={(e) => applyDraft({ ...cfg, color_rules: { ...cfg.color_rules, mem_yellow: Number(e.target.value) } })}
                      />
                      <input
                        className="input"
                        type="number"
                        style={{ width: 64 }}
                        value={cfg.color_rules.mem_red}
                        onChange={(e) => applyDraft({ ...cfg, color_rules: { ...cfg.color_rules, mem_red: Number(e.target.value) } })}
                      />
                    </div>
                  </div>
                  <div className="row-box">
                    <div>
                      <strong>Brilho Automático (Dia {cfg.device.night_mode.day_brightness}% / Noite {cfg.device.night_mode.night_brightness}%)</strong>
                      <div style={{ fontSize: 11, color: "#94A3B8" }}>Escurece automaticamente após {cfg.device.night_mode.night_hour}h</div>
                    </div>
                    <button
                      className={`btn ${cfg.device.night_mode.enabled ? "success" : ""}`}
                      onClick={() =>
                        applyDraft({
                          ...cfg,
                          device: {
                            ...cfg.device,
                            night_mode: { ...cfg.device.night_mode, enabled: !cfg.device.night_mode.enabled },
                          },
                        })
                      }
                    >
                      {cfg.device.night_mode.enabled ? "ATIVADO" : "DESATIVADO"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: PERFIS & MULTI-ACTIONS ==================== */}
          {tab === "profiles" && (
            <div className="panel-scroll">
              <div className="grid-2">
                <div className="card">
                  <h2>
                    Smart Profiles (SetWinEventHook · 0% Polling)
                    <button
                      className={`btn ${cfg.smart_profiles.enabled ? "success" : ""}`}
                      onClick={() =>
                        applyDraft({
                          ...cfg,
                          smart_profiles: { ...cfg.smart_profiles, enabled: !cfg.smart_profiles.enabled },
                        })
                      }
                    >
                      {cfg.smart_profiles.enabled ? "ATIVO" : "DESLIGADO"}
                    </button>
                  </h2>
                  {cfg.smart_profiles.rules.map((r, i) => (
                    <div key={r.id} className="row-box">
                      <div>
                        <strong>{r.name}</strong>
                        <div style={{ fontSize: 11.5, color: "#94A3B8" }}>
                          Exe: <code>{r.exe_name}</code> &rarr; {r.profile}/{r.page ?? "padrão"}
                        </div>
                      </div>
                      <button
                        className={`btn ${r.enabled ? "success" : ""}`}
                        onClick={() => {
                          const rules = [...cfg.smart_profiles.rules];
                          rules[i] = { ...r, enabled: !r.enabled };
                          applyDraft({ ...cfg, smart_profiles: { ...cfg.smart_profiles, rules } });
                        }}
                      >
                        {r.enabled ? "ON" : "OFF"}
                      </button>
                    </div>
                  ))}
                  <div className="row-box" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <strong style={{ fontSize: 13 }}>Backup Completo, Exportar / Importar &amp; Instalações Anteriores</strong>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          className="btn"
                          onClick={() => api.getBackupSources().then(setBackupSources).catch((e) => notify(`Erro: ${String(e)}`))}
                        >
                          Buscar Anteriores
                        </button>
                        <button
                          className="btn primary"
                          onClick={async () => {
                            try {
                              const pkg = await api.exportBackup();
                              const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = url;
                              a.download = `DeckStudio-Backup-${new Date().toISOString().slice(0, 10)}.json`;
                              a.click();
                              URL.revokeObjectURL(url);
                              notify("Backup completo exportado");
                            } catch (e) {
                              notify(`Erro ao exportar: ${String(e)}`);
                            }
                          }}
                        >
                          Exportar (.json)
                        </button>
                        <label className="btn success" style={{ cursor: "pointer" }}>
                          Importar (.json)
                          <input
                            type="file"
                            accept=".json,application/json"
                            style={{ display: "none" }}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const rd = new FileReader();
                              rd.onload = () => {
                                try {
                                  const parsed = JSON.parse(String(rd.result));
                                  api
                                    .importBackup(parsed)
                                    .then((c) => {
                                      setCfg(c);
                                      setSavedCfg(c);
                                      notify("Backup importado e aplicado");
                                    })
                                    .catch((err) => notify(`Erro: ${String(err)}`));
                                } catch {
                                  notify("Arquivo JSON inválido");
                                }
                              };
                              rd.readAsText(f);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    {backupSources.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {backupSources.map((b) => (
                          <div key={b.path} className="row-box" style={{ padding: "6px 10px" }}>
                            <div style={{ fontSize: 11.5 }}>
                              <strong>{b.source}</strong> · {b.profiles_count} perfil(is)
                              <div style={{ color: "var(--ds-text-muted)", fontSize: 10.5 }}>{b.path}</div>
                            </div>
                            <button
                              className="btn primary"
                              onClick={() =>
                                api
                                  .restoreBackup(b.path)
                                  .then((c) => {
                                    setCfg(c);
                                    setSavedCfg(c);
                                    notify("Configuração restaurada");
                                  })
                                  .catch((err) => notify(`Erro: ${String(err)}`))
                              }
                            >
                              Restaurar
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="row-box" style={{ flexDirection: "column", alignItems: "stretch" }}>
                    <strong style={{ fontSize: 13 }}>Importar Perfil (Stream Dock / Mirabox)</strong>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input className="input" style={{ flex: 1 }} value={manifestPath} onChange={(e) => setManifestPath(e.target.value)} />
                      <button
                        className="btn primary"
                        onClick={() =>
                          api
                            .importManifest(manifestPath, "imported_profile", "Perfil Importado")
                            .then((c) => {
                              setCfg(c);
                              notify("Perfil importado");
                            })
                            .catch((e) => notify(`Erro: ${String(e)}`))
                        }
                      >
                        Importar
                      </button>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h2>
                    Construtor de Multi-Action
                    <button
                      className="btn primary"
                      onClick={() => setMultiSteps([...multiSteps, { step_kind: "delay", ms: 300 }])}
                    >
                      + Delay 300ms
                    </button>
                  </h2>
                  <div className="field">
                    <label>Nome da Sequência</label>
                    <input className="input" value={multiName} onChange={(e) => setMultiName(e.target.value)} />
                  </div>
                  {multiSteps.map((st, idx) => (
                    <div key={idx} className="row-box">
                      <span>
                        <strong>#{idx + 1}</strong>{" "}
                        {st.step_kind === "delay"
                          ? `Aguardar ${st.ms} ms`
                          : `Ação: ${JSON.stringify(st.action)}`}
                      </span>
                      <button
                        className="btn danger"
                        onClick={() => setMultiSteps(multiSteps.filter((_, i) => i !== idx))}
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                    <button
                      className="btn"
                      onClick={() => api.testAction({ kind: "multi_action", name: multiName, steps: multiSteps })}
                    >
                      Testar Sequência
                    </button>
                    <button
                      className="btn success"
                      onClick={() =>
                        updateSelectedTile({
                          type: "button",
                          title: multiName.slice(0, 8),
                          subtitle: "MULTI",
                          icon: "multi",
                          action: { kind: "multi_action", name: multiName, steps: multiSteps },
                        })
                      }
                    >
                      Gravar na Tecla {selectedKey}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: FONTES DE DADOS & GUIAS ==================== */}
          {tab === "sources" && (
            <div className="panel-scroll">
              <div className="grid-2">
                <div className="card">
                  <h2>
                    <span>Provedores de Telemetria &amp; Guia Passo a Passo</span>
                    <button
                      type="button"
                      className="btn primary"
                      style={{ fontSize: 11, padding: "5px 10px" }}
                      onClick={async () => {
                        try {
                          await api.runSensorDoctor();
                          notify(
                            health?.platform === "linux"
                              ? "Sensor Doctor executado (veja o Log ao Vivo)"
                              : "Sensor Doctor aberto em uma janela PowerShell",
                          );
                        } catch (e) {
                          notify(`Erro ao abrir Sensor Doctor: ${String(e)}`);
                        }
                      }}
                      title={
                        health?.platform === "linux"
                          ? "Executa scripts/sensor-doctor.sh para diagnosticar HID/udev, hwmon, NVML/DRM e PipeWire"
                          : "Executa scripts/sensor-doctor.ps1 para diagnosticar AIDA64, LibreHardwareMonitor, HWiNFO e NVML"
                      }
                    >
                      <UiIcon name="activity" size={14} /> Rodar Sensor Doctor
                    </button>
                  </h2>
                  <p style={{ fontSize: 12, color: "#94A3B8" }}>
                    Se a fonte #1 estiver fechada, os aliases (<code>CPU_TEMP</code>, <code>GPU_TEMP</code>, etc.) caem automaticamente para a próxima fonte na lista.
                  </p>
                  {sources
                    .filter((src) => health?.platform !== "linux" || (src.id !== "aida64" && src.id !== "hwinfo"))
                    .map((src, idx) => (
                    <div
                      key={src.id}
                      className="row-box"
                      style={{
                        flexDirection: "column",
                        alignItems: "stretch",
                        borderColor: src.active ? "#22D3EE" : "#22324F",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                        <strong style={{ whiteSpace: "nowrap" }}>{idx + 1}. {src.name}</strong>
                        <span
                          className="pill"
                          style={{
                            color: src.active ? "#22C55E" : "#94A3B8",
                            maxWidth: "100%",
                            whiteSpace: "normal",
                            lineHeight: 1.35,
                          }}
                        >
                          <span className={`dot ${src.active ? "green" : "gray"}`} />
                          {src.status_text}
                        </span>
                      </div>
                      {src.endpoint && <code>{src.endpoint}</code>}
                      <ol style={{ paddingLeft: 18, fontSize: 11.5, color: "#CBD5E1", lineHeight: 1.5 }}>
                        {src.setup_guide.map((step, si) => (
                          <li key={si}>{step}</li>
                        ))}
                      </ol>
                      {src.id === "librehwm" && (
                        <div style={{ display: "flex", gap: 8 }}>
                          <input
                            className="input"
                            style={{ flex: 1 }}
                            value={cfg.sensor_sources.librehwm_url}
                            onChange={(e) =>
                              applyDraft({
                                ...cfg,
                                sensor_sources: { ...cfg.sensor_sources, librehwm_url: e.target.value },
                              })
                            }
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="card">
                  <h2>Explorador de Sensores ao Vivo ({filteredReadings.length})</h2>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Buscar por ID ou nome (ex.: TCPU, NVML, NET)..."
                      value={sensorSearch}
                      onChange={(e) => setSensorSearch(e.target.value)}
                    />
                    <select value={sensorSourceFilter} onChange={(e) => setSensorSourceFilter(e.target.value)}>
                      <option value="all">Todas Fontes</option>
                      {health?.platform !== "linux" && <option value="aida64">AIDA64</option>}
                      <option value="native_nvml">{health?.platform === "linux" ? "Linux + NVML/DRM" : "Windows + NVML"}</option>
                      <option value="librehwm">LibreHardwareMonitor</option>
                      {health?.platform !== "linux" && <option value="hwinfo">HWiNFO64</option>}
                    </select>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", minHeight: 280, maxHeight: "calc(100vh - 240px)", resize: "vertical" }}>
                    {filteredReadings.slice(0, 60).map((r) => (
                      <div key={`${r.source}_${r.id}`} className="row-box" style={{ padding: "8px 12px", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0, flex: "1 1 180px" }}>
                          <code>{r.id}</code>
                          <span style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
                        </div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <span className="pill" style={{ fontSize: 10 }}>{r.source}</span>
                          <strong style={{ minWidth: 66, textAlign: "right" }}>
                            {r.value.toFixed(r.unit === "V" ? 2 : 0)} {r.unit}
                          </strong>
                          <button
                            className="btn"
                            onClick={() => {
                              updateSelectedTile({
                                type: "sensor",
                                title: r.label.slice(0, 9),
                                id: r.id,
                                unit: r.unit,
                                is_temp: r.unit.includes("C"),
                              });
                              setTab("editor");
                            }}
                          >
                            Mapear ({selectedKey})
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 5: SAÚDE & REDE ==================== */}
          {tab === "health" && (
            <div className="panel-scroll">
              <div className="kpi-grid">
                <KpiCard
                  label="RAM do Engine (24/7)"
                  value={`${health?.ram_mb.toFixed(1) ?? "0"} MB`}
                  hint="App oficial: ~252–450 MB"
                  accent="var(--ds-semantic-success)"
                />
                <KpiCard
                  label="Envio HID (512B)"
                  value={`${health?.hid_tiles_per_s.toFixed(1) ?? "0"} /s`}
                  hint="Rate limit 15/s · Hash diff"
                />
                <KpiCard
                  label="Descartes Realtek"
                  value={health?.nic_discards ?? 0}
                  hint={health?.nic_name || "NIC Ethernet"}
                  accent="var(--ds-semantic-success)"
                />
                <KpiCard
                  label="OBS WebSocket v5"
                  value={<span style={{ fontSize: 18 }}>{health?.obs_connected ? "CONECTADO" : "OFFLINE"}</span>}
                  hint={health?.obs_scene || "---"}
                  accent={health?.obs_connected ? "var(--ds-semantic-success)" : "var(--ds-text-muted)"}
                />
                <KpiCard
                  label="Clima Local"
                  value={
                    <span style={{ fontSize: 20 }}>
                      {health?.weather_temp_c !== null && health?.weather_temp_c !== undefined
                        ? `${health.weather_temp_c.toFixed(1)}°C`
                        : "--"}
                    </span>
                  }
                  hint={cfg.weather.city}
                />
              </div>

              <div className="grid-2">
                <div className="card">
                  <h2>Configurações do Sistema &amp; OBS</h2>
                  <div className="grid-2">
                    <div className="field">
                      <label>OBS Host</label>
                      <input
                        className="input"
                        value={cfg.obs.host}
                        onChange={(e) => applyDraft({ ...cfg, obs: { ...cfg.obs, host: e.target.value } })}
                      />
                    </div>
                    <div className="field">
                      <label>OBS Porta WebSocket</label>
                      <input
                        className="input"
                        type="number"
                        value={cfg.obs.port}
                        onChange={(e) => applyDraft({ ...cfg, obs: { ...cfg.obs, port: Number(e.target.value) } })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Atualização do Display &amp; Dash (Polling)</label>
                    <select
                      value={cfg.device.refresh_ms}
                      onChange={(e) =>
                        applyDraft({ ...cfg, device: { ...cfg.device, refresh_ms: Number(e.target.value) } })
                      }
                    >
                      <option value={250}>250 ms (4x por segundo · Ultra rápido)</option>
                      <option value={500}>500 ms (2x por segundo · Responsivo)</option>
                      <option value={1000}>1000 ms (1x por segundo · Padrão)</option>
                      <option value={2000}>2000 ms (A cada 2 segundos · Econômico)</option>
                    </select>
                  </div>
                  <div style={{ borderTop: "1px solid var(--ds-border-subtle)", paddingTop: 10, marginTop: 4, display: "flex", flexDirection: "column", gap: 8 }}>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "var(--ds-text-muted)", textTransform: "uppercase" }}>
                      Inicialização Automática no Boot do Windows
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={autostart?.engine_enabled ?? false}
                        onChange={async (e) => {
                          try {
                            const res = await api.setAutostart(e.target.checked, autostart?.dash_enabled ?? false);
                            setAutostart(res);
                            notify(res.engine_enabled ? "Motor adicionado ao boot do Windows" : "Motor removido do boot do Windows");
                          } catch (err) {
                            notify(`Erro ao configurar boot: ${String(err)}`);
                          }
                        }}
                      />
                      <span>Iniciar Motor na Bandeja com o Windows (acende o LCD ao ligar o PC)</span>
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={autostart?.dash_enabled ?? false}
                        onChange={async (e) => {
                          try {
                            const res = await api.setAutostart(autostart?.engine_enabled ?? true, e.target.checked);
                            setAutostart(res);
                            notify(res.dash_enabled ? "Dash configurada para abrir ao ligar o PC" : "Abertura automática da Dash desativada");
                          } catch (err) {
                            notify(`Erro ao configurar boot da Dash: ${String(err)}`);
                          }
                        }}
                      />
                      <span>Abrir janela da Dash (Editor) automaticamente ao ligar o Windows</span>
                    </label>
                  </div>
                  <div style={{ borderTop: "1px solid var(--ds-border-subtle)", paddingTop: 10, marginTop: 4, display: "flex", flexDirection: "column", gap: 8 }}>
                    <label style={{ fontSize: 12, fontWeight: 500, color: "var(--ds-text-muted)" }}>
                      Recuperação Rápida (Engine &amp; USB)
                    </label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <Button
                        onClick={async () => {
                          try {
                            await api.resetSystem("soft");
                            notify("Reconectando HID/OBS e redesenhando tela...");
                            window.setTimeout(refreshRuntime, 600);
                          } catch (err) {
                            notify(`Erro no reset: ${String(err)}`);
                          }
                        }}
                      >
                        <UiIcon name="refresh" size={14} /> Reconectar / Redesenhar
                      </Button>
                      <Button
                        variant="danger"
                        onClick={async () => {
                          try {
                            await api.resetSystem("hard");
                            notify("Reiniciando processo deck-engine...");
                            window.setTimeout(refreshAll, 1800);
                          } catch (err) {
                            notify(`Erro ao reiniciar Engine: ${String(err)}`);
                          }
                        }}
                      >
                        <UiIcon name="activity" size={14} /> Reiniciar Engine
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                    <h2 style={{ margin: 0 }}>Log ao Vivo do Engine</h2>
                    {(() => {
                      const errCount = (health?.recent_logs ?? []).filter((l) =>
                        /falha|erro|desconectado|bloqueado|panic/i.test(l),
                      ).length;
                      return (
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {errCount > 0 && (
                            <StatusPill dot="red" accent="var(--ds-semantic-danger)">
                              {errCount} aviso(s)/erro(s)
                            </StatusPill>
                          )}
                          <Button
                            onClick={async () => {
                              setDiagKind("bug_logs");
                              try {
                                const b = await api.buildDiagnosticBundle({
                                  report_kind: "bug_logs",
                                  user_message: diagMessage,
                                  user_contact: diagContact,
                                  device_label: diagDeviceLabel,
                                });
                                setDiagPreview(b);
                                setDiagPreviewOpen(true);
                                notify("Logs sanitizados prontos para envio abaixo!");
                              } catch (e) {
                                notify(`Erro ao preparar logs: ${String(e)}`);
                              }
                            }}
                          >
                            Encaminhar Logs
                          </Button>
                        </div>
                      );
                    })()}
                  </div>
                  <div
                    style={{
                      background: "#070B12",
                      border: "1px solid #1E293B",
                      borderRadius: 10,
                      padding: 12,
                      fontFamily: "Consolas, monospace",
                      fontSize: 11.5,
                      lineHeight: 1.6,
                      color: "#94A3B8",
                      height: 260,
                      overflowY: "auto",
                    }}
                  >
                    {(health?.recent_logs ?? []).map((l, i) => (
                      <div key={i}>{l}</div>
                    ))}
                  </div>
                </div>
              </div>

              <Card
                title="Análise de Compatibilidade (Stream Deck USB / HID)"
                action={
                  <Button
                    variant="primary"
                    disabled={compatLoading}
                    onClick={async () => {
                      setCompatLoading(true);
                      try {
                        const res = await api.scanCompatibility();
                        setCompatReport(res);
                        const first = res.devices[0];
                        if (first && !diagDeviceLabel.trim()) {
                          setDiagDeviceLabel(`${first.manufacturer} ${first.product} (${first.vid_hex}:${first.pid_hex})`.trim());
                        }
                        notify(res.summary);
                      } catch (e) {
                        notify(`Erro ao analisar USB/HID: ${String(e)}`);
                      } finally {
                        setCompatLoading(false);
                      }
                    }}
                  >
                    <UiIcon name="refresh" size={14} /> {compatLoading ? "Analisando..." : "Analisar meu Stream Deck"}
                  </Button>
                }
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ fontSize: 12, color: "var(--ds-text-muted)" }}>
                    Verifica todas as interfaces USB/HID conectadas para saber se o seu Stream Deck é compatível ou se há outro software oficial ocupando a porta.
                  </div>
                  {health?.platform === "linux" && !health?.hid_connected && (
                    <div
                      style={{
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: "1px solid #F59E0B55",
                        background: "rgba(245, 158, 11, 0.08)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                        fontSize: 12,
                      }}
                    >
                      <div>
                        <strong>Permissão USB no Linux (udev):</strong> se você usa <code>.AppImage</code> ou acabou de instalar, aplique a regra <code>70-deckstudio.rules</code> para acessar o hardware sem <code>root</code>:
                      </div>
                      <code style={{ fontSize: 11, wordBreak: "break-all" }}>
                        sudo cp /usr/lib/deckstudio/linux/70-deckstudio.rules /etc/udev/rules.d/ &amp;&amp; sudo udevadm control --reload-rules &amp;&amp; sudo udevadm trigger
                      </code>
                      <div>
                        <Button
                          onClick={() => {
                            const cmd = "sudo cp /usr/lib/deckstudio/linux/70-deckstudio.rules /etc/udev/rules.d/ && sudo udevadm control --reload-rules && sudo udevadm trigger";
                            navigator.clipboard?.writeText(cmd);
                            notify("Comando udev copiado para a área de transferência");
                          }}
                        >
                          Copiar comando udev
                        </Button>
                      </div>
                    </div>
                  )}
                  {compatReport && (
                    <>
                      <div
                        style={{
                          padding: "8px 10px",
                          borderRadius: 8,
                          border: "1px solid var(--ds-border-default)",
                          background: "var(--ds-bg-input)",
                          fontSize: 12.5,
                          fontWeight: 500,
                        }}
                      >
                        {compatReport.summary}
                      </div>
                      {compatReport.conflicting_processes.length > 0 && (
                        <div style={{ fontSize: 12, color: "var(--ds-semantic-warning)" }}>
                          Processos concorrentes abertos: <strong>{compatReport.conflicting_processes.join(", ")}</strong>. Feche-os para o DeckStudio assumir o controle do LCD.
                        </div>
                      )}
                      {compatReport.devices.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          {compatReport.devices.map((d, idx) => {
                            const tierLabel: Record<string, { text: string; dot: "green" | "cyan" | "red" | "gray" }> = {
                              verified: { text: "Compatível (Confirmado)", dot: "green" },
                              candidate_mirabox: { text: "Candidato Mirabox (Testar)", dot: "cyan" },
                              roadmap_knobs: { text: "Roadmap (Knobs)", dot: "cyan" },
                              incompatible: { text: "Incompatível", dot: "red" },
                              unknown: { text: "Não Mapeado", dot: "gray" },
                            };
                            const badge = tierLabel[d.compatibility_tier] ?? tierLabel.unknown;
                            return (
                              <div
                                key={`${d.vid_hex}-${d.pid_hex}-${idx}`}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  gap: 10,
                                  padding: "8px 10px",
                                  borderRadius: 8,
                                  border: "1px solid var(--ds-border-subtle)",
                                  background: "var(--ds-bg-elevated)",
                                  flexWrap: "wrap",
                                }}
                              >
                                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                                    {d.product || d.manufacturer || "Dispositivo HID"} ·{" "}
                                    <code style={{ fontSize: 11.5 }}>{d.vid_hex}:{d.pid_hex}</code>
                                  </div>
                                  <div style={{ fontSize: 11.5, color: "var(--ds-text-muted)" }}>
                                    {d.compatibility_note}
                                  </div>
                                </div>
                                <StatusPill dot={badge.dot}>{badge.text}</StatusPill>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </Card>

              <Card
                title="Comunidade GitHub: Enviar Recado, Compatibilidade ou Logs"
                action={
                  <StatusPill dot="green" accent="var(--ds-semantic-success)">
                    Zero Dados Pessoais
                  </StatusPill>
                }
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ fontSize: 12, color: "var(--ds-text-muted)" }}>
                    Conte qual Stream Deck você está usando (para entrarmos na lista oficial de compatibilidade) ou encaminhe logs de erro sanitizados para análise. <strong>Nenhum CEP, endereço, cidade, senha, token ou nome de usuário é incluído.</strong>
                  </div>

                  <div className="grid-2">
                    <div className="field">
                      <label>Tipo de Envio</label>
                      <select
                        value={diagKind}
                        onChange={(e) => setDiagKind(e.target.value as "compatibility" | "bug_logs" | "feedback")}
                      >
                        <option value="compatibility">Meu Stream Deck funciona! (Adicionar à lista)</option>
                        <option value="feedback">Recado / Sugestão de Melhoria</option>
                        <option value="bug_logs">Reportar Erro / Não Funcionou (com Logs)</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Modelo / Marca do seu Stream Deck</label>
                      <input
                        className="input"
                        placeholder="Ex: AJAZZ AKP153E, Mirabox HSV293S, Soomfon..."
                        value={diagDeviceLabel}
                        onChange={(e) => setDiagDeviceLabel(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label>Recado / Descrição do que aconteceu</label>
                    <textarea
                      className="input"
                      rows={3}
                      placeholder="Ex: Testei no meu Mirabox 293V3 e funcionou perfeitamente! / Deu erro ao conectar no OBS..."
                      value={diagMessage}
                      onChange={(e) => setDiagMessage(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label>Contato opcional (para avisarmos quando a melhoria sair: @YouTube, Discord ou E-mail)</label>
                    <input
                      className="input"
                      placeholder="Opcional — deixe em branco se preferir anônimo"
                      value={diagContact}
                      onChange={(e) => setDiagContact(e.target.value)}
                    />
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <Button
                      variant="primary"
                      disabled={diagSubmitting}
                      onClick={async () => {
                        setDiagSubmitting(true);
                        try {
                          const res = await api.submitFeedback({
                            report_kind: diagKind,
                            user_message: diagMessage,
                            user_contact: diagContact,
                            device_label: diagDeviceLabel,
                          });
                          setDiagResult(res);
                          if (res.rate_limited) {
                            notify(res.message);
                            return;
                          }
                          const previewBundle = await api.buildDiagnosticBundle({
                            report_kind: diagKind,
                            user_message: diagMessage,
                            user_contact: diagContact,
                            device_label: diagDeviceLabel,
                          });
                          setDiagPreview(previewBundle);
                          try {
                            await navigator.clipboard.writeText(JSON.stringify(previewBundle, null, 2));
                          } catch {
                            // clipboard optional
                          }
                          if (res.issue_url && !res.submitted_remotely) {
                            await api.openExternalUrl(res.issue_url, "a Nova Issue no GitHub");
                          }
                          notify(res.message);
                        } catch (e) {
                          notify(`Erro ao gerar envio: ${String(e)}`);
                        } finally {
                          setDiagSubmitting(false);
                        }
                      }}
                    >
                      {diagSubmitting ? "Preparando..." : "Enviar via GitHub Issue"}
                    </Button>
                    <Button
                      onClick={async () => {
                        try {
                          const b = await api.buildDiagnosticBundle({
                            report_kind: diagKind,
                            user_message: diagMessage,
                            user_contact: diagContact,
                            device_label: diagDeviceLabel,
                          });
                          setDiagPreview(b);
                          setDiagPreviewOpen((prev) => !prev);
                        } catch (e) {
                          notify(`Erro ao carregar prévia: ${String(e)}`);
                        }
                      }}
                    >
                      {diagPreviewOpen ? "Ocultar Prévia Sanitizada" : "Visualizar Prévia Sanitizada"}
                    </Button>
                    <Button
                      onClick={async () => {
                        try {
                          const b = await api.buildDiagnosticBundle({
                            report_kind: diagKind,
                            user_message: diagMessage,
                            user_contact: diagContact,
                            device_label: diagDeviceLabel,
                          });
                          setDiagPreview(b);
                          await navigator.clipboard.writeText(JSON.stringify(b, null, 2));
                          notify("Pacote sanitizado copiado para a área de transferência!");
                        } catch (e) {
                          notify(`Erro ao copiar diagnóstico: ${String(e)}`);
                        }
                      }}
                    >
                      Copiar Pacote JSON
                    </Button>
                  </div>

                  {diagResult?.rate_limited && (
                    <div style={{ fontSize: 12, color: "var(--ds-semantic-warning)", fontWeight: 500 }}>
                      {diagResult.message}
                    </div>
                  )}
                  {diagResult?.saved_path && (
                    <div style={{ fontSize: 11.5, color: "var(--ds-semantic-success)" }}>
                      {diagResult.submitted_remotely ? (
                        <>
                          <strong>{diagResult.message}</strong>{" "}
                          {diagResult.issue_url && (
                            <a
                              href={diagResult.issue_url}
                              onClick={(e) => {
                                e.preventDefault();
                                void api.openExternalUrl(diagResult.issue_url!, "a Issue criada no GitHub");
                              }}
                              style={{ color: "var(--ds-brand-cyan)", textDecoration: "underline", cursor: "pointer" }}
                            >
                              Abrir Issue no GitHub
                            </a>
                          )}
                          {" · "}
                        </>
                      ) : null}
                      Cópia local salva em: <code>{diagResult.saved_path}</code>
                      {typeof diagResult.used_today === "number" && typeof diagResult.daily_limit === "number" && (
                        <> · Envios hoje: <strong>{diagResult.used_today}/{diagResult.daily_limit}</strong></>
                      )}
                    </div>
                  )}

                  {diagPreviewOpen && diagPreview && (
                    <pre
                      style={{
                        background: "#070B12",
                        border: "1px solid #1E293B",
                        borderRadius: 8,
                        padding: 10,
                        fontSize: 11,
                        color: "#94A3B8",
                        maxHeight: 220,
                        overflowY: "auto",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {JSON.stringify(diagPreview, null, 2)}
                    </pre>
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* ==================== TAB 6: AUTOMAÇÕES (CASA INTELIGENTE & ROTINAS) ==================== */}
          {tab === "automations" && (
            <div className="panel-scroll">
              {(() => {
                const sh: SmartHomeConfig = cfg.smart_home ?? {
                  provider: "home_assistant",
                  enabled: false,
                  url: "",
                  token: "",
                  token_env: "HASS_TOKEN",
                  favorite_entities: [],
                  routines: [],
                };
                const favSet = new Set(sh.favorite_entities ?? []);
                const routines: SmartHomeRoutine[] = sh.routines ?? [];
                const filteredList = smartHomeStatus.entities.filter((ent) => {
                  if (shHideCloudAndDiag && !favSet.has(ent.entity_id)) {
                    if (
                      ent.entity_id.endsWith("_nuvem") ||
                      ent.entity_id.endsWith("_do_not_disturb") ||
                      ent.entity_id.endsWith("_overcharge_protection") ||
                      ent.entity_id.endsWith("_bloqueio_para_criancas")
                    ) {
                      return false;
                    }
                  }
                  const q = shSearch.trim().toLowerCase();
                  if (q) {
                    return ent.name.toLowerCase().includes(q) || ent.entity_id.toLowerCase().includes(q);
                  }
                  return true;
                });
                const sortedRoutineEntities = [...smartHomeStatus.entities]
                  .filter((ent) => {
                    if (favSet.has(ent.entity_id)) return true;
                    if (!shHideCloudAndDiag) return true;
                    return !(
                      ent.entity_id.endsWith("_nuvem") ||
                      ent.entity_id.endsWith("_do_not_disturb") ||
                      ent.entity_id.endsWith("_overcharge_protection") ||
                      ent.entity_id.endsWith("_bloqueio_para_criancas")
                    );
                  })
                  .sort((a, b) => {
                    const af = favSet.has(a.entity_id) ? 0 : 1;
                    const bf = favSet.has(b.entity_id) ? 0 : 1;
                    return af - bf || a.name.localeCompare(b.name);
                  });

                const setRoutines = (nextRoutines: SmartHomeRoutine[], groupKey?: string) => {
                  applyDraft({ ...cfg, smart_home: { ...sh, routines: nextRoutines } }, undefined, groupKey);
                };

                const createRoutine = (name: string, icon: string, prefillFavorites: boolean) => {
                  const initialTargets: SmartHomeSceneTarget[] = prefillFavorites
                    ? (sh.favorite_entities ?? []).map((eid) => {
                        const found = smartHomeStatus.entities.find((x) => x.entity_id === eid);
                        return { entity_id: eid, name: found?.name ?? eid, state: "on", brightness_pct: null };
                      })
                    : [];
                  const newRoutine: SmartHomeRoutine = {
                    id: `rt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    name,
                    icon,
                    color: null,
                    targets: initialTargets,
                    hold_to_off: true,
                  };
                  setRoutines([...routines, newRoutine]);
                  notify(`Esquema '${name}' criado!`);
                };

                const placeRoutineOnKey = (routine: SmartHomeRoutine, targetKey: string, targetPageId = activePageId) => {
                  if (!currentProfile) return;
                  const targetPageTiles = currentProfile.pages[targetPageId] ?? {};
                  const act: ActionConfig = {
                    kind: "smart_home",
                    op: "scene",
                    entity_id: "",
                    entity_name: routine.name,
                    brightness_pct: null,
                    targets: routine.targets.map((t) => ({ ...t })),
                  };
                  const nextTile: TileConfig = {
                    type: "button",
                    title: routine.name,
                    subtitle: "",
                    icon: routine.icon || "lightbulb",
                    icon_color: routine.color ?? null,
                    unit: "",
                    decimals: 0,
                    is_temp: false,
                    action: act,
                    long_press_action: routine.hold_to_off ? buildSmartHomeHoldOffAction(act) : null,
                    long_press_ms: routine.hold_to_off ? 2000 : null,
                  };
                  const nextCfg: AppConfig = {
                    ...cfg,
                    profiles: {
                      ...cfg.profiles,
                      [activeProfileId]: {
                        ...currentProfile,
                        pages: {
                          ...currentProfile.pages,
                          [targetPageId]: {
                            ...targetPageTiles,
                            [targetKey]: nextTile,
                          },
                        },
                      },
                    },
                  };
                  applyDraft(nextCfg);
                  setDraftPageId(targetPageId);
                  setSelectedKey(targetKey);
                  setExpandedPickerRoutineId(null);
                  notify(`Rotina '${routine.name}' aplicada na página '${targetPageId}' (tecla ${targetKey})!`);
                };

                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <Card
                      title="Automação Residencial (Home Assistant / Tuya Local)"
                      action={
                        <StatusPill
                          dot={smartHomeStatus.connected ? "green" : "gray"}
                          accent={smartHomeStatus.connected ? "var(--ds-semantic-success)" : undefined}
                        >
                          {smartHomeStatus.connected
                            ? `Conectado · ${smartHomeStatus.entity_count} entidades`
                            : "Offline"}
                        </StatusPill>
                      }
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                          <input
                            type="checkbox"
                            checked={sh.enabled}
                            onChange={(e) =>
                              applyDraft({ ...cfg, smart_home: { ...sh, enabled: e.target.checked } })
                            }
                          />
                          <span>Ativar integração local (100% na rede interna, sem nuvem)</span>
                        </label>

                        <div className="grid-2">
                          <div className="field">
                            <label>Provedor</label>
                            <select
                              value={sh.provider || "home_assistant"}
                              onChange={(e) =>
                                applyDraft({ ...cfg, smart_home: { ...sh, provider: e.target.value } })
                              }
                            >
                              <option value="home_assistant">Home Assistant (LAN · Tuya Local, Google Home, Zigbee, Matter)</option>
                            </select>
                          </div>
                          <div className="field">
                            <label>URL do Servidor (ex: Jetson Nano)</label>
                            <input
                              className="input"
                              placeholder="http://192.168.0.166:8123"
                              value={sh.url}
                              onChange={(e) =>
                                applyDraft({ ...cfg, smart_home: { ...sh, url: e.target.value } }, undefined, "sh-url")
                              }
                            />
                          </div>
                        </div>

                        <div className="grid-2">
                          <div className="field">
                            <label>Token de Acesso de Longa Duração (Home Assistant → Perfil → Segurança)</label>
                            <input
                              className="input"
                              type="password"
                              placeholder={sh.token ? "••••••••" : "Cole o Long-Lived Access Token (vazio mantém o salvo)"}
                              value={sh.token}
                              onChange={(e) =>
                                applyDraft({ ...cfg, smart_home: { ...sh, token: e.target.value } }, undefined, "sh-tok")
                              }
                            />
                          </div>
                          <div className="field" style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
                            <Button
                              variant="primary"
                              onClick={async () => {
                                try {
                                  const saved = await api.saveConfig(cfg);
                                  setSavedCfg(saved);
                                  setCfg(saved);
                                  const res = await api.refreshSmartHome();
                                  setSmartHomeStatus(res);
                                  notify(
                                    res.connected
                                      ? `Conectado: ${res.entity_count} dispositivos carregados`
                                      : res.error ?? "Não foi possível conectar ao Home Assistant",
                                  );
                                } catch (err) {
                                  notify(`Erro ao testar Home Assistant: ${String(err)}`);
                                }
                              }}
                            >
                              <UiIcon name="refresh" size={14} /> Salvar &amp; Carregar Dispositivos
                            </Button>
                          </div>
                        </div>

                        {smartHomeStatus.error && (
                          <div style={{ fontSize: 12, color: "var(--ds-semantic-warning)" }}>
                            {smartHomeStatus.error}
                          </div>
                        )}

                        {smartHomeStatus.entities.length > 0 && (
                          <div style={{ borderTop: "1px solid var(--ds-border-subtle)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <label style={{ fontSize: 12, fontWeight: 500 }}>
                                Favoritos do Ambiente (ex: Escritório — aparecem com ★ no topo) · {favSet.size} marcados
                              </label>
                              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, cursor: "pointer", color: "var(--ds-text-muted)" }}>
                                <input
                                  type="checkbox"
                                  checked={shHideCloudAndDiag}
                                  onChange={(e) => setShHideCloudAndDiag(e.target.checked)}
                                />
                                <span>Ocultar *_nuvem e auxiliares</span>
                              </label>
                            </div>
                            <input
                              className="input"
                              placeholder="Filtrar por nome ou ID (ex: escritorio, pc, led, tomada)..."
                              value={shSearch}
                              onChange={(e) => setShSearch(e.target.value)}
                            />
                            <div
                              style={{
                                maxHeight: 190,
                                overflowY: "auto",
                                border: "1px solid var(--ds-border-subtle)",
                                borderRadius: 8,
                                padding: 8,
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                                gap: 6,
                                background: "var(--ds-bg-input)",
                              }}
                            >
                              {filteredList.map((ent) => {
                                const checked = favSet.has(ent.entity_id);
                                return (
                                  <label
                                    key={ent.entity_id}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 8,
                                      fontSize: 12,
                                      cursor: "pointer",
                                      padding: "4px 6px",
                                      borderRadius: 6,
                                      background: checked ? "rgba(34, 211, 238, 0.08)" : "transparent",
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        const next = e.target.checked
                                          ? [...(sh.favorite_entities ?? []), ent.entity_id]
                                          : (sh.favorite_entities ?? []).filter((id) => id !== ent.entity_id);
                                        applyDraft({ ...cfg, smart_home: { ...sh, favorite_entities: next } });
                                      }}
                                    />
                                    <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={ent.entity_id}>
                                      {ent.name}
                                    </span>
                                    <span style={{ fontSize: 10.5, color: ent.state === "on" ? "var(--ds-brand-cyan)" : "var(--ds-text-muted)" }}>
                                      {ent.state === "on" ? "ON" : ent.state === "off" ? "OFF" : ent.state}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </Card>

                    <Card
                      title="Esquemas & Rotinas de Automação (estilo Alexa)"
                      action={
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <Button onClick={() => createRoutine("Ligar Escritório", "lamp_all", true)}>
                            + Ligar Escritório
                          </Button>
                          <Button onClick={() => createRoutine("Jogar", "lamp_gaming", false)}>
                            + Jogar
                          </Button>
                          <Button onClick={() => createRoutine("Trabalho", "lamp_focus", false)}>
                            + Trabalho
                          </Button>
                          <Button variant="primary" onClick={() => createRoutine("Nova Rotina", "lamp_all", false)}>
                            + Nova Rotina
                          </Button>
                        </div>
                      }
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        <div style={{ fontSize: 12, color: "var(--ds-text-muted)" }}>
                          Monte seus esquemas selecionando quais dispositivos fazem parte de cada modo (ex: <strong>Ligar Escritório</strong>, <strong>Jogar</strong>, <strong>Trabalho</strong>). Ao ativar <strong>Segurar 2s desliga tudo</strong>, um clique no botão liga/ativa e acende as cores no Deck; segurar por 2 segundos desliga tudo e apaga as cores.
                        </div>

                        {routines.length === 0 && (
                          <div
                            style={{
                              padding: 18,
                              borderRadius: 8,
                              border: "1px dashed var(--ds-border-default)",
                              textAlign: "center",
                              fontSize: 12.5,
                              color: "var(--ds-text-muted)",
                            }}
                          >
                            Nenhuma rotina criada ainda. Use os botões acima (<strong>+ Ligar Escritório</strong>, <strong>+ Jogar</strong>, <strong>+ Trabalho</strong>) para começar.
                          </div>
                        )}

                        {routines.map((rt, rIdx) => {
                          const targetMap = new Map(rt.targets.map((t) => [t.entity_id, t]));
                          const updateRoutine = (patch: Partial<SmartHomeRoutine>, gk?: string) => {
                            const next = routines.map((item, i) => (i === rIdx ? { ...item, ...patch } : item));
                            setRoutines(next, gk);
                          };
                          const isPickerOpen = expandedPickerRoutineId === rt.id;
                          const effectivePickerPage =
                            pickerPageId && currentProfile?.pages[pickerPageId]
                              ? pickerPageId
                              : activePageId;
                          const pickerPageTiles = currentProfile?.pages[effectivePickerPage] ?? {};

                          return (
                            <div
                              key={rt.id}
                              style={{
                                border: "1px solid var(--ds-border-default)",
                                borderRadius: 10,
                                padding: 12,
                                background: "var(--ds-bg-elevated)",
                                display: "flex",
                                flexDirection: "column",
                                gap: 10,
                              }}
                            >
                              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                                <div className="field" style={{ flex: 1, minWidth: 180 }}>
                                  <label>Nome do Esquema / Rotina</label>
                                  <input
                                    className="input"
                                    value={rt.name}
                                    onChange={(e) => updateRoutine({ name: e.target.value }, `rt-name-${rt.id}`)}
                                  />
                                </div>
                                <div className="field" style={{ width: 140 }}>
                                  <label>Ícone</label>
                                  <select
                                    value={rt.icon || "lamp_all"}
                                    onChange={(e) => updateRoutine({ icon: e.target.value })}
                                  >
                                    <option value="lamp_all">Ligar Tudo (Lâmpada + Raios)</option>
                                    <option value="lamp_gaming">Jogar (Controle + Luz)</option>
                                    <option value="lamp_focus">Foco / Trabalho (Pessoa no PC)</option>
                                    <option value="lamp_desk">Mesa PC (Monitor + Light Bar)</option>
                                    <option value="lamp_furniture">Móvel / Rack (LED)</option>
                                    <option value="lamp_ceiling">Teto PC (Plafon)</option>
                                    <option value="lamp_tv">Luz TV (Ambilight)</option>
                                    <option value="lamp_strip">LED Parede</option>
                                    <option value="lamp_floor">LED Chão</option>
                                    <option value="lamp_corner">Luz Canto (Abajur)</option>
                                    <option value="lamp_sofa">Luz Sofá</option>
                                    <option value="lamp_vinyl">Toca-Disco</option>
                                    <option value="ac_unit">Ar-Condicionado</option>
                                    <option value="lamp_living">Luz Sala</option>
                                    <option value="lamp_bedroom">Luz Quarto</option>
                                    <option value="lamp_balcony">Sacada / Externa</option>
                                    <option value="lamp_garage">Luz Carro / Garagem</option>
                                    <option value="lamp_pets">Pets / Alimentador</option>
                                    <option value="smart_plug">Tomada Inteligente</option>
                                    <option value="robot_vacuum">Robô Sukuna (Roborock)</option>
                                    <option value="smart_tv">Smart TV</option>
                                    <option value="lightbulb">Lâmpada Padrão</option>
                                  </select>
                                </div>
                                <label
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    fontSize: 12,
                                    cursor: "pointer",
                                    marginTop: 18,
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={rt.hold_to_off}
                                    onChange={(e) => updateRoutine({ hold_to_off: e.target.checked })}
                                  />
                                  <span>Segurar 2s desliga tudo</span>
                                </label>
                              </div>

                              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                <div style={{ fontSize: 11.5, color: "var(--ds-text-muted)", fontWeight: 500 }}>
                                  Componentes selecionados ({rt.targets.length}) — clique para incluir/remover:
                                </div>
                                {sortedRoutineEntities.length === 0 ? (
                                  <div style={{ fontSize: 12, color: "var(--ds-text-muted)" }}>
                                    Carregue os dispositivos no card acima para selecioná-los aqui.
                                  </div>
                                ) : (
                                  <div
                                    style={{
                                      maxHeight: 200,
                                      overflowY: "auto",
                                      border: "1px solid var(--ds-border-subtle)",
                                      borderRadius: 8,
                                      padding: 8,
                                      display: "grid",
                                      gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                                      gap: 6,
                                      background: "var(--ds-bg-input)",
                                    }}
                                  >
                                    {sortedRoutineEntities.map((ent) => {
                                      const existing = targetMap.get(ent.entity_id);
                                      const isSelected = Boolean(existing);
                                      return (
                                        <div
                                          key={ent.entity_id}
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 6,
                                            padding: "4px 6px",
                                            borderRadius: 6,
                                            background: isSelected ? "rgba(34, 211, 238, 0.1)" : "transparent",
                                            border: isSelected ? "1px solid rgba(34, 211, 238, 0.25)" : "1px solid transparent",
                                          }}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={(e) => {
                                              if (e.target.checked) {
                                                updateRoutine({
                                                  targets: [
                                                    ...rt.targets,
                                                    { entity_id: ent.entity_id, name: ent.name, state: "on", brightness_pct: null },
                                                  ],
                                                });
                                              } else {
                                                updateRoutine({
                                                  targets: rt.targets.filter((t) => t.entity_id !== ent.entity_id),
                                                });
                                              }
                                            }}
                                          />
                                          <span
                                            style={{
                                              flex: 1,
                                              fontSize: 12,
                                              overflow: "hidden",
                                              textOverflow: "ellipsis",
                                              whiteSpace: "nowrap",
                                            }}
                                            title={ent.entity_id}
                                          >
                                            {favSet.has(ent.entity_id) ? "★ " : ""}
                                            {ent.name}
                                          </span>
                                          {isSelected && existing && (
                                            <select
                                              style={{ width: 92, fontSize: 11, padding: "2px 4px" }}
                                              value={existing.state}
                                              onChange={(e) => {
                                                const nextTargets = rt.targets.map((t) =>
                                                  t.entity_id === ent.entity_id ? { ...t, state: e.target.value } : t,
                                                );
                                                updateRoutine({ targets: nextTargets });
                                              }}
                                            >
                                              <option value="on">Ligar</option>
                                              <option value="off">Desligar</option>
                                              <option value="toggle">Alternar</option>
                                            </select>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                  <Button
                                    onClick={async () => {
                                      try {
                                        await api.testAction({
                                          kind: "smart_home",
                                          op: "scene",
                                          entity_id: "",
                                          entity_name: rt.name,
                                          brightness_pct: null,
                                          targets: rt.targets,
                                        });
                                        notify(`Rotina '${rt.name}' executada!`);
                                      } catch (err) {
                                        notify(`Erro ao testar rotina: ${String(err)}`);
                                      }
                                    }}
                                  >
                                    Testar Ativar
                                  </Button>
                                  <Button
                                    onClick={async () => {
                                      try {
                                        await api.testAction({
                                          kind: "smart_home",
                                          op: "scene",
                                          entity_id: "",
                                          entity_name: `${rt.name} (Off)`,
                                          brightness_pct: null,
                                          targets: rt.targets.map((t) => ({ ...t, state: "off", brightness_pct: null })),
                                        });
                                        notify(`Dispositivos de '${rt.name}' desligados!`);
                                      } catch (err) {
                                        notify(`Erro ao desligar rotina: ${String(err)}`);
                                      }
                                    }}
                                  >
                                    Testar Desligar
                                  </Button>
                                  <Button
                                    variant={isPickerOpen ? "default" : "primary"}
                                    onClick={() => {
                                      if (isPickerOpen) {
                                        setExpandedPickerRoutineId(null);
                                      } else {
                                        setPickerPageId(activePageId);
                                        setExpandedPickerRoutineId(rt.id);
                                      }
                                    }}
                                  >
                                    {isPickerOpen ? "Fechar Seletor ▴" : "Aplicar em uma Tecla ▾"}
                                  </Button>
                                </div>
                                <Button
                                  variant="danger"
                                  onClick={() => {
                                    setRoutines(routines.filter((_, i) => i !== rIdx));
                                    notify(`Rotina '${rt.name}' removida.`);
                                  }}
                                >
                                  Remover
                                </Button>
                              </div>

                              {isPickerOpen && (
                                <div
                                  style={{
                                    borderTop: "1px solid var(--ds-border-subtle)",
                                    paddingTop: 10,
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 10,
                                  }}
                                >
                                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                                    <span style={{ fontSize: 12, fontWeight: 500, color: "var(--ds-text-bright)" }}>
                                      Escolha a Página e clique na Tecla onde deseja colocar &quot;{rt.name}&quot;:
                                    </span>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                      <label style={{ fontSize: 11.5, color: "var(--ds-text-muted)" }}>Página:</label>
                                      <select
                                        value={effectivePickerPage}
                                        onChange={(e) => setPickerPageId(e.target.value)}
                                        style={{ minWidth: 150, fontSize: 12 }}
                                      >
                                        {profilePageKeys.map((pg) => (
                                          <option key={pg} value={pg}>
                                            {pg.toUpperCase()}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                  <div
                                    style={{
                                      display: "grid",
                                      gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
                                      gap: 6,
                                    }}
                                  >
                                    {GRID_KEYS.map((k) => {
                                      const existing = pickerPageTiles[k];
                                      const title = existing?.title?.trim() || existing?.widget?.trim() || "";
                                      return (
                                        <button
                                          key={k}
                                          type="button"
                                          onClick={() => placeRoutineOnKey(rt, k, effectivePickerPage)}
                                          style={{
                                            padding: "8px 6px",
                                            borderRadius: 8,
                                            border: "1px solid var(--ds-border-default)",
                                            background: existing ? "var(--ds-bg-card)" : "var(--ds-bg-input)",
                                            color: existing ? "var(--ds-text-primary)" : "var(--ds-text-muted)",
                                            cursor: "pointer",
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: 3,
                                            minHeight: 54,
                                            textAlign: "center",
                                          }}
                                          title={`Aplicar '${rt.name}' na tecla ${k} da página ${effectivePickerPage}`}
                                        >
                                          <span
                                            style={{
                                              fontSize: 11.5,
                                              fontWeight: existing ? 600 : 400,
                                              overflow: "hidden",
                                              textOverflow: "ellipsis",
                                              whiteSpace: "nowrap",
                                              maxWidth: "100%",
                                            }}
                                          >
                                            {title || "Vazio"}
                                          </span>
                                          <span style={{ fontSize: 10, fontFamily: "var(--ds-font-mono)", color: "var(--ds-text-muted)" }}>
                                            {k}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ==================== TAB 7: CLIMA LOCAL ==================== */}
          {tab === "weather" && (
            <div className="panel-scroll">
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <Card
                  title="Configurações de Clima Local"
                  action={
                    <StatusPill dot={health?.weather_temp_c !== null && health?.weather_temp_c !== undefined ? "green" : "gray"}>
                      {health?.weather_temp_c !== null && health?.weather_temp_c !== undefined
                        ? `${cfg.weather.city} · ${health.weather_temp_c.toFixed(1)}°C`
                        : "Sem leitura"}
                    </StatusPill>
                  }
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div className="field">
                      <label>CEP (preenche cidade e coordenadas automaticamente)</label>
                      <div style={{ display: "flex", gap: 8 }}>
                        <input
                          className="input"
                          style={{ flex: 1, fontFamily: "var(--ds-font-mono)", fontVariantNumeric: "tabular-nums" }}
                          placeholder="00000-000"
                          value={cfg.weather.cep ?? ""}
                          onChange={(e) => setCfg({ ...cfg, weather: { ...cfg.weather, cep: e.target.value } })}
                          onKeyDown={async (e) => {
                            if (e.key === "Enter" && !cepSearching) {
                              e.preventDefault();
                              setCepSearching(true);
                              try {
                                const updated = await api.lookupWeatherCep(cfg.weather.cep ?? "");
                                setCfg(updated);
                                notify(`Clima atualizado para ${updated.weather.city}`);
                              } catch (err) {
                                notify(`Erro ao buscar CEP: ${String(err)}`);
                              } finally {
                                setCepSearching(false);
                              }
                            }
                          }}
                        />
                        <Button
                          variant="primary"
                          disabled={cepSearching}
                          onClick={async () => {
                            setCepSearching(true);
                            try {
                              const updated = await api.lookupWeatherCep(cfg.weather.cep ?? "");
                              setCfg(updated);
                              notify(`Clima atualizado para ${updated.weather.city}`);
                            } catch (err) {
                              notify(`Erro ao buscar CEP: ${String(err)}`);
                            } finally {
                              setCepSearching(false);
                            }
                          }}
                        >
                          {cepSearching ? "Buscando..." : "Buscar CEP"}
                        </Button>
                      </div>
                    </div>

                    <div className="field">
                      <label>Cidade (Exibida no Card 5,2)</label>
                      <input
                        className="input"
                        value={cfg.weather.city}
                        onChange={(e) => applyDraft({ ...cfg, weather: { ...cfg.weather, city: e.target.value } })}
                      />
                    </div>

                    <div className="grid-2">
                      <div className="field">
                        <label>Latitude</label>
                        <input
                          className="input"
                          type="number"
                          step="0.0001"
                          value={cfg.weather.lat}
                          onChange={(e) => applyDraft({ ...cfg, weather: { ...cfg.weather, lat: Number(e.target.value) } })}
                        />
                      </div>
                      <div className="field">
                        <label>Longitude</label>
                        <input
                          className="input"
                          type="number"
                          step="0.0001"
                          value={cfg.weather.lon}
                          onChange={(e) => applyDraft({ ...cfg, weather: { ...cfg.weather, lon: Number(e.target.value) } })}
                        />
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* ==================== TAB 8: SOBRE & COMPATIBILIDADE ==================== */}
          {tab === "about" && (
            <div className="panel-scroll">
              <Card>
                <div className="about-hero">
                  <DeckLogo size={76} />
                  <div style={{ flex: 1 }}>
                    <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--ds-text-bright)" }}>DeckStudio v{updateInfo?.current_version ?? "0.4.12"}</h1>
                    <p style={{ fontSize: 13.5, color: "var(--ds-text-muted)", marginTop: 4 }}>
                      Alternativa nativa, leve e 100% gratuita ao software oficial de Stream Docks compatíveis — sem WebView residente e com zero perda de pacotes em rede.
                    </p>
                    <div className="badge-row">
                      <StatusPill dot="green" accent="var(--ds-semantic-success)">100% Gratuito</StatusPill>
                      <StatusPill accent="var(--ds-brand-cyan)">Licença MIT</StatusPill>
                      <StatusPill>Rust + Tauri v2</StatusPill>
                      <StatusPill>0 MB WebView2 em idle</StatusPill>
                      <StatusPill>Design System</StatusPill>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Button variant="primary" onClick={() => setTab("editor")}>Abrir Editor</Button>
                    <Button onClick={() => void api.openExternalUrl("https://youtu.be/WEDw6ONbT2o", "o Vídeo Tutorial no YouTube")}>
                      Assistir Vídeo Tutorial (YouTube)
                    </Button>
                    <Button onClick={() => void api.openExternalUrl("https://github.com/wagnerglorenz/DeckStudio", "o Repositório no GitHub")}>
                      Repositório GitHub
                    </Button>
                    <Button onClick={() => setTab("sources")}>Configurar Sensores</Button>
                  </div>
                </div>
              </Card>

              <Card title="Atualizações do Aplicativo (Auto-Updater)">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ fontSize: 12.5, color: "var(--ds-text-secondary)" }}>
                    Versão instalada: <code>v{updateInfo?.current_version ?? "0.4.10"}</code>
                    {updateInfo?.latest_version && (
                      <> · Última verificada: <code>v{updateInfo.latest_version}</code></>
                    )}
                    {updateInfo?.error && (
                      <div style={{ color: "var(--ds-semantic-warning)", fontSize: 12, marginTop: 4, display: "flex", alignItems: "center", gap: 6 }}>
                        <UiIcon name="alert" size={14} /> {updateInfo.error}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Button
                      disabled={checkingUpdate}
                      onClick={async () => {
                        setCheckingUpdate(true);
                        try {
                          const res = await api.checkUpdate();
                          setUpdateInfo(res);
                          setUpdateDismissed(false);
                          notify(
                            res.update_available
                              ? `Nova versão v${res.latest_version} disponível`
                              : res.error
                                ? `Aviso: ${res.error}`
                                : `Você já está na versão mais recente (v${res.current_version})`,
                          );
                        } catch (e) {
                          notify(`Erro ao verificar atualização: ${String(e)}`);
                        } finally {
                          setCheckingUpdate(false);
                        }
                      }}
                    >
                      <UiIcon name="refresh" size={14} /> {checkingUpdate ? "Verificando..." : "Verificar Atualizações"}
                    </Button>
                    {updateInfo?.update_available && (
                      <Button
                        variant="primary"
                        disabled={updateStatus?.state === "downloading" || updateStatus?.state === "verifying"}
                        onClick={async () => {
                          await api.installUpdate(updateInfo.download_url, updateInfo.sha256);
                          const poll = window.setInterval(async () => {
                            try {
                              const st = await api.getUpdateStatus();
                              setUpdateStatus(st);
                              if (st.state === "error" || st.state === "installing") window.clearInterval(poll);
                            } catch {
                              window.clearInterval(poll);
                            }
                          }, 500);
                        }}
                      >
                        <UiIcon name="download" size={14} /> Atualizar para v{updateInfo.latest_version}
                      </Button>
                    )}
                  </div>
                </div>
                {updateStatus && updateStatus.state !== "idle" && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: 11.5, marginBottom: 4, color: updateStatus.state === "error" ? "var(--ds-semantic-danger)" : "var(--ds-brand-cyan)" }}>
                      {updateStatus.message} ({updateStatus.progress_pct}%)
                    </div>
                    <div style={{ width: "100%", height: 6, borderRadius: 99, background: "var(--ds-bg-input)", overflow: "hidden" }}>
                      <div style={{ width: `${updateStatus.progress_pct}%`, height: "100%", background: "var(--ds-brand-cyan)", transition: "width 0.2s" }} />
                    </div>
                  </div>
                )}
                {updateInfo?.release_notes && (
                  <pre style={{ marginTop: 10, padding: 10, borderRadius: 8, background: "var(--ds-bg-code)", fontSize: 11.5, color: "var(--ds-text-muted)", whiteSpace: "pre-wrap", maxHeight: 140, overflowY: "auto" }}>
                    {updateInfo.release_notes}
                  </pre>
                )}
                <div className="field" style={{ marginTop: 10 }}>
                  <label>URL do Feed de Releases (GitHub API ou Servidor Próprio)</label>
                  <input
                    className="input"
                    value={cfg.update_feed_url ?? "https://api.github.com/repos/wagnerglorenz/DeckStudio/releases/latest"}
                    onChange={(e) => applyDraft({ ...cfg, update_feed_url: e.target.value })}
                  />
                </div>
              </Card>

              <Card
                title="Privacidade, Diagnóstico & Transparência"
                action={
                  <StatusPill dot="green" accent="var(--ds-semantic-success)">
                    100% Transparente
                  </StatusPill>
                }
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <p style={{ fontSize: 12.5, color: "var(--ds-text-secondary)", lineHeight: 1.55, margin: 0 }}>
                    O <strong>DeckStudio</strong> é um projeto 100% gratuito e de código aberto. Nenhuma informação pessoal é coletada em segundo plano. Ao usar a análise de compatibilidade ou encaminhar logs de erro na aba <strong>Configurações</strong>, você envia apenas dados técnicos de melhoria (versão do app, modelo USB/HID do Stream Deck e logs técnicos).
                  </p>
                  <div style={{ fontSize: 12, color: "var(--ds-text-muted)", lineHeight: 1.55 }}>
                    <strong>O que é bloqueado automaticamente antes de qualquer envio:</strong> endereço residencial, <strong>CEP</strong>, cidade, coordenadas (latitude/longitude), IPs domésticos, tokens de Casa Inteligente, senhas do OBS e o seu nome de usuário do Windows.
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <Button
                      onClick={async () => {
                        if (!aboutPreviewOpen) {
                          try {
                            const b = await api.buildDiagnosticBundle({
                              report_kind: "feedback",
                              user_message: "",
                              user_contact: "",
                              device_label: "",
                            });
                            setDiagPreview(b);
                          } catch (e) {
                            notify(`Erro ao carregar prévia: ${String(e)}`);
                            return;
                          }
                        }
                        setAboutPreviewOpen((v) => !v);
                      }}
                    >
                      {aboutPreviewOpen ? "Ocultar Prévia dos Dados" : "Ver Exatamente o que é Enviado nos Logs"}
                    </Button>
                    <Button onClick={() => setTab("health")}>
                      Ir para Análise &amp; Envio em Configurações
                    </Button>
                  </div>
                  {aboutPreviewOpen && diagPreview && (
                    <pre
                      style={{
                        background: "#070B12",
                        border: "1px solid #1E293B",
                        borderRadius: 8,
                        padding: 10,
                        fontSize: 11,
                        color: "#94A3B8",
                        maxHeight: 220,
                        overflowY: "auto",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {JSON.stringify(diagPreview, null, 2)}
                    </pre>
                  )}
                </div>
              </Card>

              <div className="grid-2">
                <Card title="Compatibilidade de Hardware">
                  <p style={{ fontSize: 12.5, color: "var(--ds-text-muted)", lineHeight: 1.55 }}>
                    Compatível com o protocolo HID vendor-defined (<code>usage_page &gt;= 0xFF00</code>, pacotes 512 bytes) utilizado no hardware de mesa com teclas LCD.
                  </p>
                  <table className="compat-table">
                    <thead>
                      <tr>
                        <th>Modelo / Família</th>
                        <th>VID : PID</th>
                        <th>Layout / Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><strong>AJAZZ AKP153E</strong></td>
                        <td><code>0300:1010</code></td>
                        <td><StatusPill dot="green">Testado &amp; Verificado (5×3 + faixa 3×1)</StatusPill></td>
                      </tr>
                      <tr>
                        <td>AJAZZ AKP153</td>
                        <td><code>5548:6674</code></td>
                        <td><StatusPill dot="cyan">OEM Mirabox 15+3 (Candidato)</StatusPill></td>
                      </tr>
                      <tr>
                        <td>AJAZZ AKP153E / AKP153R (Rev.)</td>
                        <td><code>0300:1020 / 3010 / 3011</code></td>
                        <td><StatusPill dot="cyan">Revisões irmãs (Candidato)</StatusPill></td>
                      </tr>
                      <tr>
                        <td>Mirabox HSV293S / HSV293SV3</td>
                        <td><code>5548:6670 · 6603:1014 / 1005</code></td>
                        <td><StatusPill dot="cyan">Plataforma base 15+3 (Candidato)</StatusPill></td>
                      </tr>
                      <tr>
                        <td>Rebadges OEM Mirabox (15 teclas)</td>
                        <td><code>Mars Gaming / Soomfon / Womier / RiseMode</code></td>
                        <td><StatusPill dot="cyan">Em análise na doc</StatusPill></td>
                      </tr>
                      <tr>
                        <td>AJAZZ AKP03 / VSDinside N3 · N4</td>
                        <td><code>0300:1001 · 5548:1001 · 6603:1002/1007</code></td>
                        <td><StatusPill dot="gray">Roadmap (Encoders rotativos)</StatusPill></td>
                      </tr>
                    </tbody>
                  </table>
                </Card>

                <Card title="Projeto, Arquitetura &amp; Licença MIT">
                  <div className="row-box">
                    <span>Autor &amp; Mantenedor</span>
                    <strong>Wagner Gadea Lorenz</strong>
                  </div>
                  <div className="row-box">
                    <span>Licença de Uso</span>
                    <strong>MIT (100% Gratuita e Aberta)</strong>
                  </div>
                  <div className="row-box">
                    <span>Arquitetura (Opção 2)</span>
                    <span><code>deck-engine.exe</code> (bandeja) + <code>deck-studio.exe</code> (editor)</span>
                  </div>
                  <div className="row-box">
                    <span>Fontes de Sensores</span>
                    <span>AIDA64 · LibreHWM · HWiNFO64 · Win32 + NVML</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--ds-text-muted)", lineHeight: 1.6, marginTop: 4 }}>
                    Consulte <code>docs/COMPATIBILITY.md</code>, <code>docs/DESIGN_SYSTEM.md</code>, <code>docs/EVOLUTION.md</code> e os 10 diagramas Archify em <code>docs/archify/</code> antes de qualquer modificação. Projeto comunitário independente, sem afiliação oficial com AJAZZ ou Mirabox.
                  </div>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>

      {showPageModal && currentProfile && (
        <div className="modal-backdrop" onClick={() => setShowPageModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 16 }}>Adicionar Página Pré-pronta ou em Branco</strong>
              <Button onClick={() => setShowPageModal(false)}>Fechar</Button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {PAGE_TEMPLATES.map((tpl) => {
                const active = selectedTemplateId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    className="row-box"
                    style={{
                      cursor: "pointer",
                      borderColor: active ? "var(--ds-brand-cyan)" : "var(--ds-border-default)",
                      background: active ? "var(--ds-bg-active)" : "var(--ds-bg-elevated)",
                    }}
                    onClick={() => {
                      setSelectedTemplateId(tpl.id);
                      const base = tpl.defaultSlug;
                      setNewPageSlug(currentProfile.pages[base] ? `${base}-2` : base);
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span className="act-badge" style={{ background: `${tpl.color}22`, color: tpl.color }}>{tpl.badge}</span>
                      <div>
                        <strong style={{ fontSize: 13 }}>{tpl.label}</strong>
                        <div style={{ fontSize: 11.5, color: "var(--ds-text-muted)" }}>{tpl.description}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="field">
              <label>Nome / Identificador da Página (ex.: obs, monitor, apps)</label>
              <input
                className="input"
                value={newPageSlug}
                onChange={(e) => setNewPageSlug(e.target.value.replace(/\s+/g, "-").toLowerCase())}
              />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button onClick={() => setShowPageModal(false)}>Cancelar</Button>
              <Button
                variant="primary"
                onClick={() => {
                  const slug = newPageSlug.trim();
                  if (!slug) return;
                  const tpl = PAGE_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? PAGE_TEMPLATES[0];
                  applyDraft(
                    {
                      ...cfg,
                      profiles: {
                        ...cfg.profiles,
                        [activeProfileId]: {
                          ...currentProfile,
                          pages: { ...currentProfile.pages, [slug]: tpl.buildTiles() },
                        },
                      },
                    },
                    `Página "${slug}" adicionada (clique em Salvar para aplicar)`,
                  );
                  setDraftPageId(slug);
                  setShowPageModal(false);
                }}
              >
                Adicionar Página
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
