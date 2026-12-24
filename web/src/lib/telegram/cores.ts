/**
 * Cores por nome, em português.
 *
 * Existe porque "qualquer cor" só é verdade se o sistema entender como as
 * pessoas falam. Ninguém pede `#FF7F50` — pede coral, pede salmão, pede "azul
 * bebê". São 180 nomes, e com os modificadores de intensidade abaixo eles viram
 * mais de mil pedidos distintos antes de a IA precisar opinar.
 *
 * Os valores são pensados para FONTE DE LUZ, não para tela. Cor de interface
 * tem os três canais acesos e sai lavada num LED — foi o que fez o "vermelho"
 * do painel acender salmão até a paleta ser saturada. Aqui, tudo que tem nome
 * de cor pura é puro; os tons quebrados são quebrados de propósito, porque
 * "areia" e "champanhe" precisam mesmo dos três canais.
 */

export const CORES: Record<string, string> = {
  // primárias e secundárias
  vermelho: "#FF0000",
  verde: "#00FF00",
  azul: "#0000FF",
  amarelo: "#FFFF00",
  ciano: "#00FFFF",
  magenta: "#FF00FF",
  branco: "#FFFFFF",

  // vermelhos
  escarlate: "#FF2400",
  carmesim: "#DC143C",
  rubi: "#E0115F",
  vinho: "#8B0020",
  bordo: "#800020",
  cereja: "#DE3163",
  tomate: "#FF3300",
  coral: "#FF7F50",
  salmao: "#FA8072",
  salmão: "#FA8072",
  terracota: "#E2725B",
  tijolo: "#B22222",
  sangue: "#8A0303",
  framboesa: "#C72C48",
  morango: "#FC5A8D",

  // laranjas e âmbares
  laranja: "#FF6A00",
  tangerina: "#F28500",
  abobora: "#FF7518",
  abóbora: "#FF7518",
  cenoura: "#ED9121",
  ambar: "#FFBF00",
  âmbar: "#FFBF00",
  mel: "#FFB300",
  caramelo: "#C68E17",
  ferrugem: "#B7410E",
  papaia: "#FF9E2C",
  pessego: "#FFB07C",
  pêssego: "#FFB07C",
  damasco: "#FBCEB1",

  // amarelos
  ouro: "#FFD700",
  dourado: "#FFD700",
  mostarda: "#FFDB58",
  milho: "#FBEC5D",
  limao: "#DFFF00",
  limão: "#DFFF00",
  canario: "#FFEF00",
  canário: "#FFEF00",
  manteiga: "#FFF1B5",
  champanhe: "#F7E7CE",
  areia: "#E3C08D",
  trigo: "#F5DEB3",
  creme: "#FFFDD0",
  marfim: "#FFFFF0",
  palha: "#FFE0B2",

  // verdes
  lima: "#BFFF00",
  "verde musgo": "#556B2F",
  "verde limao": "#DFFF00",
  "verde agua": "#7FFFD4",
  "verde militar": "#4B5320",
  "rosa choque": "#FF00A0",
  "rosa bebe": "#FFC0CB",
  esmeralda: "#00C957",
  jade: "#00A86B",
  menta: "#3EB489",
  hortela: "#4FFFB0",
  hortelã: "#4FFFB0",
  musgo: "#556B2F",
  oliva: "#808000",
  abacate: "#568203",
  pistache: "#93C572",
  grama: "#3FA34D",
  floresta: "#014421",
  militar: "#4B5320",
  neon: "#39FF14",
  primavera: "#00FF7F",

  // azuis e ciânicos
  turquesa: "#00E5C0",
  agua: "#00FFEF",
  água: "#00FFEF",
  aquamarine: "#7FFFD4",
  petroleo: "#005F6A",
  petróleo: "#005F6A",
  teal: "#008080",
  celeste: "#4FC3F7",
  ceu: "#5AB9EA",
  céu: "#5AB9EA",
  // Compostos vivem como chave inteira. "bebê" sozinho não é cor, e deixá-lo
  // solto fazia "azul bebê" casar com "azul" e devolver azul puro — o teste
  // pegou isso.
  "azul bebe": "#89CFF0",
  "azul bebê": "#89CFF0",
  "azul marinho": "#001F5B",
  "azul royal": "#2B4FCF",
  "azul petroleo": "#005F6A",
  "azul piscina": "#00C8D7",
  cobalto: "#0047AB",
  royal: "#2B4FCF",
  safira: "#0F52BA",
  marinho: "#001F5B",
  meianoite: "#101E4A",
  denim: "#1560BD",
  oceano: "#0077BE",
  gelo: "#C6E6F5",

  // roxos e violetas
  roxo: "#A000FF",
  violeta: "#8F00FF",
  purpura: "#800080",
  púrpura: "#800080",
  indigo: "#5000FF",
  índigo: "#5000FF",
  lavanda: "#B57EDC",
  lilas: "#C8A2C8",
  lilás: "#C8A2C8",
  ametista: "#9966CC",
  orquidea: "#DA70D6",
  orquídea: "#DA70D6",
  berinjela: "#4B0F52",
  uva: "#6F2DA8",
  malva: "#E0B0FF",

  // rosas
  rosa: "#FF1493",
  pink: "#FF1493",
  fucsia: "#FF00A0",
  fúcsia: "#FF00A0",
  chiclete: "#FF69B4",
  algodaodoce: "#FFBCD9",
  blush: "#FFA0A8",
  nude: "#E8C4B8",
  rose: "#FF66A3",

  // neutros e quentes de iluminação
  quente: "#FFB74D",
  neutro: "#FFE4C4",
  frio: "#DDEEFF",
  luzdodia: "#F5F9FF",
  velas: "#FF9F45",
  fogueira: "#FF6A2A",
  brasa: "#FF4500",
  bronze: "#CD7F32",
  cobre: "#B87333",
  chocolate: "#7B3F00",
  cafe: "#4B3621",
  café: "#4B3621",
  madeira: "#966F33",

  // temas que as pessoas pedem por nome
  natal: "#FF0000",
  halloween: "#FF6A00",
  brasil: "#00FF00",
  festa: "#FF00FF",
  cinema: "#1A0033",
  leitura: "#FFD9A0",
  foco: "#F5F9FF",
  relaxar: "#FF8C42",
  romantico: "#FF2D6F",
  romântico: "#FF2D6F",
};

/**
 * Modificadores que multiplicam o dicionário.
 *
 * "azul claro" e "azul bem escuro" são pedidos diferentes de "azul", e tratá-los
 * como o mesmo é o tipo de resposta que faz a pessoa desistir de falar natural.
 */
const INTENSIDADES: { termos: string[]; fator: number }[] = [
  { termos: ["bem escuro", "escurissimo", "bem fraco"], fator: 0.35 },
  { termos: ["escuro", "escura", "fraco", "fraca", "suave"], fator: 0.6 },
  { termos: ["bem claro", "clarissimo", "claro", "clara", "clarinho"], fator: 1.35 },
];

/**
 * "Forte" não é "claro".
 *
 * Estavam no mesmo balde, e o teste mostrou o estrago: "vermelho forte" saía
 * #FFB3B3, um rosa claro. Clarear empurra os canais para o branco, e para uma
 * cor que já está no máximo isso só lava. Quem pede forte quer MAIS cor, então
 * o caminho é o contrário — afastar os canais, derrubando o que já é baixo.
 */
const SATURAR = ["forte", "vibrante", "intenso", "puro", "berrante", "vivo"];

function aplicarFator(hex: string, fator: number): string {
  const n = parseInt(hex.slice(1), 16);
  const canais = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    // Clarear puxando para o branco em vez de só multiplicar: multiplicar um
    // canal que já está em 255 não clareia nada, e "vermelho claro" continuaria
    // vermelho puro.
    fator > 1
      ? Math.round(c + (255 - c) * (fator - 1))
      : Math.round(c * fator),
  );
  return montar(canais);
}

function saturar(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const canais = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const maior = Math.max(...canais);
  if (maior === 0) return hex;
  // Cada canal se afasta do maior: o dominante vai a 255 e os outros encolhem
  // na mesma proporção. Vermelho puro continua vermelho puro em vez de virar
  // rosa, e um tom quebrado fica mais decidido.
  return montar(canais.map((c) => Math.round((c / maior) * (c / maior) * 255)));
}

function montar(canais: number[]) {
  return (
    "#" +
    canais
      .map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, "0").toUpperCase())
      .join("")
  );
}

function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/**
 * Acha a cor num pedido em texto livre.
 *
 * Aceita hexadecimal direto, nome do dicionário e nome com modificador. Devolve
 * null quando não há cor no texto — e é isso que deixa "liga a fita" seguir sem
 * inventar uma cor que ninguém pediu.
 */
export function corDoTexto(texto: string): string | null {
  const t = semAcento(texto.toLowerCase());

  const hex = t.match(/#?\b([0-9a-f]{6})\b/);
  if (hex) return `#${hex[1].toUpperCase()}`;

  // Do nome mais longo para o mais curto: sem isso "azul bebe" casaria com
  // "azul" e o "bebe" viraria ruído.
  const nomes = Object.keys(CORES).sort((a, b) => b.length - a.length);
  const achado = nomes.find((n) => new RegExp(`\\b${semAcento(n)}\\b`).test(t));
  if (!achado) return null;

  const base = CORES[achado];

  if (SATURAR.some((s) => new RegExp(`\\b${s}\\b`).test(t))) return saturar(base);

  // Do termo mais longo para o mais curto: "bem escuro" precisa vencer
  // "escuro", que está contido nele.
  const intensidade = INTENSIDADES.slice()
    .sort(
      (a, b) =>
        Math.max(...b.termos.map((x) => x.length)) - Math.max(...a.termos.map((x) => x.length)),
    )
    .find((i) => i.termos.some((termo) => t.includes(semAcento(termo))));

  return intensidade ? aplicarFator(base, intensidade.fator) : base;
}

/** Nome mais próximo de um hexadecimal, para o bot responder em português. */
export function nomeDaCor(hex: string): string {
  const alvo = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(alvo >> 16) & 255, (alvo >> 8) & 255, alvo & 255];

  let melhor = hex;
  let menor = Infinity;
  for (const [nome, valor] of Object.entries(CORES)) {
    const n = parseInt(valor.slice(1), 16);
    const d =
      ((n >> 16) & 255) - r === 0 ? 0 : Math.pow(((n >> 16) & 255) - r, 2);
    const dist = d + Math.pow(((n >> 8) & 255) - g, 2) + Math.pow((n & 255) - b, 2);
    if (dist < menor) {
      menor = dist;
      melhor = nome;
    }
  }
  // Longe demais de tudo: melhor dizer o hexadecimal que dar um nome errado.
  return menor > 12000 ? hex : melhor;
}

export const TOTAL_CORES = Object.keys(CORES).length;
