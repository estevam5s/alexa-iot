/**
 * Os produtos do projeto, num lugar só.
 *
 * "Produto" aqui não é o aparelho cadastrado no banco: é o projeto completo —
 * o que ele faz, o que precisa comprar, como monta, o que a Alexa entende e
 * qual firmware roda. Um aparelho pode sair da tomada; o produto continua
 * existindo, e é dele que a documentação fala.
 *
 * A separação importa porque as duas coisas divergem: a placa da cafeteira está
 * gravada com o ar-condicionado desde 21/08/2026, e mesmo assim o produto
 * "Cafeteira" segue documentado e montável.
 *
 * Espelhado em App/lib/produtos.ts.
 */

import type { TipoDeVoz } from "@/lib/comandos-voz";
import {
  MATERIAIS_AR,
  MATERIAIS_CORTINA,
  MATERIAIS_TOMADA,
  MATERIAIS_WS2811,
  PASSOS_AR,
  PASSOS_CORTINA,
  PASSOS_TOMADA,
  PASSOS_WS2811,
  SINTOMAS_AR,
  SINTOMAS_CORTINA,
  SINTOMAS_TOMADA,
  SINTOMAS_WS2812,
  type Material,
  type PassoGuia,
  type SintomaGuia,
} from "@/lib/guia-montagem";

export type SlugProduto = "fita-led" | "cafeteira" | "ar-condicionado" | "cortina";

export type Produto = {
  slug: SlugProduto;
  nome: string;
  /** Chave em ICONES_PRODUTO. String e não componente: este módulo é espelhado
   *  no app, onde os ícones vêm de outra biblioteca. */
  icone: string;
  /**
   * `funcionando` é o que já foi montado e ligado. `parcial` é o que roda mas
   * ainda não faz o principal. A distinção é a mesma do catálogo de
   * integrações, e existe porque compilar não é funcionar.
   */
  estado: "funcionando" | "parcial";
  /** O que o selo diz, em uma expressão. */
  selo: string;
  resumo: string;
  chamada: string;
  tipoVoz: TipoDeVoz;
  /** Tipo do device no Sinric Pro, que é o que habilita as frases. */
  sinric: string;
  /** Pastas de firmware, na ordem em que fazem sentido ler. */
  firmware: string[];
  gravar: string;
  foto: string;
  fotoAlt: string;
  fotoLegenda: string;
  /** Como funciona, em parágrafos. */
  comoFunciona: string[];
  /** Ficha técnica: o que dá para conferir com um número. */
  numeros: { rotulo: string; valor: string }[];
  materiais: Material[];
  passos: PassoGuia[];
  sintomas: SintomaGuia[];
  /** Verdade desconfortável do produto, dita antes de alguém descobrir sozinho. */
  ressalva: string;
};

export const PRODUTOS: Produto[] = [
  {
    slug: "fita-led",
    nome: "Fita de LED endereçável",
    icone: "palette",
    estado: "funcionando",
    selo: "montada e acesa",
    resumo: "Cor, brilho e seis efeitos, por voz ou pelo painel.",
    chamada:
      "Cada LED da fita tem um controlador próprio e obedece sozinho. É o que permite " +
      "arco-íris, onda e fogo — coisas que uma fita comum, ligada por relé, nunca faria.",
    tipoVoz: "fita",
    sinric: "Smart Light Bulb",
    firmware: ["firmware/luz-rgb", "firmware/diagnostico-fita"],
    gravar: "./scripts/gravar.sh rgb",
    foto: "/ligacao-ws2811.jpg",
    fotoAlt:
      "Diagrama passo a passo: fonte de 12V, adaptador P4, protoboard, resistor de 330 ohm, ESP32 e fita WS2811",
    fotoLegenda:
      "Clique para ampliar. Os números são a ordem de montagem, e a fonte só entra na tomada no último.",
    comoFunciona: [
      "O ESP32 fala com a fita por um fio só, o de dado. Cada bit é um pulso medido em centenas de nanossegundos, então quem gera o sinal é o periférico RMT do chip, e não um laço em C — um laço interrompido pelo Wi-Fi erraria o tempo e a fita ficaria apagada com o firmware achando que escreveu.",
      "Energia e dado são coisas separadas. A fita de 12 V puxa da fonte, e o ESP32 só empresta o terra e o pulso. O fio vermelho da fonte nunca encosta na placa.",
      "A cor passa por correção de gama antes de ir para a fita. Sem isso, um turquesa pedido no painel sai lavado: o olho enxerga brilho em curva e o LED responde em reta.",
    ],
    numeros: [
      { rotulo: "Chip", valor: "WS2811 em fita de 12 V" },
      { rotulo: "Pino de dado", valor: "GPIO 13" },
      { rotulo: "Efeitos", valor: "6, mais a cor sólida" },
      { rotulo: "Biblioteca", valor: "FastLED 3.7.8, presa de propósito" },
    ],
    materiais: MATERIAIS_WS2811,
    passos: PASSOS_WS2811,
    sintomas: SINTOMAS_WS2812,
    ressalva:
      "A fita desta bancada acendeu ligada direto no GPIO 13, sem conversor de nível. Isso " +
      "não é regra: o WS2811 quer cerca de 3,5 V para ler um 1, e os 3,3 V do ESP32 ficam na " +
      "fronteira. Pode cair dos dois lados. Teste antes de comprar o 74AHCT125 — e desconfie " +
      "de quem diagnosticar conversor de nível sem ter ligado.",
  },
  {
    slug: "cafeteira",
    nome: "Cafeteira",
    icone: "coffee",
    estado: "funcionando",
    selo: "montada e ligada",
    resumo: "Um relé no cabo de força, e café por voz.",
    chamada:
      "O projeto mais simples dos três, e o único que toca a rede elétrica. O ESP32 fecha " +
      "um contato e a cafeteira liga — é literalmente o que a sua mão faria no botão.",
    tipoVoz: "rele",
    sinric: "Switch",
    firmware: ["firmware/cafeteira", "firmware/diagnostico-rele"],
    gravar: "./scripts/gravar.sh cafeteira",
    foto: "/setup-cafeteira.jpg",
    fotoAlt:
      "Montagem completa: Alexa, ESP32, módulo relé chaveando a fase e cafeteira ligada na tomada",
    fotoLegenda:
      "Clique para ampliar. Repare que só o fio de fase passa pelo relé: neutro e terra vão direto para a cafeteira.",
    comoFunciona: [
      "O relé isola eletricamente os dois mundos: de um lado o ESP32 com 3,3 V, do outro a rede com 127 V, e entre eles uma bobina e um contato que não se tocam. É por isso que ele existe, e é por isso que não se substitui por um transistor.",
      "Só a fase passa pelo relé. O neutro vai direto para a cafeteira — chavear o neutro deixaria o aparelho energizado por dentro mesmo aparentando estar desligado, que é o erro clássico e o perigoso.",
      "O firmware usa o contato NO, não o NC. Com NO, um ESP32 desligado ou reiniciando deixa a cafeteira desligada; com NC ela ligaria sozinha a cada queda de energia, e cafeteira é aparelho que esquenta.",
    ],
    numeros: [
      { rotulo: "Saída", valor: "módulo relé de 1 canal, GPIO 26" },
      { rotulo: "Carga", valor: "rede elétrica, 127 V" },
      { rotulo: "Corrente típica", valor: "800 W em 127 V ≈ 6,3 A" },
      { rotulo: "Contato", valor: "NO, com o neutro passando direto" },
    ],
    materiais: MATERIAIS_TOMADA,
    passos: PASSOS_TOMADA,
    sintomas: SINTOMAS_TOMADA,
    ressalva:
      "Este é o único produto em que um erro não queima um componente: causa choque ou " +
      "incêndio. Trabalhe com o plugue fora da tomada, use conectores aparafusados e feche " +
      "tudo numa caixa antes de energizar. Se não se sentir seguro, uma tomada inteligente " +
      "pronta faz o mesmo, e o software daqui não muda.",
  },
  {
    slug: "ar-condicionado",
    nome: "Ar-condicionado",
    icone: "air-vent",
    estado: "parcial",
    selo: "gravado, esperando o LED IR",
    resumo: "O ESP32 imita o controle remoto por infravermelho.",
    chamada:
      "O único dos três que não corta energia nem acende nada: ele fala. Um LED " +
      "infravermelho manda o mesmo pacote que o controle original manda, e o aparelho não " +
      "distingue quem falou — é o que permite mudar temperatura, modo e ventilador.",
    tipoVoz: "ar",
    sinric: "Window AC Unit",
    firmware: ["firmware/integracoes/ar-condicionado", "firmware/integracoes/ar-descobrir"],
    gravar: "./scripts/projeto-da-placa.sh ar",
    foto: "/setup-ar-rele.jpg",
    fotoAlt: "Ligação do ESP32 a um módulo relé, com o aparelho na tomada",
    fotoLegenda:
      "Clique para ampliar. Este é o caminho por relé, o alternativo: liga e desliga, e nada além. O recomendado é o infravermelho, descrito abaixo.",
    comoFunciona: [
      "Controle de ar não manda \"aumente um grau\": ele transmite a configuração inteira a cada toque, e o aparelho aceita o pacote todo. Por isso qualquer mudança aqui reenvia temperatura, modo e ventilador juntos.",
      "O LED infravermelho não vai direto no GPIO. O pino entrega uns 12 mA e o LED precisa de 50 a 100 mA para atravessar a sala; com um transistor no meio, ele funciona da posição real, e sem ele funciona a 20 cm na bancada e falha apontado para o aparelho.",
      "Marca não determina protocolo. Um aparelho da Green pode falar GREE, COOLIX ou outro, porque os vendidos no Brasil são remarcados e trocam de placa entre lotes. Descobrir leva dois minutos com um receptor; adivinhar leva uma tarde.",
    ],
    numeros: [
      { rotulo: "Emissor", valor: "LED IR 940 nm no GPIO 4, com 2N2222" },
      { rotulo: "Protocolos", valor: "7 comuns no Brasil, via IRremoteESP8266" },
      { rotulo: "Faixa", valor: "16 a 30 °C" },
      { rotulo: "Placa", valor: "a mesma da cafeteira, alternada por script" },
    ],
    materiais: MATERIAIS_AR,
    passos: PASSOS_AR,
    sintomas: SINTOMAS_AR,
    ressalva:
      "Infravermelho é de mão única: o ESP32 fala e o aparelho não responde. Se alguém usar " +
      "o controle físico, o painel fica desatualizado até o próximo comando. Isso é o meio, " +
      "não defeito — e o comando continua absoluto, porque pedir 22 graus resulta em 22 " +
      "graus, não importa o que o aparelho pensava.",
  },
  {
    slug: "cortina",
    nome: "Cortina motorizada",
    icone: "blinds",
    estado: "parcial",
    selo: "placa rodando, motor por ligar",
    resumo: "Abre, fecha e para em qualquer porcentagem.",
    chamada:
      "O primeiro aparelho do projeto que não roda num ESP32. O firmware é o mesmo, o painel " +
      "é o mesmo e o banco é o mesmo — o que mudou coube num arquivo de compatibilidade, e é " +
      "isso que este produto existe para mostrar.",
    tipoVoz: "cortina",
    sinric: "Blinds",
    firmware: ["firmware/integracoes/cortina", "firmware/uno-r4-wifi"],
    gravar: "PLACA=r4 ./scripts/gravar.sh cortina",
    foto: "/setup-cortina.png",
    fotoAlt:
      "Diagrama da cortina motorizada: Alexa, Arduino UNO R4 WiFi, módulo relé, fonte de 5V e o motor no trilho, com as seis ligações identificadas por cor",
    fotoLegenda:
      "Clique para ampliar. Só a fase passa pelo relé; o neutro vai direto ao motor, como na cafeteira e pelo mesmo motivo.",
    comoFunciona: [
      "A posição sai do tempo, não de um encoder. O firmware guarda quanto o motor leva do fechado ao aberto e usa isso para posicionar: pedir 40% é ligar o motor por 40% do curso. Perde-se alguns por cento de precisão e ganha-se uma montagem que dispensa hardware a mais e um zero conhecido.",
      "A referência se conserta sozinha. Mandar fechar não anda a diferença calculada: anda o curso inteiro mais uma folga, até bater no fim de curso mecânico. É por isso que um movimento interrompido no meio não desalinha a cortina para sempre.",
      "A voz direta não existe nesta placa, e não é montagem malfeita. A SinricPro declara suportar esp8266, esp32 e rp2040; o Renesas do UNO R4 não está na lista e a biblioteca nem compila para ele. O comando pelo painel e pelo aplicativo funciona igual, porque esse caminho é MQTT.",
    ],
    numeros: [
      { rotulo: "Placa", valor: "Arduino UNO R4 WiFi (Renesas RA4M1)" },
      { rotulo: "Saída", valor: "módulo relé de 1 canal, pino D7" },
      { rotulo: "Carga", valor: "motor AC no trilho, 127 V" },
      { rotulo: "Curso", valor: "medido uma vez e ajustado no sketch" },
    ],
    materiais: MATERIAIS_CORTINA,
    passos: PASSOS_CORTINA,
    sintomas: SINTOMAS_CORTINA,
    ressalva:
      "A placa está gravada, online e obedecendo pelo painel — o que ainda NÃO existe é o " +
      "motor ligado: hoje o relé clica no vazio. E repare numa diferença entre o diagrama e a " +
      "lista de material: o desenho mostra um relé, a lista pede dois canais. Um contato " +
      "energiza o motor num sentido só, então com um relé existe abrir e existe parar, mas não " +
      "existe fechar. O segundo canal, em D8, é o que devolve o outro sentido. Para montar com " +
      "um só e ver funcionar antes de comprar o outro, compile com -DCORTINA_UM_CANAL=1: aí o " +
      "firmware recusa fechar em vez de fingir que fechou.",
  },
];

export function acharProduto(slug: string): Produto | undefined {
  return PRODUTOS.find((p) => p.slug === slug);
}
