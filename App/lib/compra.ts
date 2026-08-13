/**
 * Guia de compra da fita, espelhando o que o painel web mostra.
 *
 * O conteúdo é duplicado entre os dois projetos de propósito: são bundles
 * separados, e um pacote compartilhado só para duas listas de texto custaria
 * mais manutenção do que copiar quando muda.
 */

export type OpcaoFita = {
  id: "ws2812" | "monocromatica";
  nome: string;
  resumo: string;
  procurePor: string[];
  preco: string;
  vantagens: string[];
  limites: string[];
  recomendada: boolean;
};

export const OPCOES_FITA: OpcaoFita[] = [
  {
    id: "ws2812",
    nome: "WS2812B 5V endereçável",
    resumo:
      "Cada LED tem um controlador dentro e obedece a um comando próprio. É a que o projeto usa para cor, brilho e efeitos.",
    procurePor: ["Fita WS2812B 5V 60 LEDs/m", "Fita LED endereçável WS2812B IP30 1 metro"],
    preco: "R$ 45 a R$ 90 o metro com 60 LEDs",
    vantagens: [
      "Cor livre, brilho e efeitos.",
      "Um fio de dados só, sem relé nem driver.",
      "Corta a cada LED, no tamanho exato do móvel.",
    ],
    limites: [
      "60 LEDs no branco pleno puxam 3,6 A: precisa de fonte 5V de 3 A ou mais.",
      "Acima de 2 m, injete alimentação também na outra ponta.",
      "Não aceita ser alimentada pelo pino 5V do ESP32.",
    ],
    recomendada: true,
  },
  {
    id: "monocromatica",
    nome: "Fita 5050 12V de cor única",
    resumo:
      "A fita comum de vitrine e sanca. Acende inteira, na cor que você comprou, e quem liga e desliga é o relé.",
    procurePor: ["Fita LED 5050 12V branco frio rolo 5 metros"],
    preco: "R$ 35 a R$ 70 o rolo de 5 m, mais a fonte",
    vantagens: [
      "Barata por metro e fácil de achar.",
      "Aguenta trechos longos sem perder brilho.",
      "É o mesmo circuito da cafeteira, bom para aprender relé.",
    ],
    limites: [
      "Sem cor e sem efeito: só liga e desliga.",
      "Precisa do módulo relé e de fonte de 12V.",
      "Cinco metros puxam cerca de 70 W, o que pede 12V 7A.",
    ],
    recomendada: false,
  },
];

export type Loja = { nome: string; tipo: string; busca: string; nota: string };

export const LOJAS_FITA: Loja[] = [
  {
    nome: "FilipeFlop",
    tipo: "loja nacional",
    busca: "https://www.filipeflop.com/?s=ws2812b",
    nota: "Descrição técnica correta. Costuma ser a mais cara.",
  },
  {
    nome: "Eletrogate",
    tipo: "loja nacional",
    busca: "https://www.eletrogate.com/busca?busca=ws2812b",
    nota: "Bom meio-termo de preço e prazo.",
  },
  {
    nome: "Usinainfo",
    tipo: "loja nacional",
    busca: "https://www.usinainfo.com.br/busca?busca=ws2812b",
    nota: "Costuma ter a fita em metro avulso.",
  },
  {
    nome: "Baú da Eletrônica",
    tipo: "loja nacional",
    busca: "https://www.baudaeletronica.com.br/catalogsearch/result/?q=ws2812b",
    nota: "Boa para fechar a lista inteira num pedido só.",
  },
  {
    nome: "Mercado Livre",
    tipo: "marketplace",
    busca: "https://lista.mercadolivre.com.br/ws2812b-5v",
    nota: "Chega rápido. Confira se o anúncio diz WS2812B e 5V.",
  },
  {
    nome: "Amazon",
    tipo: "marketplace",
    busca: "https://www.amazon.com.br/s?k=fita+led+ws2812b+5v",
    nota: "Devolução simples se vier com LED queimado.",
  },
  {
    nome: "AliExpress",
    tipo: "importado",
    busca: "https://pt.aliexpress.com/w/wholesale-ws2812b-5v.html",
    nota: "Metade do preço, três a seis semanas de espera.",
  },
];

export const CONFERIR_ANTES_DE_COMPRAR = [
  {
    titulo: "Diz WS2812B e 5V, não 12V",
    texto:
      "A WS2815 de 12V é parecida e incompatível com esta fiação. 'RGB 12V' sozinho é fita comum, que precisa de controlador.",
  },
  {
    titulo: "Densidade de 60 LEDs por metro",
    texto: "Existem de 30, 60, 100 e 144. A de 60 equilibra luz e consumo.",
  },
  {
    titulo: "IP30 para dentro de casa",
    texto: "IP30 é a nua e a mais fácil de soldar. Só compre vedada para área molhada.",
  },
  {
    titulo: "Compre a fonte junto",
    texto:
      "5V 3A com plugue P4, ou 5A acima de um metro. Carregador de celular não serve.",
  },
  {
    titulo: "Um metro já basta para a banca",
    texto: "Sessenta LEDs demonstram todos os efeitos do projeto.",
  },
];
