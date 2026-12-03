# Governança Windows-First & Paridade Contínua Linux

- **Windows é sempre o alvo principal (Tier 1).** Nenhuma alteração para Linux deve alterar caminhos, defaults ou comportamento em tempo de execução no Windows.
- **Base única:** ~85% do código (`deck-core`, `hid_proto.rs`, `device.rs`, `render.rs`, `obs.rs`, `smarthome.rs`, `weather.rs`, `ipc.rs`, React UI) é compartilhado. Toda melhoria nessas áreas beneficia Windows e Linux automaticamente.
- **Contratos de SO sincronizados:** ao adicionar ou alterar qualquer funcionalidade dependente de SO no Windows (`actions.rs`, `audio/`, `sensors/`, `smart_profile.rs`, `platform/`, `updater.rs`, `src-tauri/src/main.rs`), manter a assinatura pública da fachada idêntica e atualizar o backend `#[cfg(target_os = "linux")]` no mesmo commit (ou registrar degradação graciosa explícita).
- **Verificação dupla:** antes de concluir mudanças estruturais, validar `cargo test` no Windows e no Linux (WSL2 com `CARGO_TARGET_DIR=/tmp/deckstudio-linux-target` ou GitHub Actions `ci.yml`).
