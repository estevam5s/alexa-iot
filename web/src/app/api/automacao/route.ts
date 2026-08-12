import { NextResponse } from "next/server";
import mqtt from "mqtt";
import { criarClienteAdmin } from "@/lib/supabase/server";
import { topicos } from "@/lib/tipos";

/**
 * Publica no broker um comando disparado pela agenda.
 *
 * Quem chama é o pg_cron do Supabase, via pg_net. Não há usuário logado nessa
 * hora, então a autenticação é um segredo compartilhado guardado em
 * public.config_automacao, tabela sem policy alguma: ninguém a lê pela API,
 * só funções security definer.
 *
 * O que esta rota faz de verdade é curto: validar o segredo e publicar. O
 * registro no histórico e a atualização do estado já aconteceram dentro da
 * transação do cron.
 */
export async function POST(request: Request) {
  let corpo: {
    segredo?: string;
    dispositivo_id?: string;
    acao?: string;
    cor?: string;
    brilho?: number;
    efeito?: string;
  };

  try {
    corpo = await request.json();
  } catch {
    return NextResponse.json({ erro: "corpo inválido" }, { status: 400 });
  }

  if (!corpo.segredo || !corpo.dispositivo_id || !corpo.acao) {
    return NextResponse.json({ erro: "campos obrigatórios ausentes" }, { status: 400 });
  }

  const supabase = criarClienteAdmin();

  const { data: cfg } = await supabase
    .from("config_automacao")
    .select("api_segredo")
    .eq("id", 1)
    .single();

  if (!cfg?.api_segredo || cfg.api_segredo !== corpo.segredo) {
    return NextResponse.json({ erro: "segredo inválido" }, { status: 401 });
  }

  const { data: dispositivo } = await supabase
    .from("devices")
    .select("mqtt_base")
    .eq("id", corpo.dispositivo_id)
    .single();

  if (!dispositivo) {
    return NextResponse.json({ erro: "dispositivo não encontrado" }, { status: 404 });
  }

  // Cor, brilho e efeito viajam junto com o liga/desliga: uma mensagem só evita
  // a fita piscar entre um ajuste e outro.
  const ajuste: Record<string, unknown> = { ligado: corpo.acao === "ligar" };
  if (corpo.cor) ajuste.cor = corpo.cor;
  if (typeof corpo.brilho === "number") ajuste.brilho = corpo.brilho;
  if (corpo.efeito) ajuste.efeito = corpo.efeito;

  const publicado = await publicar(dispositivo.mqtt_base, JSON.stringify(ajuste));

  // Entregue pelo MQTT: marca como aplicado para a rede de segurança não
  // reenviar o mesmo comando na próxima telemetria. Sem isto a fita recebe a
  // ordem duas vezes, e um desligar manual entre as duas seria desfeito.
  if (publicado) {
    await supabase
      .from("commands")
      .update({ aplicado: true, aplicado_em: new Date().toISOString() })
      .eq("device_id", corpo.dispositivo_id)
      .eq("origem", "automacao")
      .eq("aplicado", false);
  }

  return NextResponse.json({ ok: publicado, publicado }, { status: publicado ? 200 : 502 });
}

function publicar(base: string, carga: string): Promise<boolean> {
  const url = process.env.MQTT_URL;
  if (!url) return Promise.resolve(false);

  return new Promise((resolve) => {
    const cliente = mqtt.connect(url, {
      clientId: `agenda-${Math.random().toString(16).slice(2, 10)}`,
      username: process.env.MQTT_USER,
      password: process.env.MQTT_PASS,
      connectTimeout: 5000,
      reconnectPeriod: 0,
    });

    const encerrar = (ok: boolean) => {
      cliente.end(true);
      resolve(ok);
    };

    const limite = setTimeout(() => encerrar(false), 7000);

    cliente.on("connect", () => {
      cliente.publish(topicos(base).comando, carga, { qos: 1 }, (erro) => {
        clearTimeout(limite);
        encerrar(!erro);
      });
    });

    cliente.on("error", () => {
      clearTimeout(limite);
      encerrar(false);
    });
  });
}
