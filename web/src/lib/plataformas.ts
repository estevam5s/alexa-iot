/**
 * Quais placas este projeto aceita, e o que cada uma faz.
 *
 * Até agosto de 2026 a resposta era "ESP32", e ela estava espalhada: o script
 * de gravação trazia o FQBN numa constante no topo, a `AlexaIotBase` chamava
 * `ESP.restart()` no meio da lógica, e o site dizia "compatível com Uno, Mega,
 * Nano, ESP32, ESP8266" sem que ninguém tivesse compilado para metade daquilo.
 *
 * A parte de código virou o `firmware/integracoes/biblioteca/AlexaIotBase/src/
 * placas.h`: o que depende da placa mora lá, e placa nova é um bloco novo lá.
 * Este arquivo é o outro lado — o que o painel e o site mostram — e a regra que
 * vale para os dois é a mesma do resto do projeto: **compila e funciona são
 * coisas diferentes**, e a diferença aparece em selo, não em nota de rodapé.
 *
 * Por isso `SuporteDePlaca` tem quatro valores e não dois. "Não tem rádio" é
 * uma resposta legítima e precisa estar aqui: quem chega com um Arduino Uno na
 * mão merece ler por que ele não serve, em vez de descobrir depois de comprar
 * um módulo de relé.
 */

export type SuporteDePlaca =
  /** Já ligou aparelho de verdade nela, e ele funciona hoje. */
  | "em_producao"
  /** O binário subiu para a placa e ela rodou. Não passou um dia ligada. */
  | "gravada"
  /** Existe binário. Ninguém gravou — não há uma dessas na bancada. */
  | "compila"
  /** A camada de compatibilidade cobre, e nunca foi compilada aqui. */
  | "prevista"
  /** Não tem rádio. Nenhuma quantidade de código resolve. */
  | "sem_rede";

/**
 * Cinco estados, e não dois, pela mesma razão que a rota `/integracoes` tem
 * selo separado para "compila" e "funciona".
 *
 * O que forçou o quinto foi a ESP32-CAM. Ela estava marcada como o UNO R4, e o
 * cartão do site saía dizendo "gravada e testada" logo acima de um texto que
 * dizia "nunca houve uma na bancada" — as duas frases escritas na mesma tarde,
 * uma contradizendo a outra. Rótulo que não distingue gravar de compilar acaba
 * assim: alguém confia no selo e não lê o parágrafo.
 */
export const ROTULO_SUPORTE: Record<SuporteDePlaca, string> = {
  em_producao: "em produção",
  gravada: "gravada na placa",
  compila: "compila, nunca gravada",
  prevista: "prevista, nunca compilada",
  sem_rede: "não tem rede",
};

export type Plataforma = {
  slug: string;
  nome: string;
  /** O chip que roda o sketch. Não a plaquinha: o chip. */
  mcu: string;
  /** Como o arduino-cli chama a arquitetura — o meio do FQBN. */
  arquitetura: string;
  /** Vazio quando não há o que gravar. */
  fqbn: string;
  /** Quanto de RAM o sketch tem, em KB. Decide mais coisa do que parece. */
  ramKb: number;
  suporte: SuporteDePlaca;
  /** Uma frase: por que esta placa está nesse estado. */
  situacao: string;

  // O que ela faz. Cada campo aqui é verificável abrindo o repositório: ou o
  // `placas.h` tem o bloco, ou a biblioteca declara a arquitetura, ou não.
  mqtt: boolean;
  telemetria: boolean;
  /** "Alexa, ligue" falando direto do firmware, via SinricPro. */
  vozDireta: boolean;
  /** Gravação pela rede com o espota.py. */
  ota: boolean;
  /** FastLED, que é o que move fita endereçável. */
  fitaEnderecavel: boolean;

  /** O que essa placa tem de bom que as outras não têm. */
  forte?: string;
  /** O que ela não tem, dito antes de a pessoa descobrir sozinha. */
  limite?: string;
  /** Onde conferir. Caminho no repositório. */
  onde?: string;
};

export const PLATAFORMAS: Plataforma[] = [
  {
    slug: "esp32",
    nome: "ESP32 (WROOM, WROVER, DevKit)",
    mcu: "Xtensa LX6, dois núcleos, 240 MHz",
    arquitetura: "esp32",
    fqbn: "esp32:esp32:esp32",
    ramKb: 320,
    suporte: "em_producao",
    situacao:
      "É a placa dos três aparelhos que existem hoje: a fita, a cafeteira e o ar-condicionado. Core preso na 2.0.17 de propósito — o 3.x ocupa dois gigabytes a mais, e a FastLED que a fita usa não sobrevive à troca sozinha.",
    mqtt: true,
    telemetria: true,
    vozDireta: true,
    ota: true,
    fitaEnderecavel: true,
    forte: "Faz tudo. É a única onde a fita endereçável e a voz direta funcionam ao mesmo tempo.",
    onde: "firmware/luz-rgb, firmware/cafeteira",
  },
  {
    slug: "esp32-cam",
    nome: "ESP32-CAM",
    mcu: "Xtensa LX6 com PSRAM",
    arquitetura: "esp32",
    fqbn: "esp32:esp32:esp32cam",
    ramKb: 320,
    suporte: "compila",
    situacao:
      "Mesmo chip da anterior, com câmera e sem conversor USB — grava por adaptador FTDI. O sketch compila; nunca houve uma na bancada.",
    mqtt: true,
    telemetria: true,
    vozDireta: true,
    ota: true,
    fitaEnderecavel: false,
    limite: "Sem USB próprio: precisa de adaptador para gravar, e do jumper de tensão certo.",
    onde: "firmware/integracoes/camera",
  },
  {
    slug: "uno-r4-wifi",
    nome: "Arduino UNO R4 WiFi",
    mcu: "Renesas RA4M1 (Cortex-M0+, 48 MHz) com ESP32-S3 de rádio",
    arquitetura: "renesas_uno",
    fqbn: "arduino:renesas_uno:unor4wifi",
    ramKb: 32,
    suporte: "gravada",
    situacao:
      "A placa que provou que o projeto não é de ESP32. Rodou a cortina em 23/08/2026: conectou no Wi-Fi a −43 dBm, subiu telemetria aceita pelo banco e obedeceu abrir, posição, parar e fechar pelo MQTT — o mesmo caminho que o painel usa. O que precisou mudar coube num arquivo de compatibilidade.",
    mqtt: true,
    telemetria: true,
    // As duas abaixo não são escolha: a SinricPro declara
    // `architectures=esp8266,esp32,rp2040` e o ArduinoOTA é do core do ESP.
    vozDireta: false,
    ota: false,
    fitaEnderecavel: false,
    forte:
      "Pinos de 5 V, que ligam em módulo de relé sem conversor de nível. Uma matriz de 12x8 LEDs na própria placa, que o firmware usa como painel de estado. E o TLS é validado de verdade, com a raiz de confiança dentro do rádio — a telemetria sobe por HTTPS sem nenhuma cadeia de certificados na flash.",
    limite:
      "Sem voz direta (a SinricPro não compila para ARM Renesas) e sem gravação pela rede. O comando pelo painel e pelo aplicativo funciona igual, porque esse caminho é MQTT.",
    onde: "firmware/uno-r4-wifi",
  },
  {
    slug: "esp32-s3",
    nome: "ESP32-S3 (DevKitC, XIAO)",
    mcu: "Xtensa LX7, dois núcleos, 240 MHz, USB nativo",
    arquitetura: "esp32",
    fqbn: "esp32:esp32:esp32s3",
    ramKb: 512,
    suporte: "prevista",
    situacao:
      "Mesma família do ESP32 e mesmo bloco na camada de compatibilidade — a `AlexaIotBase` já a atende sem uma linha nova. O que falta é o core 3.x, que esta máquina não tem: o 2.0.17 do projeto não conhece o S3.",
    mqtt: true,
    telemetria: true,
    vozDireta: true,
    ota: true,
    fitaEnderecavel: true,
    forte:
      "USB nativo — grava sem apertar BOOT. E é o rádio que já roda dentro do UNO R4 WiFi, com firmware da Arduino por cima.",
    limite:
      "Exige o core 3.x, e trocar o core mexe na FastLED da fita. As duas coisas andam juntas, e é por isso que ainda não foi feito.",
    onde: "firmware/integracoes/biblioteca/AlexaIotBase/src/placas.h",
  },
  {
    slug: "esp32-c3",
    nome: "ESP32-C3 (Super Mini)",
    mcu: "RISC-V de um núcleo, 160 MHz",
    arquitetura: "esp32",
    fqbn: "esp32:esp32:esp32c3",
    ramKb: 400,
    suporte: "prevista",
    situacao:
      "A placa mais barata que faz tudo o que este projeto pede. Arquitetura diferente por dentro (RISC-V, não Xtensa), o que não muda nada para o sketch: quem lida com isso é o compilador do core.",
    mqtt: true,
    telemetria: true,
    vozDireta: true,
    ota: true,
    fitaEnderecavel: true,
    forte: "Cabe em qualquer caixa e custa uma fração do WROOM.",
    limite: "Um núcleo só: Wi-Fi, TLS e FastLED disputam o mesmo processador. E também precisa do core 3.x.",
    onde: "firmware/integracoes/biblioteca/AlexaIotBase/src/placas.h",
  },
  {
    slug: "raspberry-pi-pico-w",
    nome: "Raspberry Pi Pico W",
    mcu: "RP2040, dois núcleos Cortex-M0+, 133 MHz",
    arquitetura: "rp2040",
    fqbn: "rp2040:rp2040:rpipicow",
    ramKb: 264,
    suporte: "prevista",
    situacao:
      "A única placa fora do ESP em que a SinricPro compila — ela declara `esp8266,esp32,rp2040` no library.properties. Ou seja: é a candidata natural a ter voz direta sem ser Espressif. Precisa de um bloco novo no `placas.h`, porque nada da API do ESP existe aqui.",
    mqtt: true,
    telemetria: true,
    vozDireta: true,
    ota: false,
    fitaEnderecavel: true,
    forte:
      "PIO: dois blocos de máquinas de estado que geram sinal com precisão de ciclo. É a forma mais elegante de tocar fita endereçável que existe nesta lista.",
    limite: "Sem ArduinoOTA. E o core não está instalado aqui, então nada disso foi compilado.",
    onde: "firmware/integracoes/biblioteca/AlexaIotBase/src/placas.h",
  },
  {
    slug: "esp8266",
    nome: "ESP8266 (NodeMCU, Wemos D1)",
    mcu: "Xtensa L106, 80 MHz",
    arquitetura: "esp8266",
    fqbn: "esp8266:esp8266:nodemcuv2",
    ramKb: 80,
    suporte: "prevista",
    situacao:
      "A camada de compatibilidade tem o bloco dela desde o começo, e vários sketches trazem a pinagem do ESP8266 no cabeçalho. Mas o core não está instalado nesta máquina, então nunca foi compilado — e enquanto não for, o selo é este.",
    mqtt: true,
    telemetria: true,
    vozDireta: true,
    ota: true,
    fitaEnderecavel: true,
    limite: "Um núcleo só e pouca RAM: TLS e MQTT ao mesmo tempo apertam.",
    onde: "firmware/integracoes/biblioteca/AlexaIotBase/src/placas.h",
  },
  {
    slug: "uno-r4-minima",
    nome: "Arduino UNO R4 Minima",
    mcu: "Renesas RA4M1 (Cortex-M0+, 48 MHz)",
    arquitetura: "renesas_uno",
    fqbn: "arduino:renesas_uno:minima",
    ramKb: 32,
    suporte: "sem_rede",
    situacao:
      "É a mesma placa da R4 WiFi sem o ESP32-S3. Compila o sketch e não tem como falar com o broker. A diferença entre as duas é o rádio, e o rádio é o requisito.",
    mqtt: false,
    telemetria: false,
    vozDireta: false,
    ota: false,
    fitaEnderecavel: false,
    limite: "Serve como sensor ligado por serial a uma placa com rede.",
  },
  {
    slug: "digispark",
    nome: "Digispark (ATtiny85)",
    mcu: "ATtiny85, 16,5 MHz",
    arquitetura: "avr",
    fqbn: "digistump:avr:digispark-tiny",
    ramKb: 0.5,
    suporte: "sem_rede",
    situacao:
      "Meio kilobyte de RAM, 6 KB de flash e USB feito em software. Ele está no projeto e tem rota própria em Automações — só que do outro lado: em vez de falar com a nuvem, ele se apresenta como teclado para a máquina em que está plugado.",
    mqtt: false,
    telemetria: false,
    vozDireta: false,
    ota: false,
    fitaEnderecavel: false,
    limite:
      "Não é candidato a aparelho e nunca foi: é a outra metade do projeto. Veja a rota Automações.",
    onde: "web/src/lib/digispark.ts",
  },
  {
    slug: "uno-nano-mega",
    nome: "Arduino Uno, Nano e Mega",
    mcu: "ATmega328P / ATmega2560, 16 MHz",
    arquitetura: "avr",
    fqbn: "arduino:avr:uno",
    ramKb: 2,
    suporte: "sem_rede",
    situacao:
      "Dois kilobytes de RAM e nenhum rádio. Não é caso de acrescentar um bloco no `placas.h`: não há o que abstrair quando falta a rede.",
    mqtt: false,
    telemetria: false,
    vozDireta: false,
    ota: false,
    fitaEnderecavel: false,
    limite:
      "O caminho é ele ler o sensor e mandar por serial para uma placa com rede. Os sketches que fazem sentido assim explicam como no próprio cabeçalho.",
  },
];

/** As que dá para usar como aparelho. As outras estão aqui para dizer por que não. */
export const PLATAFORMAS_COM_REDE = PLATAFORMAS.filter((p) => p.suporte !== "sem_rede");

/**
 * As que já geraram binário aqui — as colunas da tabela de comparação.
 *
 * A tabela mostrava toda placa com rede, e isso funcionava com três. Com sete
 * ela passa de mil pixels e a primeira coluna, que é a que tem o texto, some no
 * scroll horizontal. Pior: uma coluna de "sim" para uma placa que ninguém
 * compilou promete com a mesma confiança de uma que está em produção.
 *
 * As previstas continuam na página, em cartão, com o selo dizendo o que são.
 */
export const PLATAFORMAS_COMPILADAS = PLATAFORMAS.filter(
  (p) => p.suporte === "em_producao" || p.suporte === "gravada" || p.suporte === "compila",
);

/** As que a camada cobre e ninguém compilou ainda. */
export const PLATAFORMAS_PREVISTAS = PLATAFORMAS.filter((p) => p.suporte === "prevista");

/**
 * As arquiteturas distintas que o firmware já produziu binário para.
 *
 * "Prevista" não entra: o ESP8266 tem o bloco na camada de compatibilidade e o
 * core não está instalado nesta máquina, então ninguém pode dizer que compila.
 * Este número aparece na capa do site, e ele não pode subir por otimismo.
 */
export const ARQUITETURAS_COMPILADAS = [
  ...new Set(
    PLATAFORMAS.filter((p) => p.suporte !== "prevista" && p.suporte !== "sem_rede").map(
      (p) => p.arquitetura,
    ),
  ),
];

/**
 * As linhas da tabela de compatibilidade.
 *
 * Ficam aqui, e não no componente, porque o site e o painel desenham a mesma
 * tabela com bibliotecas diferentes — e porque uma capacidade nova tem que
 * aparecer nos dois sem ninguém lembrar do segundo.
 */
export const CAPACIDADES: {
  chave: "mqtt" | "telemetria" | "vozDireta" | "ota" | "fitaEnderecavel";
  nome: string;
  explica: string;
}[] = [
  {
    chave: "mqtt",
    nome: "Painel e aplicativo",
    explica: "Ligar, desligar e ver o estado. O caminho é MQTT, e ele é igual em toda placa com rede.",
  },
  {
    chave: "telemetria",
    nome: "Telemetria e histórico",
    explica: "A leitura sobe para o Supabase de minuto em minuto e vira gráfico.",
  },
  {
    chave: "vozDireta",
    nome: "Voz sem ponte",
    explica:
      "\"Alexa, ligue\" chegando direto no firmware pela SinricPro, que compila para esp8266, esp32 e rp2040 — e só.",
  },
  {
    chave: "ota",
    nome: "Gravar pela rede",
    explica: "Mandar firmware novo sem cabo, pelo espota.py. É do core do ESP.",
  },
  {
    chave: "fitaEnderecavel",
    nome: "Fita endereçável",
    explica: "FastLED comandando WS2812 ou WS2811, que exige pulsos de centenas de nanossegundos.",
  },
];

/** Como acrescentar uma placa. O painel mostra isto; são os passos reais. */
export const COMO_ACRESCENTAR = [
  {
    passo: "Um bloco no placas.h",
    detalhe:
      "Dez linhas: o include do Wi-Fi da placa, o nome que aparece no boot, e as quatro funções que mudam — reiniciar, medir RAM, ler o MAC e definir o hostname.",
  },
  {
    passo: "Dizer o que ela não tem",
    detalhe:
      "PLACA_TEM_OTA, PLACA_TEM_SINRIC e PLACA_TEM_HTTPCLIENT. Não são opinião: é o que a biblioteca de terceiros declara suportar. O sketch consulta em vez de supor.",
  },
  {
    passo: "Um alvo no comum.sh",
    detalhe:
      "O FQBN e a arquitetura. A arquitetura importa porque a velocidade de gravação é opção de placa do ESP: mandada para outra, o arduino-cli aborta antes de compilar.",
  },
  {
    passo: "Uma linha aqui",
    detalhe:
      "Este arquivo. O selo começa em \"prevista\" e só sobe quando alguém compilar — e depois quando alguém ligar.",
  },
];
