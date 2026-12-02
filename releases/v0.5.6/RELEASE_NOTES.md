# DeckStudio v0.5.6 — Aba "Automações" (Estilo Alexa) & Segurar 2s para Desligar

## Novidades
- **Nova Aba `Automações`** (entre `Saúde` e `Sobre`): centraliza a conexão Home Assistant / Tuya Local e os dispositivos favoritos, antes na aba `Saúde`.
- **Esquemas & Rotinas de Automação (estilo Alexa)**: crie modos como **Ligar Escritório**, **Jogar**, **Trabalho** ou rotinas customizadas selecionando exatamente quais dispositivos ligam/desligam/alternam em cada esquema e aplique em 1 clique em qualquer tecla.
- **Clique = Ligar & Segurar 2s = Desligar Tudo**: botões de rotina/dispositivo SmartHome agora suportam `long_press_ms` de **2000ms** com disparo imediato ao completar 2 segundos pressionado no Deck, desligando todos os dispositivos da rotina e apagando as cores dos botões.
- **Correção de Estado Visual**: botões e cenas exclusivas de desligamento (`Desligar Tudo` / `turn_off`) permanecem em estado `idle` (`OFF`) e nunca acendem como ativos quando as luzes estão apagadas.
