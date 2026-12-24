/**
 * Qual aparelho a pessoa quis dizer.
 *
 * Isto era três linhas dentro do `tratar.ts`, e funcionava enquanto havia dois
 * aparelhos: o que tinha `saida === "ws2812"` era a fita, e o outro era a
 * cafeteira. Com quatro, a segunda metade dessa regra quebrou em silêncio —
 * "desliga a cafeteira" passou a casar com o primeiro aparelho que não fosse
 * fita, que pode ser o ar-condicionado ou a cortina. O usuário só descobriria
 * indo até a cozinha.
 *
 * A regra agora é por apelido, e a ordem importa: quem tem mais palavras
 * distintivas é testado primeiro. "ar" é um caso à parte — é curto demais para
 * casar por prefixo dentro de outra palavra, e por isso só vale isolado ou
 * seguido de "condicionado".
 *
 * Nada disto substitui o nome cadastrado: se a pessoa chamou o aparelho de
 * "Luz da varanda", o nome continua funcionando. Os apelidos existem porque
 * ninguém lembra o nome exato que cadastrou seis meses atrás.
 */

export type AparelhoDoBot = {
  id: string;
  nome: string;
  slug: string;
  saida: string;
  local?: string | null;
};

/** Apelidos por slug de projeto, do mais específico para o mais genérico. */
const APELIDOS: { slug: string; palavras: string[] }[] = [
  { slug: "cafeteira", palavras: ["cafeteira", "cafezinho", "expresso", "cafe"] },
  {
    slug: "ar-condicionado",
    palavras: ["ar condicionado", "ar-condicionado", "arcondicionado", "climatizador", "split"],
  },
  { slug: "cortina", palavras: ["cortina", "persiana", "blackout"] },
  { slug: "fita-led", palavras: ["fita", "led", "luz", "lampada", "iluminacao", "abajur"] },
];

function normalizar(t: string) {
  return t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** O slug do projeto que este texto menciona, se mencionar algum. */
export function slugMencionado(texto: string): string | null {
  const t = normalizar(texto);
  if (!t) return null;

  for (const { slug, palavras } of APELIDOS) {
    if (palavras.some((p) => t.includes(p))) return slug;
  }

  // "ar" sozinho: só como palavra inteira. Sem isto, "desligar" contém "ar" e
  // toda ordem viraria comando de ar-condicionado.
  if (/\bar\b/.test(t)) return "ar-condicionado";

  return null;
}

/**
 * Escolhe o aparelho de um pedido.
 *
 * A ordem de desempate é deliberada:
 *  1. o slug do projeto, que é o mais confiável;
 *  2. o nome cadastrado, para quem batizou o aparelho;
 *  3. o cômodo, que é o que resolve "o ar da sala" quando há dois;
 *  4. a fita, que é o aparelho que a pessoa mexe o dia todo;
 *  5. o primeiro da lista, para não devolver nada quando não há fita.
 */
export function escolherAparelho<T extends AparelhoDoBot>(
  lista: T[],
  pedido?: string | null,
): T | undefined {
  if (lista.length === 0) return undefined;

  const t = normalizar(pedido ?? "");

  if (t) {
    const slug = slugMencionado(t);

    // Com o cômodo no pedido, ele desempata entre aparelhos do mesmo tipo — é
    // o caso de dois ar-condicionados na mesma casa.
    const doComodo = lista.find(
      (d) => d.local && t.includes(normalizar(d.local)) && (!slug || d.slug === slug),
    );
    if (doComodo) return doComodo;

    if (slug) {
      const doSlug = lista.filter((d) => d.slug === slug);
      if (doSlug.length > 0) return doSlug[0];
    }

    const peloNome = lista.find((d) => normalizar(d.nome).includes(t.slice(0, 5)));
    if (peloNome) return peloNome;
  }

  return lista.find((d) => d.saida === "ws2812") ?? lista[0];
}

/**
 * Há mais de um aparelho que casa com este pedido?
 *
 * Existe para o bot poder perguntar em vez de escolher. Com dois
 * ar-condicionados, "liga o ar" tem duas respostas certas, e adivinhar uma
 * delas é o comportamento que faz alguém desistir do bot.
 */
export function ambiguos<T extends AparelhoDoBot>(lista: T[], pedido?: string | null): T[] {
  const slug = slugMencionado(pedido ?? "");
  if (!slug) return [];

  const candidatos = lista.filter((d) => d.slug === slug);
  if (candidatos.length < 2) return [];

  // Se o cômodo foi dito, não há ambiguidade.
  const t = normalizar(pedido ?? "");
  const comComodo = candidatos.filter((d) => d.local && t.includes(normalizar(d.local)));
  return comComodo.length === 1 ? [] : candidatos;
}
