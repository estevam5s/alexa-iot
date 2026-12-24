import { NextResponse } from "next/server";
import mqtt from "mqtt";
import { criarClienteServidor } from "@/lib/supabase/server";
import { topicos } from "@/lib/tipos";

/**
 * Pede à placa que varra as redes Wi-Fi ao alcance dela.
 *
 * O pedido vai por MQTT porque chega em milissegundos. O caminho alternativo —
 * marcar no banco e esperar o `buscar_config` — só roda de minuto em minuto, e
 * um minuto entre clicar e ver a lista não é tempo real para ninguém.
 *
 * Quem fala com o broker é o servidor, nunca o navegador. A senha do broker
 * iria junto no bundle, e bundle é tão inspecionável quanto um site — é a mesma
 * regra que vale para todo o projeto.
 */
export async function POST(requisicao: Request) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ erro: "não autenticado" }, { status: 401 });
  }

  let corpo: { dispositivo?: string; acao?: string };
  try {
    corpo = await requisicao.json();
  } catch {
    return NextResponse.json({ erro: "corpo inválido" }, { status: 400 });
  }

  if (!corpo.dispositivo) {
    return NextResponse.json({ erro: "falta o dispositivo" }, { status: 400 });
  }

  // A consulta passa pela sessão do usuário, então a RLS já garante que ele só
  // alcança os aparelhos dele. Não existe checagem de dono aqui de propósito:
  // duplicá-la seria a segunda cópia de uma regra que só pode viver num lugar.
  const { data: dispositivo, error } = await supabase
    .from("devices")
    .select("id, nome, mqtt_base, status")
    .eq("id", corpo.dispositivo)
    .single();

  if (error || !dispositivo) {
    return NextResponse.json({ erro: "aparelho não encontrado" }, { status: 404 });
  }

  if (dispositivo.status !== "online") {
    return NextResponse.json(
      {
        erro: `${dispositivo.nome} está offline. Só a própria placa consegue listar as redes que ela alcança.`,
      },
      { status: 409 },
    );
  }

  // Marca o pedido ANTES de publicar. O painel compara este instante com o
  // `wifi_escaneado_em` para saber se a lista que ele tem responde a este
  // clique ou é sobra do anterior — e uma lista velha mostrada na hora
  // pareceria instantânea, e estaria errada.
  const { data: pedidoEm, error: erroPedido } = await supabase.rpc("pedir_varredura", {
    p_device_id: dispositivo.id,
  });

  if (erroPedido) {
    return NextResponse.json({ erro: erroPedido.message }, { status: 400 });
  }

  const acao = corpo.acao === "reler-config" ? "reler-config" : "escanear";
  const publicado = await publicarNoBroker(dispositivo.mqtt_base, JSON.stringify({ acao }));

  if (!publicado) {
    return NextResponse.json(
      {
        erro: "não consegui falar com o broker. A placa está online, mas o comando não saiu daqui.",
      },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, pedidoEm });
}

function publicarNoBroker(base: string, carga: string): Promise<boolean> {
  const url = process.env.MQTT_URL;
  if (!url) return Promise.resolve(false);

  return new Promise((resolve) => {
    const cliente = mqtt.connect(url, {
      clientId: `api-wifi-${Math.random().toString(16).slice(2, 10)}`,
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
