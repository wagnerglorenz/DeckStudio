# DeckStudio v0.4.12 — Bandeja Resiliente & Áudio WASAPI por Dispositivo

- **System Tray Simplificado + Reset Duplo:** removida troca de tema da bandeja; adicionados **Reconectar / Redesenhar** (Soft Reset) e **Reiniciar Engine** (Hard Reset liberando `SingleInstanceGuard` + porta `19876`), além de botões de recuperação na aba **Saúde**.
- **Resiliência USB & Retorno de Suspensão:** `deck-engine` agora sobe na bandeja mesmo sem USB conectado (`Aguardando USB`) e executa *Soft Reset* automaticamente ao retornar de suspensão/hibernação do Windows (`WM_POWERBROADCAST` + Modern Standby).
- **Áudio por Dispositivo (`AudioDevice`):** controle nativo WASAPI individual para fones/caixas (`render`) e microfones (`capture`) com `vol_up`, `vol_down`, `toggle_mute`, `mute_on`, `unmute`, `set_volume` e feedback visual `%` / `MUDO` em tempo real nas teclas do LCD.
