/**
 * Conversa com a API do Telegram.
 *
 * Fica isolado do webhook porque enviar mensagem e decidir o que enviar são
 * problemas diferentes, e misturá-los faz o handler crescer até ninguém achar
 * onde a resposta é montada.
 */

import { paraTelegram } from "./comandos";

const API = "https://api.telegram.org/bot";

function token() {
  const t = process.env.TELEGRAM_BOT_TOKEN;
  if (!t) throw new Error("falta TELEGRAM_BOT_TOKEN no servidor");
  return t;
}

export async function enviar(chatId: number, texto: string, teclado?: string[][]) {
  const corpo: Record<string, unknown> = {
    chat_id: chatId,
    text: texto,
    parse_mode: "HTML",
    // Sem isto, cada link vira um cartão grande e a conversa fica ilegível.
    link_preview_options: { is_disabled: true },
  };

  if (teclado) {
    corpo.reply_markup = {
      keyboard: teclado.map((linha) => linha.map((t) => ({ text: t }))),
      resize_keyboard: true,
      is_persistent: true,
    };
  }

  const r = await fetch(`${API}${token()}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(10000),
  });

  if (!r.ok) {
    // Nunca lança: falhar em responder não pode derrubar o webhook, senão o
    // Telegram reenvia a mesma mensagem e o comando executa duas vezes.
    console.error("[telegram] sendMessage", r.status, await r.text().catch(() => ""));
  }
}

/**
 * Registra o menu que aparece ao digitar "/".
 *
 * É o setMyCommands que faz o Telegram mostrar a lista com descrição enquanto a
 * pessoa digita. Sem essa chamada o menu simplesmente não existe, e o usuário
 * precisa decorar os comandos — um bot que exige decorar não é usado.
 *
 * O Telegram guarda essa lista do lado dele, então basta chamar uma vez por
 * mudança. Ele recusa a lista INTEIRA se um único nome tiver maiúscula, acento
 * ou hífen; daí os nomes do catálogo serem todos simples.
 */
export async function registrarMenu() {
  const comandos = paraTelegram();

  const r = await fetch(`${API}${token()}/setMyCommands`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      commands: comandos,
      scope: { type: "all_private_chats" },
      language_code: "pt",
    }),
    signal: AbortSignal.timeout(15000),
  });
  const corpo = await r.json().catch(() => ({}));
  return { ok: Boolean(corpo?.ok), total: comandos.length, corpo };
}

/** Escapa o que vai dentro do HTML do Telegram. */
export function esc(v: unknown) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Teclado fixo com o que mais se usa. O resto é conversa livre. */
// O teclado tem que caber na tela de um celular sem virar um menu de restaurante.
// São os quatro aparelhos numa fileira, e o resto por frequência de uso.
export const TECLADO = [
  ["💡 Ligar", "🌙 Desligar"],
  ["🎨 Cores", "✨ Efeitos"],
  ["❄️ Ar", "🪟 Cortina"],
  ["📊 Estado", "🔌 Diagnóstico"],
  ["📅 Agenda", "❓ Ajuda"],
];

export const AJUDA = `<b>O que dá para pedir</b>

Digite <b>/</b> para ver a lista completa com descrição.

<b>Por aparelho</b>
• <code>/fita</code> — cor, brilho e seis efeitos
• <code>/cafeteira</code> — liga e desliga
• <code>/ar</code> — liga, desliga e temperatura
• <code>/cortina</code> — abre, fecha e posição

<b>Do jeito que você fala</b>
• <i>azul bebê</i> · <i>vermelho escuro</i> · <i>tom de fogueira</i>
• <i>deixa com cara de cinema</i> · <i>faz um café</i>
• <i>tá muito claro aqui</i> · <i>bota 40%</i>
• <i>abre a cortina</i> · <i>cortina em 40%</i> · <i>meia cortina</i>
• <i>liga o ar da sala</i> · <i>ar do quarto em 23 graus</i>

<b>Com dois aparelhos do mesmo tipo</b>
Diga o cômodo junto — <i>o ar da sala</i>, <i>o ar do quarto</i>. Sem ele, o bot
pergunta em vez de escolher: dois aparelhos iguais dão duas respostas certas, e
adivinhar uma delas é o que faz alguém parar de confiar no bot.

<b>Ver</b>
• <code>/estado</code> — o que cada aparelho faz agora
• <code>/diagnostico</code> — quem está na internet
• <code>/cores</code> · <code>/efeitos</code> · <code>/cenas</code>
• <code>/agenda</code> — horários programados
• <code>/projetos</code> — o que dá para conectar depois

<b>Conta</b>
• <code>/vincular CODIGO</code> — o código sai em Ajustes, no painel
• <code>/sair</code> — desfaz o vínculo deste chat

São 143 cores por nome, cada uma com claro, escuro e forte. O que a regra não
entender, a IA da NVIDIA interpreta.`;
