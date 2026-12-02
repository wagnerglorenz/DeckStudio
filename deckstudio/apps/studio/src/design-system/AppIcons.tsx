import React from "react";

export interface IconCatalogEntry {
  id: string;
  label: string;
  category: "apps" | "obs" | "media" | "smarthome";
  color: string;
}

export const ICON_CATALOG: IconCatalogEntry[] = [
  // Apps Populares
  { id: "obs", label: "OBS Studio", category: "apps", color: "#38BDF8" },
  { id: "antigravity", label: "Antigravity", category: "apps", color: "#38BDF8" },
  { id: "claude_code", label: "Claude Code", category: "apps", color: "#D97757" },
  { id: "nvidia_broadcast", label: "NVIDIA Broadcast", category: "apps", color: "#76B900" },
  { id: "paseo", label: "Paseo", category: "apps", color: "#22D3EE" },
  { id: "aida64", label: "AIDA64", category: "apps", color: "#EF4444" },
  { id: "ea", label: "EA App", category: "apps", color: "#E2E8F0" },
  { id: "discord", label: "Discord", category: "apps", color: "#5865F2" },
  { id: "spotify", label: "Spotify", category: "apps", color: "#1DB954" },
  { id: "chrome", label: "Chrome", category: "apps", color: "#4285F4" },
  { id: "edge", label: "Edge", category: "apps", color: "#0EA5E9" },
  { id: "vscode", label: "VS Code", category: "apps", color: "#007ACC" },
  { id: "steam", label: "Steam", category: "apps", color: "#66C0F4" },
  { id: "twitch", label: "Twitch", category: "apps", color: "#9146FF" },
  { id: "youtube", label: "YouTube", category: "apps", color: "#EF4444" },
  { id: "nvidia", label: "NVIDIA", category: "apps", color: "#76B900" },
  { id: "terminal", label: "Terminal", category: "apps", color: "#22D3EE" },
  { id: "powershell", label: "PowerShell", category: "apps", color: "#60A5FA" },
  { id: "cursor", label: "Cursor / IDE", category: "apps", color: "#22D3EE" },
  { id: "docker", label: "Docker", category: "apps", color: "#38BDF8" },
  { id: "git", label: "Git", category: "apps", color: "#F97316" },
  { id: "notion", label: "Notion", category: "apps", color: "#E2E8F0" },
  { id: "slack", label: "Slack / Chat", category: "apps", color: "#38BDF8" },
  { id: "teams", label: "Teams", category: "apps", color: "#6366F1" },
  { id: "zoom", label: "Zoom", category: "apps", color: "#3B82F6" },
  { id: "epic", label: "Epic Games", category: "apps", color: "#E2E8F0" },
  { id: "battlenet", label: "Battle.net", category: "apps", color: "#38BDF8" },
  { id: "firefox", label: "Firefox", category: "apps", color: "#F97316" },
  { id: "brave", label: "Brave", category: "apps", color: "#FB923C" },
  { id: "photoshop", label: "Photoshop", category: "apps", color: "#38BDF8" },
  { id: "premiere", label: "Premiere", category: "apps", color: "#A855F7" },
  { id: "davinci", label: "DaVinci", category: "apps", color: "#F59E0B" },
  { id: "blender", label: "Blender", category: "apps", color: "#F97316" },
  { id: "vlc", label: "VLC", category: "apps", color: "#F97316" },
  { id: "explorer", label: "Pastas", category: "apps", color: "#FBBF24" },
  // OBS & Gravação
  { id: "record", label: "Gravar", category: "obs", color: "#EF4444" },
  { id: "pause", label: "Pausar", category: "obs", color: "#EAB308" },
  { id: "studio", label: "Cena", category: "obs", color: "#38BDF8" },
  { id: "game_cam", label: "Jogo+Cam", category: "obs", color: "#38BDF8" },
  { id: "split", label: "Split", category: "obs", color: "#38BDF8" },
  { id: "focus", label: "Foco", category: "obs", color: "#38BDF8" },
  { id: "multi", label: "Multi", category: "obs", color: "#A855F7" },
  { id: "cam4k", label: "Cam 4K", category: "obs", color: "#38BDF8" },
  { id: "track", label: "Track", category: "obs", color: "#38BDF8" },
  // Mídia & Sistema
  { id: "audio", label: "Áudio", category: "media", color: "#38BDF8" },
  { id: "volume_up", label: "Vol +", category: "media", color: "#22D3EE" },
  { id: "volume_down", label: "Vol -", category: "media", color: "#22D3EE" },
  { id: "mute_all", label: "Mutar Tudo", category: "media", color: "#EF4444" },
  { id: "audio_switch", label: "Trocar Saída", category: "media", color: "#38BDF8" },
  { id: "mic", label: "Mic", category: "media", color: "#22C55E" },
  { id: "play", label: "Play/Pause", category: "media", color: "#22D3EE" },
  { id: "next", label: "Próxima", category: "media", color: "#22D3EE" },
  { id: "prev", label: "Anterior", category: "media", color: "#22D3EE" },
  { id: "cpu", label: "CPU", category: "media", color: "#22D3EE" },
  { id: "gpu", label: "GPU", category: "media", color: "#22C55E" },
  { id: "ram", label: "RAM", category: "media", color: "#EAB308" },
  { id: "fan", label: "Fan", category: "media", color: "#38BDF8" },
  { id: "lock_pc", label: "Bloquear PC", category: "media", color: "#F59E0B" },
  { id: "screenshot", label: "Print", category: "media", color: "#22D3EE" },
  { id: "clipboard", label: "Clipboard", category: "media", color: "#94A3B8" },
  { id: "stopwatch", label: "Cronômetro", category: "media", color: "#F59E0B" },
  { id: "web", label: "Web / URL", category: "media", color: "#38BDF8" },
  { id: "lightbulb", label: "Luz / Casa", category: "smarthome", color: "#FBBF24" },
  { id: "lamp_all", label: "Ligar Tudo", category: "smarthome", color: "#FBBF24" },
  { id: "lamp_gaming", label: "Jogar (RGB)", category: "smarthome", color: "#A855F7" },
  { id: "lamp_focus", label: "Foco / Trabalho", category: "smarthome", color: "#38BDF8" },
  { id: "lamp_desk", label: "Mesa PC", category: "smarthome", color: "#22D3EE" },
  { id: "lamp_furniture", label: "Móvel / Rack", category: "smarthome", color: "#F59E0B" },
  { id: "lamp_ceiling", label: "Teto PC", category: "smarthome", color: "#FDE047" },
  { id: "lamp_tv", label: "Luz TV", category: "smarthome", color: "#60A5FA" },
  { id: "lamp_strip", label: "LED Parede", category: "smarthome", color: "#EC4899" },
  { id: "lamp_floor", label: "LED Chão", category: "smarthome", color: "#22D3EE" },
  { id: "lamp_corner", label: "Luz Canto", category: "smarthome", color: "#FBBF24" },
  { id: "lamp_sofa", label: "Luz Sofá", category: "smarthome", color: "#FB923C" },
  { id: "lamp_vinyl", label: "Toca-Disco", category: "smarthome", color: "#F472B6" },
  { id: "ac_unit", label: "Ar-Cond.", category: "smarthome", color: "#38BDF8" },
  { id: "lamp_living", label: "Luz Sala", category: "smarthome", color: "#FBBF24" },
  { id: "lamp_bedroom", label: "Luz Quarto", category: "smarthome", color: "#C084FC" },
  { id: "lamp_balcony", label: "Sacada / Ext.", category: "smarthome", color: "#34D399" },
  { id: "lamp_garage", label: "Luz Carro", category: "smarthome", color: "#F87171" },
  { id: "lamp_pets", label: "Pets / Alim.", category: "smarthome", color: "#F59E0B" },
  { id: "smart_plug", label: "Tomada", category: "smarthome", color: "#22C55E" },
  { id: "robot_vacuum", label: "Robô Sukuna", category: "smarthome", color: "#22D3EE" },
  { id: "smart_tv", label: "Smart TV", category: "smarthome", color: "#60A5FA" },
  { id: "theme", label: "Tema", category: "media", color: "#A855F7" },
  { id: "folder", label: "Pasta", category: "media", color: "#F59E0B" },
  { id: "nav_prev", label: "Voltar (<)", category: "media", color: "#22C55E" },
  { id: "nav_next", label: "Avançar (>)", category: "media", color: "#22C55E" },
  { id: "logo", label: "Logo", category: "media", color: "#94A3B8" },
];

export function AppLogoIcon({ name, size = 20 }: { name?: string | null; size?: number }) {
  const s = size;
  switch (name) {
    case "obs":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="OBS Studio">
          <circle cx="12" cy="12" r="10.5" fill="#0B0E14" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M12 4.5a4.5 4.5 0 0 1 3.9 6.75" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18.5 15.75a4.5 4.5 0 0 1-7.8 0" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M5.5 15.75a4.5 4.5 0 0 1 3.9-6.75" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "discord":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Discord">
          <rect x="2" y="2" width="20" height="20" rx="6" fill="#5865F2" />
          <rect x="5" y="7" width="14" height="9.5" rx="4.5" fill="#FFFFFF" />
          <circle cx="9.5" cy="11.5" r="1.6" fill="#5865F2" />
          <circle cx="14.5" cy="11.5" r="1.6" fill="#5865F2" />
        </svg>
      );
    case "spotify":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Spotify">
          <circle cx="12" cy="12" r="10.5" fill="#1DB954" />
          <path d="M7 9.5c3.5-1 7.2-.7 10.2 1" stroke="#09130D" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M7.8 12.6c2.9-.8 5.9-.5 8.4.8" stroke="#09130D" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M8.6 15.5c2.2-.6 4.5-.4 6.5.6" stroke="#09130D" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "chrome":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Chrome">
          <circle cx="12" cy="12" r="10" fill="#FFFFFF" />
          <path d="M12 2a10 10 0 0 1 8.66 5H12z" fill="#EA4335" />
          <path d="M3.34 7A10 10 0 0 1 12 2v5H7.67z" fill="#EA4335" />
          <path d="M20.66 7A10 10 0 0 1 12 22l4.33-7.5z" fill="#FBBC05" />
          <path d="M12 22A10 10 0 0 1 3.34 7l4.33 7.5z" fill="#34A853" />
          <circle cx="12" cy="12" r="4.8" fill="#FFFFFF" />
          <circle cx="12" cy="12" r="3.6" fill="#4285F4" />
        </svg>
      );
    case "edge":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Edge">
          <circle cx="12" cy="12" r="10" fill="#0C4A6E" />
          <path d="M4.5 14.5C5.5 8.5 11.5 5 17 7.5c2 1 3 3 2.5 5H10.5c-1.5 0-2.5 1-2.5 2.5 0 2.5 3 4 6.5 3.5" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="11.5" cy="13.5" r="2.5" fill="#22C55E" />
        </svg>
      );
    case "vscode":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="VS Code">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#0369A1" />
          <path d="M5.5 9.5L16.5 4.5l3 1.5v12l-3 1.5L5.5 14.5" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16.5 5v14" stroke="#38BDF8" strokeWidth="2.2" />
        </svg>
      );
    case "steam":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Steam">
          <circle cx="12" cy="12" r="10.5" fill="#1B2838" stroke="#66C0F4" strokeWidth="1.4" />
          <circle cx="15" cy="9" r="3" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="9" cy="15.5" r="2.2" fill="#FFFFFF" />
          <path d="M4 12.5l5 3 6-6.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "twitch":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Twitch">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#9146FF" />
          <rect x="5.5" y="5.5" width="13" height="11" rx="2" fill="#FFFFFF" />
          <rect x="9.5" y="8.5" width="1.8" height="4.5" rx="0.6" fill="#9146FF" />
          <rect x="13.2" y="8.5" width="1.8" height="4.5" rx="0.6" fill="#9146FF" />
        </svg>
      );
    case "youtube":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="YouTube">
          <rect x="2" y="4.5" width="20" height="15" rx="4.5" fill="#DC2626" />
          <path d="M10 8.5l6 3.5-6 3.5z" fill="#FFFFFF" />
        </svg>
      );
    case "nvidia":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="NVIDIA">
          <rect x="2" y="3.5" width="20" height="17" rx="4" fill="#3F6212" stroke="#84CC16" strokeWidth="1.4" />
          <path d="M6 12c2.5-3.5 7.5-4 11-1-2 3.5-6.5 4.5-11 1z" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="12.5" cy="11.5" r="1.8" fill="#BEF264" />
        </svg>
      );
    case "terminal":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Terminal">
          <rect x="2.5" y="4" width="19" height="16" rx="3.5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
          <path d="M6.5 9l3.5 3-3.5 3M12 15h5" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "explorer":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Explorador">
          <path d="M3 6.5A2 2 0 0 1 5 4.5h4.2l1.8 2H19a2 2 0 0 1 2 2V17.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="#FBBF24" />
        </svg>
      );
    case "nvidia_broadcast":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="NVIDIA Broadcast">
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#76B900" />
          <circle cx="9.5" cy="12" r="2.2" fill="#FFFFFF" />
          <path d="M13 8.5a5 5 0 0 1 0 7" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 6a8.5 8.5 0 0 1 0 12" stroke="#0D1117" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "antigravity":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Antigravity">
          <path d="M12 3L20.5 20H15.8L12 11.8L8.2 20H3.5L12 3Z" fill="#38BDF8" />
          <path d="M4.5 14.5C7.5 18 16.5 18 19.5 14.5" stroke="#A855F7" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="14.5" r="2" fill="#22D3EE" />
        </svg>
      );
    case "claude_code":
    case "claude":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Claude Code">
          <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" stroke="#D97757" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="12" cy="12" r="3" fill="#FDBA74" />
        </svg>
      );
    case "paseo":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Paseo">
          <rect x="3" y="3" width="18" height="18" rx="5" fill="#1E293B" stroke="#22D3EE" strokeWidth="1.8" />
          <path d="M8.5 18V9.5a3.5 3.5 0 1 1 3.5 3.5H8.5" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "aida64":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="AIDA64">
          <rect x="3" y="3" width="18" height="18" rx="4" fill="#DC2626" />
          <path d="M6.5 15.5a5.5 5.5 0 0 1 11 0" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 15.5l3.5-4.5" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "ea":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="EA App">
          <circle cx="12" cy="12" r="9.5" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.6" />
          <text x="12" y="15.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">EA</text>
        </svg>
      );
    case "record":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Gravar">
          <circle cx="12" cy="12" r="8.5" stroke="#EF4444" strokeWidth="2" />
          <circle cx="12" cy="12" r="4.5" fill="#EF4444" />
        </svg>
      );
    case "pause":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Pausar">
          <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="#EAB308" />
          <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="#EAB308" />
        </svg>
      );
    case "mic":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Microfone">
          <rect x="9" y="3.5" width="6" height="10" rx="3" fill="#22C55E" />
          <path d="M6 10.5a6 6 0 0 0 12 0M12 16.5v4M8.5 20.5h7" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "play":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Play/Pause">
          <path d="M5 6.5l8 5.5-8 5.5z" fill="#22D3EE" />
          <rect x="15" y="7" width="2.2" height="10" rx="0.8" fill="#22D3EE" />
          <rect x="18.5" y="7" width="2.2" height="10" rx="0.8" fill="#22D3EE" />
        </svg>
      );
    case "next":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Próxima">
          <path d="M5 6.5l9 5.5-9 5.5z" fill="#22D3EE" />
          <rect x="16" y="6.5" width="2.8" height="11" rx="1" fill="#22D3EE" />
        </svg>
      );
    case "prev":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Anterior">
          <rect x="5.2" y="6.5" width="2.8" height="11" rx="1" fill="#22D3EE" />
          <path d="M19 6.5l-9 5.5 9 5.5z" fill="#22D3EE" />
        </svg>
      );
    case "audio":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Áudio">
          <path d="M4 9.5h4l5-4v13l-5-4H4z" fill="#38BDF8" />
          <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "volume_up":
    case "volume_down":
    case "mute_all":
    case "audio_switch":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label={name}>
          <path d="M4 9.5h4l5-4v13l-5-4H4z" fill={name === "mute_all" ? "#EF4444" : "#22D3EE"} />
          {name === "mute_all" ? (
            <path d="M16 9l5 6M21 9l-5 6" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M16.5 9a4.5 4.5 0 0 1 0 6" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" />
          )}
        </svg>
      );
    case "cursor":
    case "windsurf":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Cursor">
          <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" stroke="#22D3EE" strokeWidth="1.8" fill="#0B1220" />
          <polygon points="9,8 17,12 9,16" fill="#22D3EE" />
        </svg>
      );
    case "docker":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Docker">
          <rect x="4" y="8" width="4" height="3.5" rx="0.6" fill="#38BDF8" />
          <rect x="9" y="8" width="4" height="3.5" rx="0.6" fill="#38BDF8" />
          <rect x="14" y="8" width="4" height="3.5" rx="0.6" fill="#38BDF8" />
          <rect x="9" y="4" width="4" height="3.5" rx="0.6" fill="#38BDF8" />
          <path d="M3 13h17c0 4-3 7-8.5 7S3 17 3 13z" fill="#0EA5E9" />
        </svg>
      );
    case "git":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Git">
          <circle cx="7" cy="6" r="2.5" stroke="#F97316" strokeWidth="1.8" />
          <circle cx="7" cy="18" r="2.5" stroke="#F97316" strokeWidth="1.8" />
          <circle cx="17" cy="10" r="2.5" stroke="#22D3EE" strokeWidth="1.8" />
          <path d="M7 8.5v7M7 14c4 0 6-1.5 8-3" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "powershell":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="PowerShell">
          <rect x="2.5" y="4" width="19" height="16" rx="3" fill="#1D4ED8" stroke="#60A5FA" strokeWidth="1.5" />
          <path d="M7 9l4 3-4 3M12.5 15h4.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "cpu":
    case "gpu":
    case "ram":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label={name}>
          <rect x="6" y="6" width="12" height="12" rx="2" stroke={name === "gpu" ? "#22C55E" : name === "ram" ? "#EAB308" : "#22D3EE"} strokeWidth="1.8" />
          <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill={name === "gpu" ? "#22C55E" : name === "ram" ? "#EAB308" : "#22D3EE"} />
          <path d="M9 3v3M15 3v3M9 18v3M15 18v3" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "lock_pc":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Bloquear">
          <path d="M7 11V8a5 5 0 0 1 10 0v3" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <rect x="5" y="11" width="14" height="10" rx="2.5" fill="#F59E0B" />
        </svg>
      );
    case "stopwatch":
    case "timer":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Cronômetro">
          <circle cx="12" cy="13" r="8" stroke="#F59E0B" strokeWidth="2" />
          <path d="M12 9v4l3 2M9.5 3h5" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "lightbulb":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Luz">
          <circle cx="12" cy="10" r="5.5" stroke="#FBBF24" strokeWidth="2" />
          <rect x="9" y="17" width="6" height="3.5" rx="1" fill="#FBBF24" />
        </svg>
      );
    case "lamp_all":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Ligar Tudo">
          <path d="M12 2.5v2M5.2 5.2l1.4 1.4M18.8 5.2l-1.4 1.4M3 11.5h2M19 11.5h2" stroke="#FDE047" />
          <path d="M9 15.5a4.5 4.5 0 1 1 6 0c-.6.6-1 1.4-1 2.2h-4c0-.8-.4-1.6-1-2.2z" />
          <path d="M10 20.5h4" />
          <circle cx="5.5" cy="17.5" r="1.3" fill="#FBBF24" stroke="none" />
          <circle cx="18.5" cy="17.5" r="1.3" fill="#FBBF24" stroke="none" />
        </svg>
      );
    case "lamp_gaming":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#A855F7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Jogar">
          <path d="M12 2v1.3M8.2 3.4l.9.9M15.8 3.4l-.9.9" stroke="#FDE047" strokeWidth="1.6" />
          <path d="M10.2 8.2a2.4 2.4 0 1 1 3.6 0c-.3.3-.5.7-.5 1.1h-2.6c0-.4-.2-.8-.5-1.1z" stroke="#FDE047" strokeWidth="1.7" />
          <path d="M6.5 12h11a3 3 0 0 1 2.9 2.4l.6 3.2a2 2 0 0 1-3.4 1.7l-1.8-1.8H8.2l-1.8 1.8A2 2 0 0 1 3 17.6l.6-3.2A3 3 0 0 1 6.5 12z" />
          <path d="M6.8 15h2.2M7.9 13.9v2.2" stroke="#22D3EE" strokeWidth="1.7" />
          <circle cx="15.2" cy="14.4" r="0.9" fill="#EC4899" stroke="none" />
          <circle cx="16.8" cy="15.8" r="0.9" fill="#22D3EE" stroke="none" />
        </svg>
      );
    case "lamp_focus":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Foco / Trabalho">
          <path d="M12 2.5v1.5M7.5 4.2l1 1M16.5 4.2l-1 1" stroke="#FDE047" strokeWidth="1.6" />
          <circle cx="7.5" cy="9" r="2.2" />
          <path d="M4 18.5v-2.2a3 3 0 0 1 3-3h1.5l2.5 2.5h2.5" />
          <path d="M13 15.8l2-5.3h5l-1.8 5.3z" />
          <path d="M3 19.5h18" stroke="#94A3B8" />
        </svg>
      );
    case "lamp_desk":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Mesa PC">
          <path d="M6 4.5h12" stroke="#FDE047" strokeWidth="2.5" />
          <rect x="4" y="9" width="16" height="9" rx="1.6" />
          <path d="M9.5 18v2.5M14.5 18v2.5M7.5 20.5h9" />
        </svg>
      );
    case "lamp_furniture":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Móvel">
          <path d="M5 7h14" stroke="#FDE047" strokeWidth="2.4" />
          <rect x="3" y="10" width="18" height="7" rx="1.2" />
          <path d="M9 10v7M15 10v7" />
          <path d="M5.2 13.5h1.6M11.2 13.5h1.6M17.2 13.5h1.6" strokeWidth="1.6" />
          <path d="M5 17l-.8 3M19 17l.8 3" />
        </svg>
      );
    case "lamp_ceiling":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Teto PC">
          <path d="M4 5h16" stroke="#94A3B8" />
          <path d="M7 5a5 5 0 0 0 10 0z" />
          <path d="M12 13v5M8 12.5l-2.5 4.5M16 12.5l2.5 4.5" />
        </svg>
      );
    case "lamp_tv":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Luz TV">
          <rect x="4" y="6" width="16" height="10" rx="1.6" />
          <path d="M9 19h6M12 16v3" />
          <path d="M2.5 8.5v5M21.5 8.5v5M7 3.5h10" stroke="#38BDF8" strokeWidth="1.6" />
        </svg>
      );
    case "lamp_strip":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#EC4899" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-label="LED Parede">
          <path d="M5 18V7a2 2 0 0 1 2-2h11" />
          <circle cx="8" cy="15" r="1.2" fill="#22D3EE" stroke="none" />
          <circle cx="8" cy="10" r="1.2" fill="#A855F7" stroke="none" />
          <circle cx="12" cy="8" r="1.2" fill="#FBBF24" stroke="none" />
          <circle cx="16.5" cy="8" r="1.2" fill="#22C55E" stroke="none" />
        </svg>
      );
    case "lamp_floor":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="LED Chão">
          <path d="M12 4v14" strokeWidth="2.6" />
          <path d="M7.5 20h9" stroke="#94A3B8" strokeWidth="2.2" />
          <path d="M8.5 7.5l-3-1.5M8.5 11.5h-3M15.5 7.5l3-1.5M15.5 11.5h3" stroke="#A855F7" strokeWidth="1.7" />
        </svg>
      );
    case "lamp_corner":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Luz Canto">
          <path d="M8 5h8l2 5.5H6z" />
          <path d="M12 10.5V20M9 20h6" />
        </svg>
      );
    case "lamp_sofa":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#FB923C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Luz Sofá">
          <path d="M12 3v1.5M8 4.8l1 1M16 4.8l-1 1" stroke="#FDE047" strokeWidth="1.6" />
          <path d="M5 13V9.5a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 19 9.5V13" />
          <path d="M3.5 13a1.5 1.5 0 0 1 1.5 1.5V16h14v-1.5a1.5 1.5 0 0 1 3 0V18H2v-3.5A1.5 1.5 0 0 1 3.5 13z" />
        </svg>
      );
    case "lamp_vinyl":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#F472B6" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-label="Toca-Disco">
          <rect x="3" y="4.5" width="18" height="15" rx="2" />
          <circle cx="10.5" cy="12" r="4.5" />
          <circle cx="10.5" cy="12" r="1.4" fill="#FDE047" stroke="none" />
          <path d="M18 7.5v5.5l-2.2 2" stroke="#FDE047" strokeWidth="1.8" />
        </svg>
      );
    case "ac_unit":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Ar-Condicionado">
          <rect x="3.5" y="5" width="17" height="7" rx="1.8" />
          <path d="M6.5 9.5h11" />
          <path d="M7 15c0 1.5-1 2.5-1 4M12 15c0 1.5 0 2.5 0 4M17 15c0 1.5 1 2.5 1 4" stroke="#7DD3FC" />
        </svg>
      );
    case "lamp_living":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Luz Sala">
          <path d="M12 3v4" stroke="#94A3B8" />
          <path d="M6.5 13a5.5 5.5 0 0 1 11 0H6.5z" />
          <path d="M12 15.5v3M8.5 15l-1.5 2.8M15.5 15l1.5 2.8" stroke="#FDE047" />
        </svg>
      );
    case "lamp_bedroom":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#C084FC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Luz Quarto">
          <path d="M3 18v-7a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 9 11v2h10.5a1.5 1.5 0 0 1 1.5 1.5V18" />
          <path d="M3 15.5h18" />
          <path d="M18 4.5a3 3 0 0 0 2.5 4.2 3 3 0 1 1-2.5-4.2z" stroke="#FDE047" strokeWidth="1.6" />
        </svg>
      );
    case "lamp_balcony":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#34D399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Sacada">
          <path d="M4 10l8-6 8 6" />
          <circle cx="12" cy="12" r="2.6" stroke="#FDE047" />
          <path d="M5 19.5h14M7 16.5v3M12 16.5v3M17 16.5v3" stroke="#94A3B8" />
        </svg>
      );
    case "lamp_garage":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#F87171" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-label="Luz Carro">
          <path d="M8 4.5h8" stroke="#FDE047" strokeWidth="2.2" />
          <path d="M5 14l1.8-4.5h10.4L19 14v4.5h-2v-1.2H7v1.2H5z" />
          <circle cx="7.8" cy="14.5" r="1" fill="#FDE047" stroke="none" />
          <circle cx="16.2" cy="14.5" r="1" fill="#FDE047" stroke="none" />
        </svg>
      );
    case "lamp_pets":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="Pets">
          <circle cx="7" cy="9" r="1.4" />
          <circle cx="10.3" cy="6.8" r="1.4" />
          <circle cx="13.7" cy="6.8" r="1.4" />
          <circle cx="17" cy="9" r="1.4" />
          <path d="M8.5 14.2c0-2 1.6-3.2 3.5-3.2s3.5 1.2 3.5 3.2c0 1.6-1.3 2.8-3.5 2.8s-3.5-1.2-3.5-2.8z" />
        </svg>
      );
    case "smart_plug":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Tomada">
          <rect x="5" y="4" width="14" height="16" rx="3" />
          <circle cx="9.5" cy="10.5" r="1.1" fill="#22C55E" stroke="none" />
          <circle cx="14.5" cy="10.5" r="1.1" fill="#22C55E" stroke="none" />
          <path d="M12 14.5v2" stroke="#FDE047" strokeWidth="2.2" />
        </svg>
      );
    case "robot_vacuum":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Robô Aspirador">
          <circle cx="12" cy="12.5" r="7.2" />
          <path d="M6.8 8.2a6.6 6.6 0 0 1 10.4 0" stroke="#94A3B8" strokeWidth="1.6" />
          <circle cx="12" cy="11" r="2.2" stroke="#FDE047" />
          <path d="M5.5 6.5l-2.5-1.5M5 8.2l-2.8-.2" stroke="#38BDF8" strokeWidth="1.6" />
          <path d="M4.5 21h15" stroke="#38BDF8" strokeWidth="1.8" />
        </svg>
      );
    case "smart_tv":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Smart TV">
          <rect x="3" y="5" width="18" height="11.5" rx="1.6" />
          <path d="M8 19.5h8M12 16.5v3" />
          <path d="M9.5 10.5l4-2.3v4.6z" fill="#FFFFFF" stroke="none" />
        </svg>
      );
    case "nav_prev":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Voltar Página">
          <circle cx="12" cy="12" r="8.2" stroke="#22C55E" strokeWidth="1.9" />
          <path d="M13.2 8.2L8.8 12l4.4 3.8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "nav_next":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label="Avançar Página">
          <circle cx="12" cy="12" r="8.2" stroke="#22C55E" strokeWidth="1.9" />
          <path d="M10.8 8.2L15.2 12l-4.4 3.8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-label={name ?? "Ícone"}>
          <rect x="4" y="5" width="16" height="14" rx="3" stroke="#94A3B8" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="2.5" fill="#38BDF8" />
        </svg>
      );
  }
}
