import { NextResponse } from "next/server";
import mqtt from "mqtt";
import { criarClienteServidor } from "@/lib/supabase/server";
import { anunciosPara, remocoesPara, PREFIXO_HA, type AnuncioHa } from "@/lib/home-assistant";
import type { Dispositivo, Efeito } from "@/lib/tipos";

/**
 * Anuncia (ou retira) os aparelhos no Home Assistant.
 *
 * Roda no servidor porque a credencial do broker mora aqui: o painel e o app
 * nunca falam MQTT direto, e um anúncio publicado pelo navegador levaria a
 * senha do broker no pacote. É a mesma regra do resto do projeto.
 *
 * Publicar é retido de propósito — o Home Assistant descobre o aparelho mesmo
 * tendo sido ligado depois.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  return responder(req, "anunciar");
}

export async function DELETE(req: Request) {
  return responder(req, "remover");
}

async function responder(req: Request, acao: "anunciar" | "remover") {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "sessão expirada" }, { status: 401 });

  const { dispositivo_id } = (await req.json().catch(() => ({}))) as {
    dispositivo_id?: string;
  };
  if (!dispositivo_id) {
    return NextResponse.json({ erro: "informe o dispositivo" }, { status: 400 });
  }

  // O select passa pela RLS, então isto também garante que o aparelho é dele.
  const [{ data: dispositivo }, { data: efeitos }] = await Promise.all([
    supabase
      .from("devices")
      .select("*")
      .eq("id", dispositivo_id)
      .maybeSingle<Dispositivo>(),
    supabase.from("effects").select("*").order("ordem").returns<Efeito[]>(),
  ]);

  if (!dispositivo) {
    return NextResponse.json({ erro: "dispositivo não encontrado" }, { status: 404 });
  }

  const mensagens =
    acao === "anunciar"
      ? anunciosPara(dispositivo, efeitos ?? [])
      : remocoesPara(dispositivo, efeitos ?? []);

  const publicado = await publicar(mensagens);
  if (!publicado) {
    return NextResponse.json(
      {
        erro:
          `o broker aceitou a conexão mas não devolveu o anúncio em "${PREFIXO_HA}". ` +
          "Quase sempre é permissão: o usuário do broker precisa poder publicar nesse " +
          "prefixo. Ajuste a ACL ou aponte MQTT_PREFIXO_HA para um prefixo liberado, e " +
          "use o mesmo na integração MQTT do Home Assistant.",
      },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    acao,
    prefixo: PREFIXO_HA,
    entidades: mensagens.map((m) => m.topico),
  });
}

function publicar(mensagens: AnuncioHa[]): Promise<boolean> {
  const url = process.env.MQTT_URL;
  if (!url) return Promise.resolve(false);

  return new Promise((resolve) => {
    const cliente = mqtt.connect(url, {
      clientId: `ha-${Math.random().toString(16).slice(2, 10)}`,
      username: process.env.MQTT_USER,
      password: process.env.MQTT_PASS,
      connectTimeout: 5000,
      reconnectPeriod: 0,
    });

    const encerrar = (ok: boolean) => {
      cliente.end(true);
      resolve(ok);
    };

    const limite = setTimeout(() => encerrar(false), 8000);

    cliente.on("connect", async () => {
      try {
        // Confirmação por eco, e não pelo retorno do publish.
        //
        // No MQTT 3.1.1 o broker que recusa um tópico por permissão simplesmente
        // descarta a mensagem: o publish volta sem erro e o cliente jura que
        // deu certo. Foi medido neste broker — publicar em "homeassistant/#" é
        // negado em silêncio. Então a gente assina o próprio tópico e só
        // considera publicado o que voltar.
        const primeiro = mensagens[0].topico;
        let ecoou = false;
        cliente.on("message", (t) => {
          if (t === primeiro) ecoou = true;
        });
        await new Promise<void>((ok) => cliente.subscribe(primeiro, { qos: 1 }, () => ok()));

        for (const m of mensagens) {
          await new Promise<void>((ok, falhou) => {
            cliente.publish(m.topico, m.carga, { qos: 1, retain: true }, (e) =>
              e ? falhou(e) : ok(),
            );
          });
        }

        // Uma volta de rede é suficiente: o eco vem do mesmo broker.
        await new Promise((ok) => setTimeout(ok, 1200));

        clearTimeout(limite);
        encerrar(ecoou);
      } catch {
        clearTimeout(limite);
        encerrar(false);
      }
    });

    cliente.on("error", () => {
      clearTimeout(limite);
      encerrar(false);
    });
  });
}
