import { NextResponse } from "next/server";
import { tratar } from "@/lib/telegram/tratar";
import { TOTAL_CORES } from "@/lib/telegram/cores";

/**
 * Webhook do bot, quando ele roda pelo painel.
 *
 * É só o envelope: quem decide o que responder é `tratar`, compartilhado com o
 * contêiner que roda na VPS por long-polling. Os dois caminhos existem porque
 * webhook exige URL pública com TLS e variáveis no servidor do painel, e o
 * long-polling não exige nada disso — vale ter os dois e escolher pelo que
 * estiver disponível.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  // O Telegram devolve a mesma mensagem se a resposta não for 200. Por isso
  // TUDO aqui responde 200, inclusive erro: um 500 vira reenvio, e reenvio vira
  // o comando executando de novo.
  try {
    const segredo = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (segredo && req.headers.get("x-telegram-bot-api-secret-token") !== segredo) {
      // Sem o cabeçalho certo, qualquer um que descubra a URL manda comandos.
      return NextResponse.json({ ok: true });
    }

    const update = await req.json().catch(() => null);
    const msg = update?.message ?? update?.edited_message;
    const chatId: number | undefined = msg?.chat?.id;
    const texto: string = (msg?.text ?? "").trim();
    if (!chatId || !texto) return NextResponse.json({ ok: true });

    await tratar(chatId, texto, msg?.from);
  } catch (e) {
    console.error("[telegram] webhook", e);
  }
  return NextResponse.json({ ok: true });
}

/** Para conferir no navegador se o webhook está de pé. */
export async function GET() {
  return NextResponse.json({
    bot: "Home_IoT",
    configurado: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    ia: Boolean(process.env.NVIDIA_API_KEY),
    cores: TOTAL_CORES,
  });
}
