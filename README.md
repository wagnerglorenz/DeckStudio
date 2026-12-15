<p align="center">
  <img src="deckstudio/assets/logo.svg" width="96" height="96" alt="DeckStudio Logo" />
</p>

<h1 align="center">DeckStudio</h1>

<p align="center">
  <strong>Alternativa nativa, ultraleve e 100% gratuita (Licença MIT) para controladores Stream Dock no Windows (plataforma principal) e Linux.</strong><br/>
  Substitui softwares baseados em WebEngine/Electron por um daemon nativo em <b>Rust</b> na bandeja + editor visual em <b>Tauri v2 / React</b> com <b>0 MB de WebView ao fechar</b>.
</p>

<p align="center">
  <a href="https://github.com/wagnerglorenz/DeckStudio/releases/latest"><strong>⬇️ Baixar Instalador (Windows x64 & Linux · v0.7.1)</strong></a> ·
  <a href="https://youtu.be/WEDw6ONbT2o"><strong>▶️ Assistir Vídeo no YouTube</strong></a> ·
  <a href="https://link.amazon/B014hTdAy"><strong>🛒 Comprar AJAZZ AKP153E na Amazon (link de referral)</strong></a>
</p>

## Vídeo de Demonstração (Canal *Tu quer saber mais?*)

<p align="center">
  <a href="https://youtu.be/WEDw6ONbT2o" title="DeckStudio: Criei uma Alternativa Gratuita e Ultra Leve (31 MB RAM) ao App da Ajazz!">
    <img src="https://i.ytimg.com/vi/WEDw6ONbT2o/hqdefault.jpg" alt="DeckStudio: Criei uma Alternativa Gratuita e Ultra Leve (31 MB RAM) ao App da Ajazz!" width="480" />
  </a>
</p>

- **Vídeo:** [DeckStudio: Criei uma Alternativa Gratuita e Ultra Leve (31 MB RAM) ao App da Ajazz!](https://youtu.be/WEDw6ONbT2o) — Canal [@wagnerglorenz](https://www.youtube.com/@wagnerglorenz)
- **Onde comprar o AJAZZ AKP153E:** [Amazon (`https://link.amazon/B014hTdAy`)](https://link.amazon/B014hTdAy) *(**link de referral** — ao comprar por ele, você apoia o canal e o desenvolvimento gratuito do projeto sem custo adicional)*.

---

## Por que usar o DeckStudio?

- **100% Gratuito e Open Source ([MIT License](LICENSE)):** uso livre, sem telemetria fechada, assinatura ou bloatware.
- **Zero perda de pacotes em jogos e streaming:** projetado para eliminar gargalos de DPC/rede causados por processos `QtWebEngineProcess.exe` (~252 MB) no driver Realtek — **0% de perda UDP em 300 Mbps (`iperf3`) e `delta = 0` descartes na NIC**.
- **Consumo mínimo 24/7:** `deck-engine.exe` consome **`~18,5–20,3 MB` WorkingSet (`5,3–7,15 MB` memória privada)** e `0%` CPU idle; o editor `deck-studio.exe` encerra 100% dos processos `msedgewebview2` ao fechar.
- **4 Fontes de Telemetria com Guias em Português e Fallback Automático:**
  1. **AIDA64 Shared Memory** (`AIDA64_SensorValues`) + vigia automática de 45s.
  2. **LibreHardwareMonitor** (`http://127.0.0.1:8085/data.json`, gratuito/open-source, backoff de 30s quando offline).
  3. **HWiNFO64 Shared Memory** (`Global\HWiNFO_SENS_SM2`).
  4. **Windows Nativo + NVIDIA NVML (`nvml.dll`)** sem precisar instalar apps externos (com standby automático do NVML quando outra fonte prioritária já lê GPU).
- **Automação completa:** OBS WebSocket v5 (gravação, pausa, mudo, troca de cenas, status ao vivo), **Casa Inteligente LAN** (Home Assistant / `tuya_local` sem internet, **Rotinas estilo Alexa** na aba *Automação*, **segurar 2s para desligar tudo** e pacote com 21 ícones dedicados), **Áudio WASAPI por dispositivo** (fones e microfones com `%` e `MUDO` no LCD), clima Open-Meteo por CEP, Smart Profiles por `SetWinEventHook` (`0%` polling), Hotkeys Win32, Soundboard, Webhooks (`allow_lan`), Multi-Actions e Tray Reset (Soft/Hard + retorno de suspensão).
- **Diagnóstico & Comunidade GitHub (Privacidade Estrita):** analisador USB/HID integrado em *Configurações* + envio automático de relatos de compatibilidade e logs sanitizados para o GitHub Issues (com trava anti-spam de 3/dia e remoção garantida de CEP, endereço, cidade, coordenadas, IPs, tokens e nome de usuário).

---

## Compatibilidade de Hardware

> Consulte o guia detalhado e o protocolo seguro em **[docs/COMPATIBILITY.md](docs/COMPATIBILITY.md)**.

- **Testado e Verificado em bancada:** **AJAZZ AKP153E** (`VID 0x0300 : PID 0x1010`, protocolo HID 512 bytes, grade 5×3 + faixa lateral 3×1) — [🛒 Comprar na Amazon (link de referral)](https://link.amazon/B014hTdAy) | [▶️ Vídeo no YouTube](https://youtu.be/WEDw6ONbT2o).
- **Modelos Similares (Família OEM Mirabox — Candidatos em análise):**
  - **AJAZZ AKP153** (`5548:6674`) e revisões **AKP153E / AKP153R** (`0300:1020`, `3010`, `3011`)
  - **Mirabox StreamDock HSV293S** (`5548:6670`) e **HSV293SV3 / 293V3** (`6603:1014`, `1005`)
  - Rebadges OEM Mirabox de 15 teclas (**Mars Gaming**, **Soomfon**, **Womier**, **RiseMode**, **Monstargear**)
- **Roadmap Futuro:** modelos com encoders rotativos (**AJAZZ AKP03**, **VSDinside StreamDock N3 / N4**).

---

## Arquitetura, Design System & Documentação

- **Manual Completo do App (Funcionalidades, Ações, Sensores, Clima & Segurança):** [docs/MANUAL.md](docs/MANUAL.md)
- **Design System (`tokens.css` + componentes React):** [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- **Compatibilidade de Hardware & Protocolo HID:** [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md)
- **Histórico & Benchmarks de Evolução:** [docs/EVOLUTION.md](docs/EVOLUTION.md) & [CHANGELOG.md](CHANGELOG.md)
- **Análise de Impacto (Todos os 10 Diagramas Archify):** [docs/archify/README.md](docs/archify/README.md)

## Suporte Linux (`.deb`, `.rpm` e `.AppImage`)

> [!NOTE]
> **Governança Windows-First:** o **Windows** é sempre a plataforma principal (Tier 1) do DeckStudio. O suporte Linux compartilha a mesma base de código (~85% cross-platform) com builds de release automáticos no GitHub Actions a cada tag `v*`, mantendo Windows e Linux sempre na mesma versão.

- **Pacotes prontos na [GitHub Release](https://github.com/wagnerglorenz/DeckStudio/releases/latest):**
  - **`.deb` (Ubuntu / Debian / Pop!_OS / Mint) e `.rpm` (Fedora / Nobara / Bazzite):** instalam automaticamente a regra `udev` em `/etc/udev/rules.d/70-deckstudio.rules` e recarregam o `udevadm` via `postinst.sh` para acesso USB HID sem `root`.
  - **`.AppImage` (universal):** basta instalar a regra `udev` uma única vez (`sudo cp deckstudio/linux/70-deckstudio.rules /etc/udev/rules.d/ && sudo udevadm control --reload-rules && sudo udevadm trigger`).
- **Recursos nativos no Linux:**
  - **Telemetria nativa sem app externo:** CPU % (`/proc/stat`), temperatura da CPU (`/sys/class/hwmon`), RAM (`/proc/meminfo`), rede (`/proc/net/dev`), GPU NVIDIA (`libnvidia-ml.so.1`) e fallback AMD/Intel (`/sys/class/drm`).
  - **Tipografia garantida:** fonte open-source (`DejaVuSans-Bold.ttf`) embutida como fallback no renderizador `tiny-skia` para distros minimalistas.
  - **Áudio & Mídia:** controle de dispositivos e apps via **PipeWire / PulseAudio** (`pactl` com fallback `wpctl` WirePlumber) e mídia nativa via **MPRIS2 D-Bus** (`zbus`, com fallback `playerctl`).
  - **Hotkeys, Suspensão & Smart Profiles:** teclado virtual via `/dev/uinput` (funciona em **X11 e Wayland**) com fallback `xdotool`/`wtype`, bandeja leve via **StatusNotifierItem** (`ksni`, sem GTK3 no daemon), retorno instantâneo de suspensão via `systemd-logind` (`PrepareForSleep`) e Smart Profiles em X11, Hyprland e Sway.
  - **Diagnóstico rápido:** execute `./scripts/sensor-doctor.sh` (ou use o botão **Rodar Sensor Doctor** na aba *Fontes*) para checar `udev`, `hwmon`, NVML, `pactl` e `/dev/uinput`.

---

## Compilação, Testes e Release

```powershell
# Windows: rodar suíte completa (deck-core + deck-engine)
Set-Location deckstudio
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace

# Gerar Release versionado (compila, testa, gera instalador NSIS + SHA256SUMS)
Set-Location ..
.\scripts\release.ps1 -Version "0.7.1"
```

```bash
# Linux: instalar dependência HID e rodar testes
sudo apt-get install -y libudev-dev
cd deckstudio && cargo test --workspace
```

## Rollback para o Software Oficial
Se precisar restaurar a inicialização original, importe [rollback/restore_stream_dock_ajazz.reg](rollback/restore_stream_dock_ajazz.reg). O protótipo original em Python permanece arquivado em [legacy_monitor/](legacy_monitor/) para referência técnica.
