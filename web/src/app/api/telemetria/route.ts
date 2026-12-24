import { NextResponse } from "next/server";
import { criarClienteAdmin } from "@/lib/supabase/server";

/**
 * Recebe telemetria do firmware.
 *
 * O ESP32 se identifica pelo device_token, não por sessão. A validação e a
 * gravação acontecem dentro da função registrar_telemetria, que é security
 * definer: um token vazado mexe em um dispositivo, não na base inteira.
 */
export async function POST(request: Request) {
  let corpo: {
    token?: string;
    ligado?: boolean;
    rssi?: number;
    heap?: number;
    uptime?: number;
    ip?: string;
  };

  try {
    corpo = await request.json();
  } catch {
    return NextResponse.json({ erro: "corpo inválido" }, { status: 400 });
  }

  if (!corpo.token) {
    return NextResponse.json({ erro: "token ausente" }, { status: 401 });
  }

  const supabase = criarClienteAdmin();
  const { data, error } = await supabase.rpc("registrar_telemetria", {
    p_token: corpo.token,
    p_ligado: corpo.ligado ?? null,
    p_rssi: corpo.rssi ?? null,
    p_heap_livre: corpo.heap ?? null,
    p_uptime_ms: corpo.uptime ?? null,
    p_ip: corpo.ip ?? null,
  });

  if (error) {
    const invalido = error.message.includes("token invalido");
    return NextResponse.json({ erro: error.message }, { status: invalido ? 401 : 500 });
  }

  return NextResponse.json({ ok: true, dispositivo: data });
}
