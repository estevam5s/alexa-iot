/**
 * Catálogo de fitas de LED.
 *
 * Até aqui o projeto conhecia duas: a WS2812B do guia original e a WS2811 que
 * apareceu na compra. Fixar duas opções obriga a mexer no código toda vez que
 * alguém aparece com outra fita — e "digital", "mágica" e "6803" são nomes que
 * as lojas usam para pelo menos cinco chips diferentes.
 *
 * Aqui cada fita declara o que o resto do sistema precisa saber para se
 * comportar: quantos fios, qual tensão, quantos LEDs formam um pixel, se o
 * relógio é separado do dado, e qual constante a FastLED espera. O painel, o
 * firmware e os diagramas passam a ler daqui em vez de decidir por conta.
 *
 * Nada disso é palpite de catálogo: são as características que mudam a fiação
 * ou o código. Fita que só muda de densidade ou de vedação não vira entrada
 * nova, vira um campo.
 */

export type TipoFita = "enderecavel" | "monocromatica";

export type Fita = {
  id: string;
  nome: string;
  /** Como o anúncio costuma chamar. É por aí que a pessoa procura. */
  apelidos: string[];
  tipo: TipoFita;
  tensao: 5 | 12 | 24;
  /** Fios que saem da fita, contando alimentação. */
  fios: 3 | 4;
  /** LEDs que acendem juntos e formam um pixel endereçável. */
  ledsPorPixel: number;
  /** Constante que a FastLED espera no template. Nulo quando não é endereçável. */
  chipFastled: string | null;
  /** Ordem das cores mais comum neste chip. Varia de lote e serve de ponto de partida. */
  ordemCores: string | null;
  /** Dado e relógio separados: precisa de dois GPIOs. */
  temRelogio: boolean;
  /** Miliamperes por pixel no branco pleno, para dimensionar a fonte. */
  maPorPixel: number;
  vantagem: string;
  limite: string;
  /** Como reconhecer que é esta, olhando a fita e o anúncio. */
  comoIdentificar: string;
};

export const FITAS: Fita[] = [
  {
    id: "ws2812b",
    nome: "WS2812B",
    apelidos: ["NeoPixel", "5050 RGB endereçável", "WS2812"],
    tipo: "enderecavel",
    tensao: 5,
    fios: 3,
    ledsPorPixel: 1,
    chipFastled: "WS2812B",
    ordemCores: "GRB",
    temRelogio: false,
    maPorPixel: 60,
    vantagem: "Cada LED é um pixel. É a que dá o efeito mais fino, LED a LED.",
    limite:
      "Cinco volts caem ao longo do fio: acima de 2 m é preciso injetar alimentação também na outra ponta.",
    comoIdentificar:
      "Três fios, e o anúncio diz 5V. O chip fica dentro do próprio LED, então não há circuito integrado separado na fita.",
  },
  {
    id: "ws2811",
    nome: "WS2811",
    apelidos: ["digital 6803", "fita mágica", "dream color", "RGB digital 12V"],
    tipo: "enderecavel",
    tensao: 12,
    fios: 3,
    ledsPorPixel: 3,
    chipFastled: "WS2811",
    ordemCores: "BRG",
    temRelogio: false,
    maPorPixel: 60,
    vantagem:
      "Doze volts caem muito menos ao longo do rolo: 5 m funcionam sem injetar energia no meio.",
    limite:
      "Três LEDs acendem juntos. Um rolo de 150 LEDs tem 50 pixels, e o efeito é mais grosso que na de 5V.",
    comoIdentificar:
      "Três fios e 12V. Repare no circuito integrado preto a cada três LEDs, e na marca de corte a cada grupo.",
  },
  {
    id: "ws2815",
    nome: "WS2815",
    apelidos: ["WS2815B", "12V endereçável pixel a pixel"],
    tipo: "enderecavel",
    tensao: 12,
    fios: 4,
    ledsPorPixel: 1,
    chipFastled: "WS2815",
    ordemCores: "RGB",
    temRelogio: false,
    maPorPixel: 18,
    vantagem:
      "Junta o melhor dos dois: 12V com um pixel por LED, e um dado reserva que mantém a fita acesa se um LED queimar.",
    limite: "Mais cara, e o quarto fio é o dado reserva, que muita gente esquece de ligar.",
    comoIdentificar:
      "Quatro fios em 12V, com um deles marcado BI ou BO. Não confunda com as de relógio: aqui o quarto fio é backup, não clock.",
  },
  {
    id: "sk6812",
    nome: "SK6812 RGBW",
    apelidos: ["RGBW endereçável", "NeoPixel RGBW"],
    tipo: "enderecavel",
    tensao: 5,
    fios: 3,
    ledsPorPixel: 1,
    chipFastled: "SK6812",
    ordemCores: "GRB",
    temRelogio: false,
    maPorPixel: 80,
    vantagem:
      "Tem um LED branco dedicado além do RGB. O branco sai branco de verdade, e não a mistura esverdeada das outras.",
    limite:
      "O canal branco é um quarto dado por pixel. Efeito escrito para RGB ignora esse canal e a fita fica mais apagada do que devia.",
    comoIdentificar: "Quatro pastilhas dentro de cada LED em vez de três. Anúncio diz RGBW ou RGBWW.",
  },
  {
    id: "apa102",
    nome: "APA102",
    apelidos: ["DotStar", "SK9822", "fita com clock"],
    tipo: "enderecavel",
    tensao: 5,
    fios: 4,
    ledsPorPixel: 1,
    chipFastled: "APA102",
    ordemCores: "BGR",
    temRelogio: true,
    maPorPixel: 60,
    vantagem:
      "Tem relógio próprio, então não depende de temporização exata. É a única que não sofre com a interrupção do Wi-Fi do ESP32.",
    limite: "Gasta dois GPIOs em vez de um, e custa bem mais caro por metro.",
    comoIdentificar: "Quatro fios em 5V, dois deles marcados CI e DI, ou CLK e DATA.",
  },
  {
    id: "lpd8806",
    nome: "LPD8806",
    apelidos: ["fita antiga com clock"],
    tipo: "enderecavel",
    tensao: 5,
    fios: 4,
    ledsPorPixel: 2,
    chipFastled: "LPD8806",
    ordemCores: "GRB",
    temRelogio: true,
    maPorPixel: 60,
    vantagem: "Também tem relógio próprio, e ainda aparece barata em estoque antigo.",
    limite: "Só 7 bits por cor: os tons escuros saem em degraus visíveis.",
    comoIdentificar: "Quatro fios e circuito integrado a cada dois LEDs. Anúncio costuma ser antigo.",
  },
  {
    id: "monocromatica",
    nome: "Monocromática 5050",
    apelidos: ["fita comum", "fita de sanca", "12V branco frio"],
    tipo: "monocromatica",
    tensao: 12,
    fios: 2,
    ledsPorPixel: 0,
    chipFastled: null,
    ordemCores: null,
    temRelogio: false,
    maPorPixel: 0,
    vantagem: "Barata, fácil de achar e aguenta trechos longos sem perder brilho.",
    limite: "Acende inteira, na cor que você comprou. Quem liga e desliga é o relé.",
    comoIdentificar: "Dois fios. Se tem só dois, não é endereçável, por mais que o anúncio diga digital.",
  },
] as unknown as Fita[];

export function acharFita(id: string | null | undefined): Fita | undefined {
  return FITAS.find((f) => f.id === id);
}

/**
 * Quantos pixels uma fita tem, a partir do que está escrito no anúncio.
 *
 * É a conta que mais confunde: numa fita de 12V os LEDs andam em grupo, e quem
 * declara 150 no firmware acaba com dois terços do rolo apagado.
 */
export function pixelsDe(fita: Fita, ledsPorMetro: number, metros: number): number {
  if (fita.tipo === "monocromatica") return 0;
  return Math.floor((ledsPorMetro * metros) / fita.ledsPorPixel);
}

/** Corrente no branco pleno, em ampères, para dimensionar a fonte. */
export function correnteDe(fita: Fita, pixels: number): number {
  return (pixels * fita.maPorPixel) / 1000;
}

/** A fonte que a montagem pede, já com a folga de praxe. */
export function fonteRecomendada(fita: Fita, pixels: number): string {
  if (fita.tipo === "monocromatica") return "12V, dimensionada pela potência da fita";
  const amperes = correnteDe(fita, pixels);
  // 30% de folga: fonte trabalhando no limite esquenta e envelhece rápido.
  const comFolga = Math.ceil(amperes * 1.3);
  return `${fita.tensao}V ${comFolga}A ou mais`;
}
