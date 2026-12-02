# DeckStudio v0.5.5 — Hardening de Segurança (`/security-audit`)

- **Backup Sanitizado em `Documents`:** token `smart_home.token` agora é redigido em `Documents\DeckStudio\backups\config-latest.json` (e preservado corretamente ao restaurar backups).
- **Anti-SSRF em `SmartHome` & `Webhook allow_lan`:** resolução DNS com pinagem (`ClientBuilder::resolve`) no `SmartHomeClient` e normalização de `::ffff:127.0.0.1` / `::ffff:169.254.169.254` / `0.0.0.0:19876`.
