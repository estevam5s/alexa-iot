import { NextResponse } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";
import { acharConjunto, buscarConjunto, resumir } from "@/lib/analise";

/**
 * Lê os números e escreve o que eles querem dizer, usando a NVIDIA.
 *
 * A chave nunca sai do servidor. Ela é `NVIDIA_API_KEY` sem `NEXT_PUBLIC_`, e
 * essa ausência é o que impede o Next de embutir o valor no bundle — que é
 * público mesmo em rota protegida.
 *
 * O que vai para a NVIDIA é o RESUMO, não a base. Três razões, na ordem em que
 * importam: dez mil linhas não cabem no contexto; mandar telemetria bruta para
 * fora seria exportar dados de dentro da casa de alguém para um terceiro; e o
 * resumo é justamente o que um analista olharia primeiro.
 */
export const runtime = "nodejs";

/**
 * Teto da função na Vercel. Precisa ser declarado: o padrão é curto demais para
 * um modelo grande, e o corte da plataforma chega antes do nosso e sem
 * explicação nenhuma para quem está olhando a tela.
 */
export const maxDuration = 60;

const ENDERECO = "https://integrate.api.nvidia.com/v1/chat/completions";

/**
 * O modelo padrão é o pequeno, e isso é uma decisão, não uma economia.
 *
 * O `llama-3.3-70b` estava levando mais de 45 segundos para escrever 900
 * tokens, e a função morria no meio — o painel mostrava "aborted due to
 * timeout" e a pessoa concluía que a chave estava errada. Para ler um resumo de
 * telemetria e apontar o que chama atenção, o 8b responde em segundos e diz a
 * mesma coisa. Quem quiser o modelo grande troca em `NVIDIA_MODELO`; com o
 * texto saindo em fluxo, ele agora cabe no tempo.
 */
const MODELO = process.env.NVIDIA_MODELO || "meta/llama-3.1-8b-instruct";

/** Margem sob o `maxDuration`: melhor abortar nós e explicar do que ser morto. */
const LIMITE_MS = 52000;

/**
 * Quanto esperar pelo PRIMEIRO pedaço de texto.
 *
 * O `AbortSignal` do fetch cobre até os cabeçalhos chegarem. A NVIDIA às vezes
 * responde 200 na hora e só então deixa o pedido numa fila, sem mandar byte
 * nenhum — e aí a leitura do corpo fica presa até a plataforma matar a função,
 * que devolve 504 sem explicação para quem está olhando a tela. Este relógio é
 * nosso e vale de dentro do fluxo.
 */
const LIMITE_PRIMEIRO_MS = 35000;

export async function POST(req: Request) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "sessão expirada" }, { status: 401 });

  const chave = process.env.NVIDIA_API_KEY;
  if (!chave) {
    return NextResponse.json(
      {
        erro:
          "A NVIDIA_API_KEY não chegou a este servidor. Se você já a adicionou na Vercel, " +
          "falta o passo que quase todo mundo pula: variável de ambiente só vale para " +
          "deploys criados DEPOIS dela. Reimplante (Deployments → Redeploy) e o valor " +
          "passa a existir. Nunca use o prefixo NEXT_PUBLIC_: ele embutiria a chave no " +
          "bundle do navegador, que é público mesmo em rota protegida.",
      },
      { status: 501 },
    );
  }

  const { conjunto: id, dias = 30 } = (await req.json().catch(() => ({}))) as {
    conjunto?: string;
    dias?: number;
  };

  const conjunto = acharConjunto(id ?? "");
  if (!conjunto) return NextResponse.json({ erro: "conjunto desconhecido" }, { status: 400 });

  const linhas = await buscarConjunto(supabase, conjunto.id, dias);
  if (linhas.length === 0) {
    return NextResponse.json({ erro: "não há dados no período escolhido" }, { status: 400 });
  }

  const panorama = resumir(linhas, conjunto);

  // Uma amostra pequena junto do resumo: o resumo dá a forma, a amostra dá o
  // sabor. Sem ela o modelo não sabe como é uma linha e escreve genérico.
  const amostra = linhas.slice(0, 15);

  const prompt = [
    `Conjunto: ${conjunto.nome} — ${conjunto.descricao}`,
    `Período: ${panorama.periodo.de} até ${panorama.periodo.ate}`,
    `Linhas: ${panorama.linhas}`,
    "",
    "Por aparelho:",
    ...panorama.porDispositivo.map((d) => `- ${d.nome}: ${d.linhas} linhas`),
    "",
    "Colunas numéricas (mínimo / média / máximo):",
    ...panorama.numericos.map(
      (n) => `- ${n.campo}: ${n.minimo} / ${n.media} / ${n.maximo}`,
    ),
    "",
    "Amostra das linhas mais recentes:",
    JSON.stringify(amostra),
  ].join("\n");

  const sistema = [
    "Você analisa telemetria de um projeto de automação residencial com ESP32.",
    "Responda em português do Brasil, direto, sem saudação e sem repetir os números que já foram dados.",
    "Estruture em três partes curtas: o que os dados mostram, o que chama atenção, e o que verificar.",
    "Quando um número for suspeito, diga qual medição confirmaria a suspeita — não afirme causa sem prova.",
    "Se os dados forem insuficientes para uma conclusão, diga isso em vez de inventar uma.",
  ].join(" ");

  try {
    const r = await fetch(ENDERECO, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${chave}`,
      },
      body: JSON.stringify({
        model: MODELO,
        messages: [
          { role: "system", content: sistema },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        // 900 era mais do que a tela usa e o que mais custava tempo: a geração
        // é token a token, então o teto é o relógio.
        max_tokens: 600,
        // Em fluxo. Sem isto, tudo ou nada: ou o texto inteiro chega dentro do
        // limite, ou não chega nada — e um modelo lento derruba a requisição
        // depois de já ter escrito a análise quase toda.
        stream: true,
      }),
      // Sem isto, uma função serverless fica presa até o limite da plataforma
      // esperando um provedor que não vai responder.
      signal: AbortSignal.timeout(LIMITE_MS),
    });

    if (!r.ok || !r.body) {
      const detalhe = await r.text().catch(() => "");
      return NextResponse.json(
        {
          erro: `a NVIDIA respondeu ${r.status}`,
          modelo: MODELO,
          // O corpo costuma dizer exatamente o que falta (chave inválida, modelo
          // sem acesso). Truncado para não despejar uma página no painel.
          detalhe: detalhe.slice(0, 400),
        },
        { status: 502 },
      );
    }

    // O painel recebe o texto puro, pedaço a pedaço. O panorama e o modelo vão
    // nos cabeçalhos porque o corpo inteiro é a análise — misturar JSON com o
    // fluxo obrigaria o cliente a desmontar cada pedaço antes de mostrar.
    const fluxo = converterSse(r.body);

    return new Response(fluxo, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Modelo": MODELO,
        "X-Panorama": encodeURIComponent(JSON.stringify(panorama)),
      },
    });
  } catch (e) {
    const motivo = e instanceof Error ? e.message : "falha desconhecida";
    const abortou = motivo.toLowerCase().includes("abort") || motivo.includes("timeout");
    return NextResponse.json(
      {
        erro: abortou
          ? `o modelo ${MODELO} não terminou em ${LIMITE_MS / 1000}s`
          : `não deu para falar com a NVIDIA: ${motivo}`,
        modelo: MODELO,
        detalhe: abortou
          ? "Modelo grande demais para o tempo de uma função serverless. Troque NVIDIA_MODELO por um menor, como meta/llama-3.1-8b-instruct, que responde em segundos e dá a mesma leitura."
          : undefined,
      },
      { status: 502 },
    );
  }
}

/**
 * Converte o SSE da NVIDIA em texto corrido.
 *
 * O formato é `data: {json}` por linha, terminado por `data: [DONE]`. O cliente
 * não precisa saber disso: o que ele quer é a próxima palavra. E um pedaço da
 * rede pode cortar no meio de uma linha, então o resto fica guardado para a
 * próxima volta — sem isso, um JSON partido ao meio derruba o fluxo inteiro.
 */
function converterSse(corpo: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const leitor = corpo.getReader();
  const decodificador = new TextDecoder();
  const codificador = new TextEncoder();
  let sobra = "";
  let acabou = false;
  let veioAlgo = false;

  return new ReadableStream({
    async pull(controle) {
      if (acabou) {
        controle.close();
        return;
      }

      // Só o primeiro pedaço tem prazo. Depois que o texto começa a sair, o
      // modelo está gerando e interromper seria jogar fora o que já veio.
      const leitura = veioAlgo
        ? await leitor.read()
        : await Promise.race([
            leitor.read(),
            new Promise<null>((r) => setTimeout(() => r(null), LIMITE_PRIMEIRO_MS)),
          ]);

      if (leitura === null) {
        acabou = true;
        void leitor.cancel().catch(() => {});
        controle.enqueue(
          codificador.encode(
            `A NVIDIA aceitou o pedido e não começou a responder em ${
              LIMITE_PRIMEIRO_MS / 1000
            }s — o modelo ficou na fila do provedor. Tente de novo; se repetir, troque NVIDIA_MODELO por um modelo menor.`,
          ),
        );
        controle.close();
        return;
      }

      const { done, value } = leitura;
      if (done) {
        controle.close();
        return;
      }
      veioAlgo = true;

      sobra += decodificador.decode(value, { stream: true });
      const linhas = sobra.split("\n");
      sobra = linhas.pop() ?? "";

      for (const linha of linhas) {
        const limpa = linha.trim();
        if (!limpa.startsWith("data:")) continue;
        const carga = limpa.slice(5).trim();
        // Fim do texto. Fechar aqui não é detalhe: a NVIDIA não encerra a
        // conexão depois do [DONE], então esperar o `done` do leitor prende a
        // função até o maxDuration. O texto já tinha chegado em dois segundos,
        // e mesmo assim a requisição levava sessenta — com o botão presa em
        // "Analisando..." o tempo todo.
        if (carga === "[DONE]") {
          acabou = true;
          void leitor.cancel().catch(() => {});
          controle.close();
          return;
        }
        try {
          const pedaco = JSON.parse(carga)?.choices?.[0]?.delta?.content;
          if (pedaco) controle.enqueue(codificador.encode(pedaco));
        } catch {
          // Linha que não é JSON válido: o provedor às vezes manda comentário
          // de keep-alive. Ignorar é o certo — derrubar o fluxo por causa dela
          // perderia a análise inteira.
        }
      }
    },
    cancel() {
      void leitor.cancel();
    },
  });
}
