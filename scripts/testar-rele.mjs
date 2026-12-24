/**
 * Alterna o relé algumas vezes para você ouvir o clique.
 *
 * Serve para separar problema de software de problema de montagem: se clicar,
 * o ESP32 e o pino estão certos e o que falta está na fiação de potência.
 *
 *   node scripts/testar-rele.mjs        6 trocas, 1,5 s entre elas
 *   node scripts/testar-rele.mjs 10 2   10 trocas, 2 s entre elas
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import mqtt from "../web/node_modules/mqtt/build/index.js";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

function lerEnv(arquivo) {
  const env = {};
  try {
    for (const linha of readFileSync(join(raiz, arquivo), "utf8").split("\n")) {
      const m = linha.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2];
    }
  } catch {
    // arquivo ausente: seguimos com o que houver
  }
  return env;
}

const env = { ...lerEnv("web/.env.local") };
const URL = env.NEXT_PUBLIC_MQTT_URL;
const USUARIO = env.NEXT_PUBLIC_MQTT_USER;
const SENHA = env.NEXT_PUBLIC_MQTT_PASS;

// O namespace sai do secrets do firmware, que é a fonte da verdade.
const secrets = readFileSync(join(raiz, "firmware/luz-completo/secrets-completo.h"), "utf8");
const BASE = secrets.match(/#define\s+MQTT_BASE\s+"([^"]+)"/)?.[1];

if (!URL || !BASE) {
  console.error("faltou NEXT_PUBLIC_MQTT_URL em web/.env.local ou MQTT_BASE no secrets");
  process.exit(1);
}

const trocas = Number(process.argv[2] ?? 6);
const intervalo = Number(process.argv[3] ?? 1.5) * 1000;

console.log(`\nEscute o rele. Ele deve dar um clique seco a cada troca.`);
console.log(`${trocas} trocas, ${intervalo / 1000}s entre elas.\n`);

const c = mqtt.connect(URL, {
  username: USUARIO,
  password: SENHA,
  reconnectPeriod: 0,
  connectTimeout: 10000,
});

c.on("error", (e) => {
  console.error(`erro no broker: ${e.message}`);
  process.exit(1);
});

c.on("connect", () => {
  let i = 0;
  const timer = setInterval(() => {
    if (i >= trocas) {
      clearInterval(timer);
      console.log("\nOuviu os cliques?");
      console.log("  sim  -> o ESP32 e o pino estao certos, o problema esta na fiacao de 12V");
      console.log("  nao  -> confira IN1 no GPIO26, VCC em 5V, GND comum e o jumper JD-VCC");
      setTimeout(() => {
        c.end(true);
        process.exit(0);
      }, 600);
      return;
    }
    const acao = i % 2 === 0 ? "ligar" : "desligar";
    c.publish(`${BASE}/comando`, acao, { qos: 1 });
    console.log(`  ${String(i + 1).padStart(2)}. ${acao}`);
    i++;
  }, intervalo);
});
