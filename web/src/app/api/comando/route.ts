import { NextResponse } from "next/server";
import mqtt from "mqtt";
import { clienteAutenticado } from "@/lib/supabase/api";
import { topicos, type Acao } from "@/lib/tipos";

const ACOES: Acao[] = ["ligar", "desligar", "alternar", "cor", "brilho", "efeito"];

/** Ajustes visuais mudam a fita sem ligar ou desligar. */
type Ajuste = { ligado?: boolean; cor?: string; brilho?: number; efeito?: string };

/**
 * Registra o comando e, quando pedido, publica no broker pelo servidor.
 *
 * O navegador normalmente publica direto no MQTT, que é o caminho mais rápido.
 * Esta rota existe por dois motivos: gravar o histórico com a origem correta e
 * servir de reserva quando a porta do WebSocket estiver bloqueada na rede do
 * usuário.
 */
export async function POST(request: Request) {
  const { supabase, userId } = await clienteAutenticado(request);

  if (!userId) {
    return NextResponse.json({ erro: "não autenticado" }, { status: 401 });
  }

  let corpo: {
    dispositivo_id?: string;
    acao?: string;
    publicar_servidor?: boolean;
    ajuste?: Ajuste;
    origem?: string;
  };
  try {
    corpo = await request.json();
  } catch {
    return NextResponse.json({ erro: "corpo inválido" }, { status: 400 });
  }

  const { dispositivo_id, acao, publicar_servidor, ajuste } = corpo;

  // O app mobile manda origem "api" para o histórico distinguir de quem clicou
  // no painel. Valor desconhecido cai em "web" em vez de recusar o comando.
  const ORIGENS = ["web", "api", "automacao"];
  const origem = ORIGENS.includes(corpo.origem ?? "") ? corpo.origem! : "web";

  if (!dispositivo_id || !acao || !ACOES.includes(acao as Acao)) {
    return NextResponse.json(
      { erro: "informe dispositivo_id e uma ação válida" },
      { status: 400 },
    );
  }

  // O select passa pela RLS, então isto também confirma que o device é do usuário.
  const { data: dispositivo, error: erroBusca } = await supabase
    .from("devices")
    .select("id, nome, mqtt_base, ligado")
    .eq("id", dispositivo_id)
    .single();

  if (erroBusca || !dispositivo) {
    return NextResponse.json({ erro: "dispositivo não encontrado" }, { status: 404 });
  }

  const { error: erroInsert } = await supabase.from("commands").insert({
    device_id: dispositivo.id,
    user_id: userId,
    acao,
    origem,
    payload: { publicado_pelo_servidor: Boolean(publicar_servidor), ...(ajuste ?? {}) },
  });

  if (erroInsert) {
    return NextResponse.json({ erro: erroInsert.message }, { status: 500 });
  }

  // Ajustes visuais guardam o valor no banco para o painel abrir coerente
  // mesmo antes de a primeira telemetria chegar.
  if (ajuste) {
    const campos: Record<string, unknown> = {};
    if (typeof ajuste.cor === "string") campos.cor_hex = ajuste.cor;
    if (typeof ajuste.brilho === "number") campos.brilho = ajuste.brilho;
    if (typeof ajuste.efeito === "string") campos.efeito = ajuste.efeito;
    if (Object.keys(campos).length > 0) {
      await supabase.from("devices").update(campos).eq("id", dispositivo.id);
    }
  }

  let publicado = false;
  if (publicar_servidor) {
    // Ajuste visual vai como JSON; ligar e desligar vão como palavra solta.
    // O firmware entende os dois formatos.
    const carga = ajuste ? JSON.stringify(ajuste) : acao;
    publicado = await publicarNoBroker(dispositivo.mqtt_base, carga);
    if (!publicado) {
      return NextResponse.json(
        { erro: "comando registrado, mas o broker não respondeu", registrado: true },
        { status: 502 },
      );
    }
  }

  return NextResponse.json({ ok: true, registrado: true, publicado });
}

function publicarNoBroker(base: string, carga: string): Promise<boolean> {
  const url = process.env.MQTT_URL;
  if (!url) return Promise.resolve(false);

  return new Promise((resolve) => {
    const cliente = mqtt.connect(url, {
      clientId: `api-${Math.random().toString(16).slice(2, 10)}`,
      username: process.env.MQTT_USER,
      password: process.env.MQTT_PASS,
      connectTimeout: 5000,
      reconnectPeriod: 0,
    });

    const encerrar = (resultado: boolean) => {
      cliente.end(true);
      resolve(resultado);
    };

    const limite = setTimeout(() => encerrar(false), 6000);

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
