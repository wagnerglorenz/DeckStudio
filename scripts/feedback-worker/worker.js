export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (request.method !== "POST") {
      return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
    }

    const raw = await request.text();
    if (!raw || raw.length > 65536) {
      return Response.json({ ok: false, error: "Payload inválido ou acima de 64 KiB" }, { status: 400 });
    }

    let bundle;
    try {
      bundle = JSON.parse(raw);
    } catch {
      return Response.json({ ok: false, error: "JSON inválido" }, { status: 400 });
    }

    const repo = env.GITHUB_REPO || "wagnerglorenz/DeckStudio";
    const token = env.GITHUB_TOKEN;
    if (!token) {
      return Response.json({ ok: false, error: "GITHUB_TOKEN não configurado no Worker" }, { status: 500 });
    }

    const kind = String(bundle.report_kind || "feedback");
    const labelMap = {
      compatibility: "compatibilidade",
      bug_logs: "bug",
      feedback: "feedback",
    };
    const prefixMap = {
      compatibility: "[Compatibilidade]",
      bug_logs: "[Logs/Erro]",
      feedback: "[Recado/Feedback]",
    };

    const label = labelMap[kind] || "feedback";
    const prefix = prefixMap[kind] || "[Feedback]";
    const devices = Array.isArray(bundle?.compatibility?.devices) ? bundle.compatibility.devices : [];
    const primaryDev = devices[0]
      ? `${devices[0].product || "HID"} (${devices[0].vid_hex || ""}:${devices[0].pid_hex || ""})`
      : "Nenhum HID detectado";
    const deviceLabel = String(bundle.device_label || "").trim() || primaryDev;
    const version = String(bundle.app_version || "0.6.x");
    const title = `${prefix} DeckStudio v${version} — ${deviceLabel}`.slice(0, 180);

    const devicesMd = devices.length
      ? devices
          .slice(0, 6)
          .map(
            (d) =>
              `- \`${d.vid_hex}:${d.pid_hex}\` — ${d.manufacturer || ""} ${d.product || ""} (\`${d.compatibility_tier}\`)`,
          )
          .join("\n")
      : "- Nenhum dispositivo HID vendor-defined detectado";

    const logs = Array.isArray(bundle.sanitized_logs) ? bundle.sanitized_logs.slice(-30).join("\n") : "";
    const health = bundle.health || {};

    const body = [
      "### Relato Automático do Usuário (DeckStudio)",
      `- **Versão:** v${version} (${bundle.os || "windows"}/${bundle.arch || "x86_64"})`,
      `- **Dispositivo informado:** ${deviceLabel}`,
      `- **Contato opcional:** ${bundle.user_contact || "Não informado"}`,
      "",
      "**Mensagem:**",
      bundle.user_message || "(sem mensagem)",
      "",
      "### Dispositivos HID Detectados",
      devicesMd,
      "",
      "### Saúde do Engine",
      `- HID conectado: \`${Boolean(health.device_connected)}\` | RAM: \`${Number(health.engine_rss_mb || 0).toFixed(1)} MB\` | OBS: \`${Boolean(health.obs_connected)}\` | SmartHome: \`${Boolean(health.smart_home_connected)}\``,
      "",
      "### Últimos Logs Sanitizados",
      "```text",
      logs || "(sem logs)",
      "```",
      "",
      "> _Privacidade: nenhum CEP, endereço, cidade, coordenada, IP doméstico, token, senha ou nome de usuário do Windows foi incluído._",
    ].join("\n");

    const ghRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "DeckStudio-Feedback-Worker",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title, body, labels: [label] }),
    });

    if (!ghRes.ok) {
      const errText = await ghRes.text();
      return Response.json(
        { ok: false, error: `GitHub API ${ghRes.status}: ${errText.slice(0, 200)}` },
        { status: 502 },
      );
    }

    const created = await ghRes.json();
    return Response.json(
      { ok: true, issue_number: created.number, issue_url: created.html_url },
      {
        status: 201,
        headers: { "Access-Control-Allow-Origin": "*" },
      },
    );
  },
};
