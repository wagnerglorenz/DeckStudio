# DeckStudio v0.5.0 — Casa Inteligente (Home Assistant / Tuya Local em LAN) & Cenas

- **Automação Residencial Local (`SmartHome`):** integração com Home Assistant na rede local (ex.: Jetson Nano `http://192.168.0.166:8123` usando `tuya_local` sem depender de internet).
- **Botões Individuais & Cenas / Modos:** controle luzes e tomadas individuais (`Alternar` / `Ligar` / `Desligar`) com estado ao vivo no LCD (`LIGADA` / `%` / `OFF`) ou monte **Cenas/Modos** direto no DeckStudio (ex.: *"Jogar"* ligando LEDs e desligando luz do teto em 1 clique).
- **Filtro de Ambiente & Favoritos:** selecione apenas os dispositivos do Escritório (`★`) na aba **Saúde** para aparecerem no topo do editor, ocultando entidades `*_nuvem` e diagnósticas.
- **Webhooks LAN (`allow_lan`):** suporte opcional a chamadas HTTP em rede local mantendo proteção contra porta interna `:19876` e metadata cloud.
