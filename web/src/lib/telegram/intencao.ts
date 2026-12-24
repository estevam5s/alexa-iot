import { slugMencionado } from "./aparelhos";
import { corDoTexto } from "./cores";

/**
 * O que o usuário quis dizer, em forma que dá para executar.
 *
 * A ordem é regra primeiro, IA depois — e isso é decisão de projeto, não
 * economia. "Desliga a fita" precisa funcionar quando a NVIDIA estiver fora do
 * ar, quando a cota acabar, e no segundo em que a pessoa está no escuro. Uma
 * casa que só obedece se um provedor externo responder não é uma casa
 * automatizada, é um serviço com dependência escondida.
 *
 * A IA entra no que a regra não alcança: "deixa com cara de cinema", "tá muito
 * claro aqui", "faz aquilo do fogo". Aí sim vale a viagem.
 */

export type Acao =
  | "ligar"
  | "desligar"
  | "alternar"
  | "cor"
  | "brilho"
  | "efeito"
  | "estado"
  | "dispositivos"
  | "diagnostico"
  | "agenda"
  | "criar_agendamento"
  | "ajuda"
  | "ajuda_fita"
  | "ajuda_cafeteira"
  | "ajuda_ar"
  | "ajuda_cortina"
  | "posicao"
  | "temperatura"
  | "cores"
  | "efeitos"
  | "cenas"
  | "projetos"
  | "conversa";

export type Intencao = {
  acao: Acao;
  dispositivo?: string;
  cor?: string;
  brilho?: number;
  efeito?: string;
  /** Posição da cortina em %, ou temperatura do ar em graus. */
  valor?: number;
  horario?: string;
  dias?: number[];
  /** Como a intenção foi decidida, para o bot poder ser honesto na resposta. */
  via: "regra" | "ia";
  /** Texto livre quando a ação é conversa. */
  resposta?: string;
};

export const EFEITOS_CONHECIDOS = [
  "solido",
  "respirar",
  "arco-iris",
  "onda",
  "cintilar",
  "fogo",
] as const;

const APELIDOS_EFEITO: Record<string, string> = {
  solido: "solido",
  sólido: "solido",
  fixo: "solido",
  parado: "solido",
  respirar: "respirar",
  respiracao: "respirar",
  respiração: "respirar",
  pulsar: "respirar",
  "arco-iris": "arco-iris",
  "arco iris": "arco-iris",
  arcoiris: "arco-iris",
  "arco-íris": "arco-iris",
  rainbow: "arco-iris",
  colorido: "arco-iris",
  onda: "onda",
  wave: "onda",
  correr: "onda",
  cintilar: "cintilar",
  piscar: "cintilar",
  brilhar: "cintilar",
  estrelas: "cintilar",
  fogo: "fogo",
  chama: "fogo",
  fogueira: "fogo",
  lareira: "fogo",
};

function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function temAlguma(t: string, termos: string[]) {
  return termos.some((x) => new RegExp(`\\b${semAcento(x)}\\b`).test(t));
}

/**
 * Tenta resolver sem sair da máquina.
 *
 * Devolve null quando não tem certeza — e essa recusa é o que impede o pior
 * caso desta camada, que é adivinhar errado e executar. Errar para a IA custa
 * um segundo; errar acendendo a casa às três da manhã custa confiança.
 */
export function porRegra(texto: string): Intencao | null {
  // Os emojis dos botões do teclado saem aqui. As buscas por palavra inteira
  // não se importam com eles, mas as regras ancoradas se importam: o botão
  // "❄️ Ar" manda esse texto inteiro, e `/^ar$/` nunca casaria. Isso já valia
  // para os botões antigos e não aparecia porque nenhum deles era ancorado.
  const t = semAcento(texto.toLowerCase().trim())
    .replace(/[^\p{L}\p{N}\s%°#/.,:-]/gu, "")
    .trim();

  // Qual aparelho, antes de tudo. Sem isto "desliga a cafeteira" apagava a fita,
  // porque a fita é o alvo padrão — e o usuário só descobria olhando a cozinha.
  // A lista de apelidos mora em `aparelhos.ts`, que é quem também resolve o
  // aparelho lá no fim. Duas listas de sinônimos divergiriam na primeira vez que
  // alguém acrescentasse um projeto — foi o que aconteceu com a cortina.
  const alvo = slugMencionado(t) ?? undefined;

  if (temAlguma(t, ["ajuda", "help", "comandos", "o que voce faz", "menu"])) {
    return { acao: "ajuda", via: "regra" };
  }
  // As telas por aparelho vêm antes das ações: "/fita" é pedido de ajuda sobre a
  // fita, não ordem de ligá-la.
  if (/^\/?fita\s*$/.test(t)) return { acao: "ajuda_fita", via: "regra" };
  if (/^\/?cafeteira\s*$/.test(t)) return { acao: "ajuda_cafeteira", via: "regra" };
  if (/^\/?ar(\s*condicionado)?\s*$/.test(t)) return { acao: "ajuda_ar", via: "regra" };
  if (/^\/?(cortina|persiana)\s*$/.test(t)) return { acao: "ajuda_cortina", via: "regra" };

  // Cortina: abrir e fechar são ligar e desligar, e a posição é o que ela tem
  // de próprio. "abre 40%" e "meia cortina" caem aqui.
  {
    const ehCortina = alvo === "cortina" || /\b(cortina|persiana)\b/.test(t);
    const pct = t.match(/(\d{1,3})\s*(%|por\s*cento)/);
    if (ehCortina && pct) {
      return {
        acao: "posicao",
        dispositivo: "cortina",
        valor: Math.min(100, Math.max(0, Number(pct[1]))),
        via: "regra",
      };
    }
    if (ehCortina && temAlguma(t, ["meia", "metade", "meio aberta"])) {
      return { acao: "posicao", dispositivo: "cortina", valor: 50, via: "regra" };
    }
    if (ehCortina && temAlguma(t, ["abrir", "abre", "abra", "levanta"])) {
      return { acao: "ligar", dispositivo: "cortina", via: "regra" };
    }
    if (ehCortina && temAlguma(t, ["fechar", "fecha", "feche", "baixa", "abaixa"])) {
      return { acao: "desligar", dispositivo: "cortina", via: "regra" };
    }
  }

  // Ar-condicionado: "liga o ar em 22 graus" é uma ordem só.
  if (alvo === "ar-condicionado") {
    const graus = t.match(/(\d{2})\s*(graus|grau|°|c\b)/);
    if (graus) {
      return {
        acao: "temperatura",
        dispositivo: "ar-condicionado",
        valor: Number(graus[1]),
        via: "regra",
      };
    }
  }
  if (temAlguma(t, ["cores", "lista de cores", "quais cores"])) {
    return { acao: "cores", via: "regra" };
  }
  if (temAlguma(t, ["efeitos", "quais efeitos"])) return { acao: "efeitos", via: "regra" };
  if (temAlguma(t, ["cenas", "cena"])) return { acao: "cenas", via: "regra" };
  if (temAlguma(t, ["projetos", "integracoes", "o que da para conectar"])) {
    return { acao: "projetos", via: "regra" };
  }
  // "/cafe" e "faz um café" são a única ordem que já traz o aparelho embutido.
  if (/^\/?cafe\s*$/.test(t) || temAlguma(t, ["faz um cafe", "fazer cafe", "quero cafe"])) {
    return { acao: "ligar", dispositivo: "cafeteira", via: "regra" };
  }
  if (temAlguma(t, ["status", "estado", "como esta", "situacao"])) {
    return { acao: "estado", via: "regra" };
  }
  // Conectividade vem ANTES de "aparelhos": "os aparelhos estão online?" é
  // pergunta sobre conexão, e listar os aparelhos não responde isso.
  if (temAlguma(t, ["diagnostico", "internet", "conectado", "conectados", "online", "offline", "sinal", "caiu"])) {
    return { acao: "diagnostico", via: "regra" };
  }
  if (temAlguma(t, ["dispositivos", "aparelhos", "quais aparelhos"])) {
    return { acao: "dispositivos", via: "regra" };
  }
  if (temAlguma(t, ["agenda", "agendamentos", "horarios"]) && !temAlguma(t, ["criar", "novo", "agendar"])) {
    return { acao: "agenda", via: "regra" };
  }

  const cor = corDoTexto(t);

  // Brilho em porcentagem, e também "mais claro"/"mais escuro" como passo.
  // Com % ou por extenso; e também "brilho 30", que é a forma do comando e
  // estava documentada no /ajuda sem funcionar — o teste pegou.
  const pct = t.match(/(\d{1,3})\s*(?:%|por ?cento)/) ?? t.match(/\bbrilho\s+(\d{1,3})\b/);
  let brilho: number | undefined = pct ? Math.min(100, Math.max(0, Number(pct[1]))) : undefined;
  if (brilho === undefined && temAlguma(t, ["mais forte", "mais claro", "aumenta", "clareia"])) {
    brilho = 100;
  }
  if (brilho === undefined && temAlguma(t, ["mais fraco", "mais escuro", "diminui", "abaixa"])) {
    brilho = 25;
  }

  const efeitoNome = Object.keys(APELIDOS_EFEITO)
    .sort((a, b) => b.length - a.length)
    .find((k) => new RegExp(`\\b${semAcento(k)}\\b`).test(t));
  const efeito = efeitoNome ? APELIDOS_EFEITO[efeitoNome] : undefined;

  const desliga = temAlguma(t, ["desliga", "desligar", "apaga", "apagar", "off", "desligue"]);
  const liga = temAlguma(t, ["liga", "ligar", "acende", "acender", "on", "ligue", "ativa"]);

  // Desligar vence: "liga daqui a pouco e depois desliga" é ambíguo, e apagar
  // por engano é reversível olhando para a lâmpada. Acender por engano às vezes
  // acontece com a casa dormindo.
  if (desliga && !cor && !efeito) return { acao: "desligar", dispositivo: alvo, via: "regra" };

  if (cor) return { acao: "cor", cor, brilho, efeito, dispositivo: alvo, via: "regra" };
  if (efeito) return { acao: "efeito", efeito, brilho, dispositivo: alvo, via: "regra" };
  if (brilho !== undefined) return { acao: "brilho", brilho, dispositivo: alvo, via: "regra" };
  if (liga) return { acao: "ligar", dispositivo: alvo, via: "regra" };
  if (temAlguma(t, ["alterna", "inverte", "toggle"])) return { acao: "alternar", dispositivo: alvo, via: "regra" };

  return null;
}

/**
 * O que a regra não alcançou, a NVIDIA resolve.
 *
 * Pede JSON e valida tudo que volta antes de executar: um modelo de linguagem é
 * uma fonte de texto, não uma fonte de comandos confiáveis. Cor fora do formato,
 * efeito inventado e brilho fora da faixa são descartados em silêncio — o que
 * sobra, no pior caso, é uma conversa em vez de uma ação errada.
 */
export async function porIA(texto: string, chave: string, modelo: string): Promise<Intencao> {
  const sistema = [
    "Você traduz pedidos em português para comandos de uma fita de LED endereçável e uma cafeteira.",
    "Responda APENAS um objeto JSON, sem cercas de código e sem explicação.",
    'Formato: {"acao": "...", "cor": "#RRGGBB", "brilho": 0-100, "efeito": "...", "dispositivo": "...", "resposta": "..."}',
    `Ações possíveis: ligar, desligar, alternar, cor, brilho, efeito, estado, dispositivos, diagnostico, agenda, cores, efeitos, cenas, projetos, ajuda, conversa.`,
    'O campo "dispositivo" aceita "fita" ou "cafeteira". A cafeteira é um relé: ela SÓ liga e desliga, nunca aceita cor, brilho ou efeito.',
    `Efeitos possíveis: ${EFEITOS_CONHECIDOS.join(", ")}. Não invente outros.`,
    "Use 'conversa' quando não for um comando, e escreva a resposta em 'resposta'.",
    "Para clima e ambiente, escolha a cor e o efeito que combinam: cinema é escuro e azulado, jantar é âmbar quente e fraco, festa é colorido e em movimento.",
    "Só inclua os campos que o pedido realmente determina.",
  ].join(" ");

  const r = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${chave}` },
    body: JSON.stringify({
      model: modelo,
      messages: [
        { role: "system", content: sistema },
        { role: "user", content: texto },
      ],
      temperature: 0.1,
      max_tokens: 200,
    }),
    // 20 s não bastavam: medido contra a NVIDIA a partir da VPS, a primeira
    // chamada levou 26 s — o modelo sobe frio e demora. Com o teto antigo, TODA
    // primeira interpretação por IA morria no prazo e caía na mensagem de erro,
    // e a causa pareceria "a IA não responde" em vez de "o prazo é curto".
    signal: AbortSignal.timeout(50000),
  });

  if (!r.ok) throw new Error(`NVIDIA respondeu ${r.status}`);

  const corpo = await r.json();
  const cru: string = corpo?.choices?.[0]?.message?.content ?? "";

  // O modelo às vezes embrulha em ```json apesar da instrução. Pegar do primeiro
  // { ao último } é mais robusto que confiar na obediência dele.
  const inicio = cru.indexOf("{");
  const fim = cru.lastIndexOf("}");
  if (inicio < 0 || fim < inicio) throw new Error("a IA não devolveu JSON");

  const bruto = JSON.parse(cru.slice(inicio, fim + 1)) as Record<string, unknown>;

  const acoes: Acao[] = [
    "ligar", "desligar", "alternar", "cor", "brilho", "efeito",
    "estado", "dispositivos", "diagnostico", "agenda", "ajuda", "conversa",
    "ajuda_fita", "ajuda_cafeteira", "ajuda_ar", "ajuda_cortina",
    "posicao", "temperatura", "cores", "efeitos", "cenas", "projetos",
  ];
  const acao = acoes.includes(bruto.acao as Acao) ? (bruto.acao as Acao) : "conversa";

  const cor =
    typeof bruto.cor === "string" && /^#[0-9A-Fa-f]{6}$/.test(bruto.cor)
      ? bruto.cor.toUpperCase()
      : undefined;

  const brilhoBruto = Number(bruto.brilho);
  const brilho =
    Number.isFinite(brilhoBruto) && brilhoBruto >= 0 && brilhoBruto <= 100
      ? Math.round(brilhoBruto)
      : undefined;

  const efeito = EFEITOS_CONHECIDOS.includes(bruto.efeito as never)
    ? (bruto.efeito as string)
    : undefined;

  return {
    acao,
    cor,
    brilho,
    efeito,
    dispositivo: typeof bruto.dispositivo === "string" ? bruto.dispositivo : undefined,
    resposta: typeof bruto.resposta === "string" ? bruto.resposta : undefined,
    via: "ia",
  };
}

/** Regra primeiro; IA só no que sobrou, e só se houver chave. */
export async function interpretar(texto: string): Promise<Intencao> {
  const regra = porRegra(texto);
  if (regra) return regra;

  const chave = process.env.NVIDIA_API_KEY;
  const modelo = process.env.NVIDIA_MODELO || "meta/llama-3.3-70b-instruct";
  if (!chave) {
    return {
      acao: "conversa",
      via: "regra",
      resposta:
        "Não entendi, e a interpretação por IA está desligada neste servidor (falta NVIDIA_API_KEY). " +
        "Tente algo direto como “azul claro”, “70%”, “efeito fogo” ou “desliga”. Mande /ajuda para a lista.",
    };
  }

  try {
    return await porIA(texto, chave, modelo);
  } catch (e) {
    const motivo = e instanceof Error ? e.message : "falha desconhecida";
    return {
      acao: "conversa",
      via: "regra",
      resposta:
        `Não entendi por regra e a IA não respondeu (${motivo}). ` +
        "Tente algo direto como “verde 50%”, “efeito onda” ou “desliga a fita”.",
    };
  }
}
