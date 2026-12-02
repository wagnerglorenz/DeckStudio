//! Cliente genérico de Automação Residencial (Home Assistant REST API local — compatível com Tuya Local, Google Home, Zigbee, Matter).

use deck_core::{SmartHomeConfig, SmartHomeEntityInfo, SmartHomeSceneTarget, SmartHomeStatusResponse};
use futures_util::future::join_all;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::{Arc, RwLock};
use std::time::Duration;
use tokio::sync::Notify;

const CONTROLLABLE_DOMAINS: &[&str] = &[
    "light",
    "switch",
    "scene",
    "script",
    "input_boolean",
    "fan",
    "climate",
];

#[derive(Debug, Clone, Default)]
pub struct SmartHomeState {
    pub connected: bool,
    pub provider: String,
    pub last_error: Option<String>,
    pub entities: Vec<SmartHomeEntityInfo>,
    pub by_id: HashMap<String, SmartHomeEntityInfo>,
}

pub struct SmartHomeClient {
    pub cfg: Arc<RwLock<SmartHomeConfig>>,
    pub state: Arc<RwLock<SmartHomeState>>,
    pub refresh_notify: Arc<Notify>,
    redraw_notify: Arc<Notify>,
    on_log: Arc<dyn Fn(String) + Send + Sync>,
}

impl SmartHomeClient {
    pub fn start(
        cfg: Arc<RwLock<SmartHomeConfig>>,
        redraw_notify: Arc<Notify>,
        on_log: Arc<dyn Fn(String) + Send + Sync>,
    ) -> Arc<Self> {
        let client = Arc::new(Self {
            cfg,
            state: Arc::new(RwLock::new(SmartHomeState::default())),
            refresh_notify: Arc::new(Notify::new()),
            redraw_notify,
            on_log,
        });

        let weak = Arc::clone(&client);
        tokio::spawn(async move {
            loop {
                let c = weak.cfg.read().map(|g| g.clone()).unwrap_or_default();
                if c.enabled && !c.url.trim().is_empty() {
                    let _ = weak.refresh_now().await;
                } else if let Ok(mut st) = weak.state.write() {
                    st.connected = false;
                    st.last_error = None;
                    st.entities.clear();
                    st.by_id.clear();
                }

                tokio::select! {
                    _ = tokio::time::sleep(Duration::from_secs(6)) => {}
                    _ = weak.refresh_notify.notified() => {}
                }
            }
        });

        client
    }

    pub fn is_connected(&self) -> bool {
        self.state.read().map(|s| s.connected).unwrap_or(false)
    }

    pub fn force_refresh(&self) {
        self.refresh_notify.notify_one();
    }

    pub fn snapshot_status(&self) -> SmartHomeStatusResponse {
        let st = self.state.read().map(|g| g.clone()).unwrap_or_default();
        SmartHomeStatusResponse {
            connected: st.connected,
            provider: if st.provider.is_empty() {
                "home_assistant".into()
            } else {
                st.provider
            },
            entity_count: st.entities.len(),
            error: st.last_error,
            entities: st.entities,
        }
    }

    pub async fn refresh_now(&self) -> Result<SmartHomeStatusResponse, String> {
        let cfg = self.cfg.read().map(|g| g.clone()).unwrap_or_default();
        if !cfg.enabled {
            return Err("Automação residencial desativada".into());
        }
        let (base, http) = resolve_safe_smarthome_client(&cfg.url).await?;
        let token = resolve_token(&cfg);
        if token.is_empty() {
            let msg = "Token do Home Assistant não configurado".to_string();
            self.set_error(&cfg.provider, msg.clone());
            return Err(msg);
        }

        let url = format!("{base}/api/states");
        let resp = http
            .get(&url)
            .bearer_auth(&token)
            .send()
            .await
            .map_err(|e| format!("Falha de rede: {e}"))?;

        if !resp.status().is_success() {
            let msg = format!("HTTP {} ao consultar {base}/api/states", resp.status());
            self.set_error(&cfg.provider, msg.clone());
            return Err(msg);
        }

        let body: Value = resp
            .json()
            .await
            .map_err(|e| format!("JSON inválido do Home Assistant: {e}"))?;

        let entities = parse_ha_states(&body);
        let mut by_id = HashMap::with_capacity(entities.len());
        for e in &entities {
            by_id.insert(e.entity_id.clone(), e.clone());
        }

        let changed = if let Ok(mut st) = self.state.write() {
            let was_conn = st.connected;
            let prev_len = st.entities.len();
            let diff = !was_conn
                || prev_len != entities.len()
                || entities.iter().any(|e| {
                    st.by_id
                        .get(&e.entity_id)
                        .map(|old| old.state != e.state || old.brightness_pct != e.brightness_pct)
                        .unwrap_or(true)
                });
            st.connected = true;
            st.provider = cfg.provider.clone();
            st.last_error = None;
            st.entities = entities.clone();
            st.by_id = by_id;
            if !was_conn {
                (self.on_log)(format!(
                    "[CASA] Conectado a {base} ({} entidades)",
                    st.entities.len()
                ));
            }
            diff
        } else {
            false
        };

        if changed {
            self.redraw_notify.notify_one();
        }
        Ok(self.snapshot_status())
    }

    fn set_error(&self, provider: &str, err: String) {
        let mut should_redraw = false;
        if let Ok(mut st) = self.state.write() {
            if st.connected {
                (self.on_log)(format!("[CASA] Desconectado: {err}"));
                should_redraw = true;
            }
            st.connected = false;
            st.provider = provider.to_string();
            st.last_error = Some(err);
        }
        if should_redraw {
            self.redraw_notify.notify_one();
        }
    }

    pub async fn execute(
        &self,
        op: &str,
        entity_id: &str,
        brightness_pct: Option<u8>,
        targets: &[SmartHomeSceneTarget],
    ) -> Result<String, String> {
        let cfg = self.cfg.read().map(|g| g.clone()).unwrap_or_default();
        if !cfg.enabled {
            return Err("Integração Casa Inteligente desativada na aba Automações".into());
        }
        let (base, http) = resolve_safe_smarthome_client(&cfg.url).await?;
        let token = resolve_token(&cfg);
        if token.is_empty() {
            return Err("Token do Home Assistant não configurado".into());
        }

        if op == "scene" {
            if targets.is_empty() {
                return Err("Cena sem dispositivos configurados".into());
            }
            let futs = targets.iter().filter(|t| !t.entity_id.trim().is_empty()).map(|t| {
                let c = http.clone();
                let b = base.clone();
                let tok = token.clone();
                let target = t.clone();
                async move {
                    let act_op = match target.state.as_str() {
                        "on" => "turn_on",
                        "off" => "turn_off",
                        _ => "toggle",
                    };
                    call_ha_service(&c, &b, &tok, act_op, &target.entity_id, target.brightness_pct).await
                }
            });
            let results = join_all(futs).await;
            let total = results.len();
            let ok_count = results.iter().filter(|r| r.is_ok()).count();
            let first_err = results.into_iter().find_map(Result::err);
            let _ = self.refresh_now().await;
            if ok_count == 0 {
                return Err(first_err.unwrap_or_else(|| "Falha ao executar cena".into()));
            }
            return Ok(format!("Cena executada ({ok_count}/{total} dispositivos)"));
        }

        if entity_id.trim().is_empty() {
            return Err("Entidade não selecionada".into());
        }
        call_ha_service(&http, &base, &token, op, entity_id, brightness_pct).await?;
        let _ = self.refresh_now().await;
        Ok(format!("{entity_id} -> {op}"))
    }
}

fn resolve_token(cfg: &SmartHomeConfig) -> String {
    let direct = cfg.token.trim();
    if !direct.is_empty() {
        return direct.to_string();
    }
    if !cfg.token_env.trim().is_empty() {
        return std::env::var(cfg.token_env.trim()).unwrap_or_default();
    }
    String::new()
}

async fn resolve_safe_smarthome_client(raw: &str) -> Result<(String, reqwest::Client), String> {
    let base = validate_smarthome_base_url(raw)?;
    let parsed = reqwest::Url::parse(&base).map_err(|_| "URL do Home Assistant inválida".to_string())?;
    let host = parsed
        .host_str()
        .ok_or_else(|| "Host ausente na URL".to_string())?
        .trim_matches(['[', ']'])
        .to_string();
    let port = parsed.port_or_known_default().unwrap_or(80);

    let mut builder = reqwest::Client::builder()
        .timeout(Duration::from_secs(4))
        .redirect(reqwest::redirect::Policy::none());

    if let Ok(ip) = host.parse::<std::net::IpAddr>() {
        if crate::actions::is_metadata_or_internal_ipc(ip, port) {
            return Err("Endereço interno ou metadata bloqueado".into());
        }
    } else {
        let resolved: Vec<std::net::SocketAddr> = tokio::net::lookup_host((host.as_str(), port))
            .await
            .map_err(|e| format!("Falha ao resolver DNS de {host}: {e}"))?
            .collect();
        if resolved.is_empty()
            || resolved
                .iter()
                .any(|sa| crate::actions::is_metadata_or_internal_ipc(sa.ip(), port))
        {
            return Err("Host resolve para endereço interno ou metadata bloqueado".into());
        }
        if let Some(&first_addr) = resolved.first() {
            builder = builder.resolve(&host, first_addr);
        }
    }

    let client = builder.build().map_err(|e| e.to_string())?;
    Ok((base, client))
}

/// Valida URL do servidor de automação (permite LAN privada como `192.168.0.166:8123`,
/// mas bloqueia credenciais na URL, porta IPC própria `:19876` e metadata cloud `169.254.169.254`).
pub fn validate_smarthome_base_url(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim().trim_end_matches('/');
    let parsed = reqwest::Url::parse(trimmed).map_err(|_| "URL do Home Assistant inválida".to_string())?;
    if !matches!(parsed.scheme(), "http" | "https")
        || !parsed.username().is_empty()
        || parsed.password().is_some()
    {
        return Err("URL deve usar http:// ou https:// sem credenciais embutidas".into());
    }
    let host = parsed
        .host_str()
        .ok_or_else(|| "Host ausente na URL".to_string())?
        .trim_matches(['[', ']'])
        .to_ascii_lowercase();
    let port = parsed.port_or_known_default().unwrap_or(80);
    if (host == "localhost" || host.ends_with(".localhost")) && port == 19876 {
        return Err("Porta interna do DeckStudio bloqueada".into());
    }
    if let Ok(ip) = host.parse::<std::net::IpAddr>() {
        if crate::actions::is_metadata_or_internal_ipc(ip, port) {
            return Err("Endereço interno ou metadata bloqueado".into());
        }
    }
    Ok(trimmed.to_string())
}

pub fn resolve_ha_service(op: &str, entity_id: &str) -> (&'static str, &'static str) {
    let domain = entity_id.split('.').next().unwrap_or("homeassistant");
    if matches!(domain, "scene" | "script") {
        return match domain {
            "scene" => ("scene", "turn_on"),
            _ => ("script", "turn_on"),
        };
    }
    let svc_domain = match domain {
        "light" => "light",
        "switch" => "switch",
        "input_boolean" => "input_boolean",
        "fan" => "fan",
        "climate" => "climate",
        _ => "homeassistant",
    };
    let svc_name = match op {
        "turn_on" | "on" => "turn_on",
        "turn_off" | "off" => "turn_off",
        _ => "toggle",
    };
    (svc_domain, svc_name)
}

async fn call_ha_service(
    http: &reqwest::Client,
    base: &str,
    token: &str,
    op: &str,
    entity_id: &str,
    brightness_pct: Option<u8>,
) -> Result<(), String> {
    let (domain, service) = resolve_ha_service(op, entity_id);
    let url = format!("{base}/api/services/{domain}/{service}");
    let mut payload = json!({ "entity_id": entity_id });
    if domain == "light" && service == "turn_on" {
        if let Some(pct) = brightness_pct {
            payload["brightness_pct"] = json!(pct.clamp(1, 100));
        }
    }
    let resp = http
        .post(&url)
        .bearer_auth(token)
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("Erro ao chamar {domain}/{service}: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("HTTP {} em {domain}/{service}", resp.status()));
    }
    Ok(())
}

pub fn parse_ha_states(body: &Value) -> Vec<SmartHomeEntityInfo> {
    let Some(arr) = body.as_array() else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for item in arr {
        let Some(entity_id) = item.get("entity_id").and_then(|v| v.as_str()) else {
            continue;
        };
        let domain = entity_id.split('.').next().unwrap_or("");
        if !CONTROLLABLE_DOMAINS.contains(&domain) {
            continue;
        }
        let state = item
            .get("state")
            .and_then(|v| v.as_str())
            .unwrap_or("unknown")
            .to_string();
        let attrs = item.get("attributes");
        let name = attrs
            .and_then(|a| a.get("friendly_name"))
            .and_then(|v| v.as_str())
            .filter(|s| !s.trim().is_empty())
            .unwrap_or(entity_id)
            .trim()
            .to_string();
        let brightness_pct = attrs
            .and_then(|a| a.get("brightness"))
            .and_then(|v| v.as_f64())
            .map(|b| ((b / 255.0) * 100.0).round().clamp(0.0, 100.0) as u8);

        out.push(SmartHomeEntityInfo {
            entity_id: entity_id.to_string(),
            name,
            domain: domain.to_string(),
            state,
            brightness_pct,
        });
    }
    out.sort_by(|a, b| {
        let a_nuvem = a.entity_id.ends_with("_nuvem");
        let b_nuvem = b.entity_id.ends_with("_nuvem");
        a_nuvem
            .cmp(&b_nuvem)
            .then_with(|| a.domain.cmp(&b.domain))
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_lan_urls_and_blocks_internal_ipc_or_metadata() {
        assert_eq!(
            validate_smarthome_base_url("http://192.168.0.166:8123/").unwrap(),
            "http://192.168.0.166:8123"
        );
        assert!(validate_smarthome_base_url("http://127.0.0.1:19876").is_err());
        assert!(validate_smarthome_base_url("http://127.0.0.2:19876").is_err());
        assert!(validate_smarthome_base_url("http://0.0.0.0:19876").is_err());
        assert!(validate_smarthome_base_url("http://[::ffff:127.0.0.1]:19876").is_err());
        assert!(validate_smarthome_base_url("http://169.254.169.254/latest").is_err());
        assert!(validate_smarthome_base_url("http://[::ffff:169.254.169.254]/latest").is_err());
        assert!(validate_smarthome_base_url("http://user:pass@192.168.0.166:8123").is_err());
    }

    #[test]
    fn parses_ha_states_and_resolves_services() {
        let payload = json!([
            {
                "entity_id": "light.luz_teto_pc",
                "state": "on",
                "attributes": { "friendly_name": "Luz teto pc", "brightness": 128 }
            },
            {
                "entity_id": "switch.luz_mesa_pc_tomada_1",
                "state": "off",
                "attributes": { "friendly_name": "Luz mesa PC" }
            },
            {
                "entity_id": "sensor.cpu_temp",
                "state": "45",
                "attributes": { "friendly_name": "CPU" }
            }
        ]);
        let parsed = parse_ha_states(&payload);
        assert_eq!(parsed.len(), 2);
        assert_eq!(parsed[0].entity_id, "light.luz_teto_pc");
        assert_eq!(parsed[0].brightness_pct, Some(50));
        assert_eq!(resolve_ha_service("turn_off", "light.luz_teto_pc"), ("light", "turn_off"));
        assert_eq!(resolve_ha_service("toggle", "switch.luz_mesa_pc_tomada_1"), ("switch", "toggle"));
        assert_eq!(resolve_ha_service("toggle", "scene.jogar"), ("scene", "turn_on"));
    }
}
