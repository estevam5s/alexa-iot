import { tratar } from "./lib/telegram/tratar.ts";
import { TOTAL_CORES } from "./lib/telegram/cores.ts";
import { registrarMenu } from "./lib/telegram/bot.ts";

/**
 * O bot rodando por long-polling, num contêiner.
 *
 * Por que não webhook aqui: webhook exige URL pública com TLS e um servidor
 * respondendo. Long-polling só precisa de saída para a internet — e é isso que
 * um contêiner numa VPS tem de sobra. Nenhuma porta aberta, nenhum domínio,
 * nenhum certificado.
 *
 * A lógica é a MESMA da rota do painel (lib/telegram/tratar.ts). Este arquivo é
 * só o laço que busca mensagem e entrega para ela.
 */

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TOKEN) {
  console.error("falta TELEGRAM_BOT_TOKEN");
  process.exit(1);
}

const API = `https://api.telegram.org/bot${TOKEN}`;

/**
 * 50 segundos de espera por resposta.
 *
 * O Telegram segura a conexão até chegar mensagem ou o tempo acabar. Valor alto
 * significa quase nenhuma requisição em vão; o teto prático é 60, e 50 deixa
 * margem para o tempo de rede antes de qualquer intermediário cortar.
 */
const ESPERA = 50;

let ultimo = 0;
let parando = false;

async function buscar() {
  const r = await fetch(`${API}/getUpdates?timeout=${ESPERA}&offset=${ultimo + 1}&allowed_updates=["message","edited_message"]`, {
    // Um pouco acima do timeout do lado do Telegram: cortar antes dele faria a
    // mesma mensagem voltar na chamada seguinte.
    signal: AbortSignal.timeout((ESPERA + 15) * 1000),
  });
  if (!r.ok) throw new Error(`getUpdates ${r.status}`);
  const corpo = await r.json();
  if (!corpo.ok) throw new Error(corpo.description ?? "getUpdates recusado");
  return corpo.result ?? [];
}

async function laco() {
  // O menu do "/" vive do lado do Telegram, então registrar no arranque garante
  // que ele acompanha o catálogo sem ninguém precisar lembrar de um passo extra.
  try {
    const m = await registrarMenu();
    console.log(`[bot] menu do "/" registrado: ${m.total} comandos (ok=${m.ok})`);
  } catch (e) {
    console.error("[bot] nao consegui registrar o menu:", e?.message ?? e);
  }

  console.log(`[bot] no ar · ${TOTAL_CORES} cores · IA ${process.env.NVIDIA_API_KEY ? "ligada" : "desligada"}`);

  let falhas = 0;

  while (!parando) {
    try {
      const updates = await buscar();
      falhas = 0;

      for (const u of updates) {
        // O offset avança ANTES de tratar. Se o tratamento falhar, a mensagem
        // não volta no próximo ciclo — repetir um comando de acender luz é pior
        // que perder um, e o usuário sempre pode remandar.
        ultimo = Math.max(ultimo, u.update_id);

        const msg = u.message ?? u.edited_message;
        const chatId = msg?.chat?.id;
        const texto = (msg?.text ?? "").trim();
        if (!chatId || !texto) continue;

        try {
          await tratar(chatId, texto, msg.from);
        } catch (e) {
          console.error("[bot] ao tratar", chatId, e?.message ?? e);
        }
      }
    } catch (e) {
      falhas++;
      // Recuo progressivo até 60s: rede caindo não pode virar um laço apertado
      // martelando a API do Telegram, que responde com bloqueio temporário.
      const espera = Math.min(60, 2 ** Math.min(falhas, 6));
      console.error(`[bot] ${e?.message ?? e} — tentando de novo em ${espera}s`);
      await new Promise((r) => setTimeout(r, espera * 1000));
    }
  }
}

for (const sinal of ["SIGTERM", "SIGINT"]) {
  process.on(sinal, () => {
    // Sair limpo deixa o offset consumido: sem isso o Docker mata no meio e a
    // última mensagem volta a ser entregue no próximo start.
    console.log(`[bot] ${sinal}, encerrando`);
    parando = true;
    setTimeout(() => process.exit(0), 1000);
  });
}

laco();
