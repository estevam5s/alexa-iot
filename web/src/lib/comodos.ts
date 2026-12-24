/**
 * Cômodos da casa, e os aparelhos que moram em cada um.
 *
 * Nasceu de um caso concreto: uma residência tem mais de um ar-condicionado.
 * Enquanto havia um aparelho de cada tipo, o nome bastava para saber de quem se
 * estava falando — "Ar-condicionado" era O ar-condicionado. Com dois, o nome
 * sozinho vira ambíguo em todo lugar ao mesmo tempo: na lateral, no seletor do
 * painel, no histórico, e principalmente na Alexa, onde "Alexa, ligar o
 * ar-condicionado" passa a ter duas respostas possíveis e ela escolhe uma.
 *
 * A coluna `local` já existia no banco desde o começo e era só um texto
 * decorativo ao lado do nome. Este módulo a promove a eixo de organização, sem
 * schema novo: `local` continua texto livre — que é o certo, porque a lista de
 * cômodos de uma casa não cabe num enum e cada pessoa chama a sua de um jeito.
 *
 * O que este arquivo acrescenta é reconhecimento: dado o texto que a pessoa
 * escreveu, dizer que cômodo é aquele, com um ícone e uma ordem estável. Um
 * cômodo que não esteja na lista continua funcionando — ele só não ganha ícone
 * próprio, e aparece depois dos conhecidos.
 */

export type Comodo = {
  /** Chave estável, sem acento, para casar com o que o usuário digitou. */
  chave: string;
  nome: string;
  /** Chave em ICONES_PRODUTO/ICONES_COMODO; string porque este módulo é espelhado. */
  icone: string;
  /** Ordem em que os cômodos aparecem. Segue o percurso de uma casa, não o alfabeto. */
  ordem: number;
  /** Outros jeitos de escrever o mesmo cômodo. */
  sinonimos?: string[];
};

export const COMODOS: Comodo[] = [
  { chave: "sala", nome: "Sala", icone: "sofa", ordem: 1, sinonimos: ["living", "sala de estar", "estar"] },
  { chave: "cozinha", nome: "Cozinha", icone: "cooking-pot", ordem: 2, sinonimos: ["copa"] },
  { chave: "quarto", nome: "Quarto", icone: "bed", ordem: 3, sinonimos: ["dormitorio", "suite"] },
  { chave: "quarto-casal", nome: "Quarto do casal", icone: "bed-double", ordem: 4, sinonimos: ["suite master", "quarto principal"] },
  { chave: "escritorio", nome: "Escritório", icone: "lamp-desk", ordem: 5, sinonimos: ["home office", "office"] },
  { chave: "banheiro", nome: "Banheiro", icone: "shower-head", ordem: 6, sinonimos: ["lavabo"] },
  { chave: "varanda", nome: "Varanda", icone: "trees", ordem: 7, sinonimos: ["sacada", "terraco", "quintal"] },
  { chave: "garagem", nome: "Garagem", icone: "car-front", ordem: 8, sinonimos: ["estacionamento"] },
  { chave: "corredor", nome: "Corredor", icone: "door-open", ordem: 9, sinonimos: ["hall", "entrada"] },
  { chave: "bancada", nome: "Bancada", icone: "wrench", ordem: 10, sinonimos: ["oficina", "workbench"] },
];

/** Sem acento e sem caixa: é como o texto livre do usuário vira chave. */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Que cômodo é este texto?
 *
 * Casa por prefixo, e não por igualdade, porque na prática as pessoas escrevem
 * "Quarto da Ana" e "Sala de TV". O prefixo acerta os dois sem exigir que
 * ninguém aprenda uma nomenclatura — e quando não acerta, devolve `undefined`,
 * que o chamador trata como "cômodo próprio, sem ícone".
 */
export function acharComodo(local?: string | null): Comodo | undefined {
  if (!local) return undefined;
  const alvo = normalizar(local);
  if (!alvo) return undefined;

  return COMODOS.find((c) => {
    const nomes = [c.chave, normalizar(c.nome), ...(c.sinonimos ?? []).map(normalizar)];
    return nomes.some((n) => alvo === n || alvo.startsWith(`${n} `) || alvo.startsWith(`${n}-`));
  });
}

export type GrupoDeComodo<T> = {
  /** O texto como a pessoa escreveu — é ele que aparece na tela. */
  rotulo: string;
  comodo?: Comodo;
  itens: T[];
};

/**
 * Agrupa aparelhos por cômodo, na ordem em que se anda pela casa.
 *
 * Aparelho sem `local` cai num grupo "Sem cômodo" no fim, e isso é de
 * propósito: some-lo esconderia aparelho, e misturá-lo com os outros faria a
 * pessoa achar que definiu um cômodo que não definiu.
 */
export function agruparPorComodo<T extends { local?: string | null }>(
  itens: T[],
): GrupoDeComodo<T>[] {
  const grupos = new Map<string, GrupoDeComodo<T>>();

  for (const item of itens) {
    const rotulo = item.local?.trim() || "Sem cômodo";
    const existente = grupos.get(rotulo);
    if (existente) {
      existente.itens.push(item);
    } else {
      grupos.set(rotulo, { rotulo, comodo: acharComodo(item.local), itens: [item] });
    }
  }

  return [...grupos.values()].sort((a, b) => {
    // "Sem cômodo" sempre por último, mesmo que o alfabeto discorde.
    if (a.rotulo === "Sem cômodo") return 1;
    if (b.rotulo === "Sem cômodo") return -1;
    const oa = a.comodo?.ordem ?? 90;
    const ob = b.comodo?.ordem ?? 90;
    return oa === ob ? a.rotulo.localeCompare(b.rotulo, "pt-BR") : oa - ob;
  });
}

/**
 * Vale a pena agrupar esta lista?
 *
 * Com dois aparelhos em dois cômodos, os cabeçalhos custam mais espaço do que
 * economizam em confusão. A partir de dois cômodos E três aparelhos, agrupar
 * passa a ser o que responde "qual deles é o da sala".
 */
export function valeAgrupar<T extends { local?: string | null }>(itens: T[]): boolean {
  if (itens.length < 3) return false;
  return new Set(itens.map((i) => i.local?.trim() || "")).size > 1;
}

/**
 * O nome que a Alexa vai ouvir, para um aparelho num cômodo.
 *
 * Com dois ar-condicionados, "Alexa, ligar o ar-condicionado" é uma frase com
 * duas respostas possíveis — e a Alexa escolhe uma, sem avisar que havia
 * dúvida. Quem resolve isso não é o firmware nem este painel: é o NOME
 * cadastrado no Sinric Pro, que precisa ser único e falável.
 *
 * "Ar da sala" ganha de "Ar-condicionado 2" por um motivo prático: ninguém fala
 * o segundo em voz alta, e a Alexa transcreve número como palavra de um jeito
 * que raramente casa.
 */
export function nomeParaVoz(nome: string, local?: string | null): string {
  const comodo = acharComodo(local);
  if (!local?.trim()) return nome;

  // Já tem o cômodo no nome: não repetir ("Ar da sala da sala").
  if (normalizar(nome).includes(normalizar(local))) return nome;

  const curto = nome.replace(/-condicionado/i, "").trim();
  return `${curto} d${comodo?.nome.match(/^[AEIOU]/i) ? "o" : "a"} ${(comodo?.nome ?? local).toLowerCase()}`;
}
