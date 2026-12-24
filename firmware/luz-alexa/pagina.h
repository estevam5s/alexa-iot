#pragma once
#include <pgmspace.h>

// Página de controle servida pelo próprio ESP32 na raiz (http://luz-esp32.local).
// Os marcadores {{TOKEN}} e {{NOME}} são substituídos no momento do envio.

const char PAGINA_HTML[] PROGMEM = R"rawliteral(
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Controle da fita de LED</title>
<style>
  :root {
    --bg: #f4f4f2;
    --card: #ffffff;
    --linha: #e2e1dd;
    --texto: #1c1c1a;
    --fraco: #6c6b66;
    --ligado: #16a34a;
    --desligado: #9a9994;
    --erro: #b91c1c;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #16161a;
      --card: #1f1f24;
      --linha: #32323a;
      --texto: #ececea;
      --fraco: #9b9aa3;
      --ligado: #22c55e;
      --desligado: #6b6a73;
      --erro: #f87171;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 24px 16px 48px;
    background: var(--bg);
    color: var(--texto);
    font: 16px/1.5 -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }
  .wrap { max-width: 460px; margin: 0 auto; }
  header { margin-bottom: 20px; }
  h1 { font-size: 20px; margin: 0 0 4px; letter-spacing: -0.01em; }
  header p { margin: 0; color: var(--fraco); font-size: 14px; }
  .card {
    background: var(--card);
    border: 1px solid var(--linha);
    border-radius: 10px;
    padding: 20px;
    margin-bottom: 14px;
  }
  .estado { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
  .bolinha {
    width: 12px; height: 12px; border-radius: 50%;
    background: var(--desligado);
    transition: background .18s;
  }
  .bolinha.on { background: var(--ligado); box-shadow: 0 0 0 4px color-mix(in srgb, var(--ligado) 22%, transparent); }
  .rotulo { font-size: 17px; font-weight: 600; }
  button {
    width: 100%;
    padding: 15px;
    font-size: 16px;
    font-weight: 600;
    font-family: inherit;
    color: var(--texto);
    background: var(--card);
    border: 1px solid var(--linha);
    border-radius: 8px;
    cursor: pointer;
    transition: border-color .15s, background .15s;
  }
  button:hover:not(:disabled) { border-color: var(--texto); }
  button:active:not(:disabled) { transform: translateY(1px); }
  button:disabled { opacity: .55; cursor: progress; }
  button.principal {
    background: var(--texto);
    color: var(--card);
    border-color: var(--texto);
    margin-bottom: 10px;
  }
  .dupla { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 8px 16px; font-size: 14px; }
  dt { color: var(--fraco); }
  dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
  .aviso { color: var(--erro); font-size: 14px; margin-top: 12px; min-height: 20px; }
  @media (max-width: 380px) { .dupla { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>{{NOME}}</h1>
    <p>Controle local via Wi-Fi. Por voz, use a Alexa.</p>
  </header>

  <div class="card">
    <div class="estado">
      <span class="bolinha" id="bolinha"></span>
      <span class="rotulo" id="rotulo">Consultando...</span>
    </div>
    <button class="principal" id="alternar" disabled>Alternar</button>
    <div class="dupla">
      <button id="ligar" disabled>Ligar</button>
      <button id="desligar" disabled>Desligar</button>
    </div>
    <p class="aviso" id="aviso"></p>
  </div>

  <div class="card">
    <dl>
      <dt>Endereco IP</dt><dd id="ip">-</dd>
      <dt>Rede</dt><dd id="rede">-</dd>
      <dt>Sinal</dt><dd id="rssi">-</dd>
      <dt>Ativo ha</dt><dd id="uptime">-</dd>
      <dt>Memoria livre</dt><dd id="heap">-</dd>
    </dl>
  </div>
</div>

<script>
const TOKEN = "{{TOKEN}}";
const el = id => document.getElementById(id);
const botoes = ["alternar", "ligar", "desligar"].map(el);

function travar(v) { botoes.forEach(b => b.disabled = v); }

function pintar(d) {
  el("bolinha").classList.toggle("on", d.ligada);
  el("rotulo").textContent = d.ligada ? "Ligada" : "Desligada";
  el("ip").textContent = d.ip;
  el("rede").textContent = d.rede;
  el("rssi").textContent = d.rssi + " dBm";
  el("heap").textContent = Math.round(d.heap / 1024) + " KB";
  const s = Math.floor(d.uptime / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  el("uptime").textContent = h > 0 ? h + "h " + m + "min" : m + "min " + (s % 60) + "s";
}

async function chamar(rota, metodo = "GET") {
  try {
    const r = await fetch(rota, { method: metodo, headers: { "X-Token": TOKEN } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    pintar(await r.json());
    el("aviso").textContent = "";
  } catch (e) {
    el("aviso").textContent = "Sem resposta do ESP32. Verifique a rede.";
  }
}

async function agir(rota) {
  travar(true);
  await chamar(rota, "POST");
  travar(false);
}

el("alternar").onclick = () => agir("/api/alternar");
el("ligar").onclick = () => agir("/api/ligar");
el("desligar").onclick = () => agir("/api/desligar");

(async () => {
  await chamar("/api/estado");
  travar(false);
  setInterval(() => chamar("/api/estado"), 5000);
})();
</script>
</body>
</html>
)rawliteral";
