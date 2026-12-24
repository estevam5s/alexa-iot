/**
 * Acende a fita numa sequência que não deixa dúvida.
 *
 * Serve para separar problema de software de problema de montagem, como o
 * testar-rele.mjs faz para o relé. A diferença é que aqui não há clique para
 * ouvir: se a sequência rodar até o fim e a fita ficar apagada, o que falta
 * está no fio ou na fonte, não no código.
 *
 * A ordem é proposital. Vermelho, verde e azul puros, um de cada vez, revelam
 * ordem de cores trocada — se o painel manda vermelho e sai azul, é BRG contra
 * RGB no firmware, e o cabeçalho do luz-rgb.ino diz onde trocar. O branco no
 * fim é o teste de fonte: é o estado que mais puxa corrente, e é onde uma fonte
 * subdimensionada mostra a cara, escurecendo ou piscando.
 *
 *   node scripts/testar-fita.mjs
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

const env = lerEnv("web/.env.local");
const URL = env.NEXT_PUBLIC_MQTT_URL;
const USUARIO = env.NEXT_PUBLIC_MQTT_USER;
const SENHA = env.NEXT_PUBLIC_MQTT_PASS;

// O namespace sai do secrets do firmware, que é a fonte da verdade.
const secrets = readFileSync(join(raiz, "firmware/luz-rgb/secrets-rgb.h"), "utf8");
const BASE = secrets.match(/#define\s+MQTT_BASE\s+"([^"]+)"/)?.[1];

if (!URL || !BASE) {
  console.error("faltou NEXT_PUBLIC_MQTT_URL em web/.env.local ou MQTT_BASE no secrets-rgb.h");
  process.exit(1);
}

const PASSOS = [
  { rotulo: "vermelho pleno", cor: "#FF0000", brilho: 100 },
  { rotulo: "verde pleno", cor: "#00FF00", brilho: 100 },
  { rotulo: "azul pleno", cor: "#0000FF", brilho: 100 },
  { rotulo: "arco-íris (movimento)", cor: "#FFFFFF", brilho: 100, efeito: "arco-iris" },
  { rotulo: "branco pleno — o que mais puxa da fonte", cor: "#FFFFFF", brilho: 100 },
];

const cliente = mqtt.connect(URL, { username: USUARIO, password: SENHA });
const topico = `${BASE}/comando`;

cliente.on("error", (e) => {
  console.error("mqtt:", e.message);
  process.exit(1);
});

cliente.on("connect", async () => {
  console.log(`conectado. publicando em ${topico}\n`);

  for (const p of PASSOS) {
    const carga = JSON.stringify({
      ligado: true,
      cor: p.cor,
      brilho: p.brilho,
      efeito: p.efeito ?? "solido",
    });
    cliente.publish(topico, carga);
    console.log(`  ${p.rotulo.padEnd(38)} ${carga}`);
    await new Promise((r) => setTimeout(r, 3000));
  }

  console.log("\nfim. A fita ficou branca no último passo?");
  console.log("  acendeu certo          -> montagem ok, use o painel normalmente");
  console.log("  acendeu na cor errada  -> ORDEM_CORES no luz-rgb.ino (BRG/RGB/GRB)");
  console.log("  só os primeiros LEDs   -> fonte fraca ou NUM_LEDS menor que a fita");
  console.log("  nada                   -> dado, terra comum ou os 12V; veja o hardware");
  cliente.end();
});
