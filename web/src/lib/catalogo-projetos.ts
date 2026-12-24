/**
 * O molde de dispositivo de cada projeto.
 *
 * Serve para "enviar um projeto para uma conta": a rota `/contas` pega o molde
 * daqui e cria o `devices` na conta da pessoa, com token e namespace MQTT
 * próprios. Sem isso, quem recebe um projeto teria que preencher à mão o pino,
 * o tipo de saída e o resto — que é exatamente o que a pessoa não sabe ainda.
 *
 * Os pinos NÃO foram escolhidos aqui: cada um saiu do `#define PINO_*` do
 * sketch correspondente. Se um deles mudar no firmware, tem que mudar aqui, e é
 * por isso que `pasta` aponta para onde conferir.
 *
 * `saida` e `carga` são as duas colunas que o resto do painel usa para decidir
 * o que mostrar: `/hardware` troca material e diagrama, e a rota da Alexa troca
 * a lista de frases. Um aparelho de infravermelho é cadastrado como `rele`
 * porque a saída dele é digital mesmo — quem o distingue é o `slug`.
 */

export type MoldeProjeto = {
  slug: string;
  nome: string;
  /** `produto` já foi montado por alguém; `integracao` só compila. */
  familia: "produto" | "integracao";
  /** Chave de ícone, resolvida por quem desenha. String porque este módulo é
   *  lido tanto pelo painel quanto pelo site, com bibliotecas diferentes. */
  icone: string;
  resumo: string;
  /** Onde o firmware vive, e onde conferir o pino. */
  pasta: string;
  gravar: string;
  /** Tipo de device a criar no Sinric Pro, ou null quando não expõe à voz. */
  sinric: string | null;
  saida: "rele" | "ws2812";
  carga: "baixa_tensao" | "rede_eletrica";
  gpio_saida: number;
  num_leds?: number;
  chip_fita?: string;
  /** Aviso que a pessoa precisa ler antes de encostar num fio. */
  cuidado?: string;
};

export const CATALOGO: MoldeProjeto[] = [
  // ------------------------------------------------------------- produtos
  {
    slug: "fita-led",
    icone: "palette",
    nome: "Fita de LED endereçável",
    familia: "produto",
    resumo: "Cor, brilho e seis efeitos, por voz ou pelo painel.",
    pasta: "firmware/luz-rgb",
    gravar: "./scripts/gravar.sh rgb",
    sinric: "Smart Light Bulb",
    saida: "ws2812",
    carga: "baixa_tensao",
    gpio_saida: 13,
    num_leds: 60,
    chip_fita: "ws2811",
  },
  {
    slug: "cafeteira",
    icone: "coffee",
    nome: "Cafeteira",
    familia: "produto",
    resumo: "Um relé no cabo de força, e café por voz.",
    pasta: "firmware/cafeteira",
    gravar: "./scripts/gravar.sh cafeteira",
    sinric: "Switch",
    saida: "rele",
    carga: "rede_eletrica",
    gpio_saida: 26,
    cuidado:
      "Rede elétrica. Erro aqui não queima componente: causa choque ou incêndio. Só a fase passa pelo relé, e a montagem fecha numa caixa antes de energizar.",
  },
  {
    slug: "ar-condicionado",
    icone: "air-vent",
    nome: "Ar-condicionado por infravermelho",
    familia: "produto",
    resumo: "O ESP32 imita o controle remoto e comanda temperatura e modo.",
    pasta: "firmware/integracoes/ar-condicionado",
    gravar: "./scripts/projeto-da-placa.sh ar",
    sinric: "Window AC Unit",
    saida: "rele",
    carga: "baixa_tensao",
    gpio_saida: 4,
    cuidado:
      "O LED infravermelho nunca vai direto no GPIO: são 12 mA contra os 50 a 100 mA de que ele precisa. Sem o transistor funciona na bancada e falha apontado para o aparelho.",
  },

  // ---------------------------------------------------------- integrações
  {
    slug: "sensor-temperatura",
    icone: "thermometer",
    nome: "Sensor de temperatura e umidade",
    familia: "integracao",
    resumo: "DHT22 ou DS18B20 reportando para o painel e para a Alexa.",
    pasta: "firmware/integracoes/sensor-temperatura",
    gravar: "./scripts/gravar.sh temperatura",
    sinric: "Temperature Sensor",
    saida: "rele",
    carga: "baixa_tensao",
    gpio_saida: 4,
  },
  {
    slug: "sensor-presenca",
    icone: "radar",
    nome: "Sensor de presença",
    familia: "integracao",
    resumo: "PIR ou micro-ondas, para disparar rotina quando alguém chega.",
    pasta: "firmware/integracoes/sensor-presenca",
    gravar: "./scripts/gravar.sh presenca",
    sinric: "Motion Sensor",
    saida: "rele",
    carga: "baixa_tensao",
    gpio_saida: 27,
  },
  {
    slug: "tomada-medida",
    icone: "plug-zap",
    nome: "Tomada inteligente medindo consumo",
    familia: "integracao",
    resumo: "Liga, desliga e diz quantos watts o aparelho está puxando.",
    pasta: "firmware/integracoes/tomada-medida",
    gravar: "./scripts/gravar.sh tomada",
    sinric: "Switch + Power Sensor",
    saida: "rele",
    carga: "rede_eletrica",
    gpio_saida: 26,
    cuidado: "Rede elétrica. Feche numa caixa antes de energizar.",
  },
  {
    slug: "fechadura",
    icone: "lock",
    nome: "Fechadura elétrica",
    familia: "integracao",
    resumo: "Abre por voz, por horário ou pelo painel.",
    pasta: "firmware/integracoes/fechadura",
    gravar: "./scripts/gravar.sh fechadura",
    sinric: "Lock",
    saida: "rele",
    carga: "baixa_tensao",
    gpio_saida: 26,
    cuidado:
      "Fechadura que depende de Wi-Fi tranca gente do lado de fora quando a rede cai. Mantenha a chave física funcionando.",
  },
  {
    slug: "camera",
    icone: "camera",
    nome: "Câmera de segurança",
    familia: "integracao",
    resumo: "ESP32-CAM transmitindo imagem na rede local.",
    pasta: "firmware/integracoes/camera",
    gravar: "./scripts/gravar.sh camera",
    sinric: "Camera",
    saida: "rele",
    carga: "baixa_tensao",
    gpio_saida: 4,
    cuidado: "Outra placa: ESP32-CAM, com perfil de partição próprio.",
  },
  {
    slug: "regua-tomadas",
    icone: "plug",
    nome: "Régua de tomadas de quatro canais",
    familia: "integracao",
    resumo: "Quatro aparelhos independentes numa placa só.",
    pasta: "firmware/integracoes/regua-tomadas",
    gravar: "./scripts/gravar.sh regua",
    sinric: "Switch, um por canal",
    saida: "rele",
    carga: "rede_eletrica",
    gpio_saida: 26,
    cuidado:
      "Quatro canais dividem um cabo e um disjuntor. Some a corrente de tudo antes de montar: quatro relés de 10 A não são 40 A.",
  },
  {
    slug: "aquecedor-termostato",
    icone: "flame",
    nome: "Aquecedor com termostato",
    familia: "integracao",
    resumo: "Liga sozinho abaixo da temperatura escolhida, com banda morta.",
    pasta: "firmware/integracoes/aquecedor-termostato",
    gravar: "./scripts/gravar.sh aquecedor",
    sinric: "Thermostat",
    saida: "rele",
    carga: "rede_eletrica",
    gpio_saida: 26,
    cuidado:
      "Aquecedor de 1500 W em 127 V puxa 11,8 A, acima do relé comum de 10 A. Acima de 1000 W use contator.",
  },
  {
    slug: "roteador-watchdog",
    icone: "router",
    nome: "Roteador que reinicia sozinho",
    familia: "integracao",
    resumo: "Corta e devolve a energia quando a internet cai.",
    pasta: "firmware/integracoes/roteador-watchdog",
    gravar: "./scripts/gravar.sh roteador",
    sinric: "Switch",
    saida: "rele",
    carga: "rede_eletrica",
    gpio_saida: 26,
    cuidado:
      "A placa não pode ser alimentada pelo roteador que ela reinicia: ao cortar a energia ela se desliga junto e nunca religa.",
  },
  {
    slug: "controle-universal",
    icone: "tv",
    nome: "Controle universal de infravermelho",
    familia: "integracao",
    resumo: "TV, som e ventilador pelo mesmo emissor.",
    pasta: "firmware/integracoes/controle-universal",
    gravar: "./scripts/gravar.sh universal",
    sinric: "TV",
    saida: "rele",
    carga: "baixa_tensao",
    gpio_saida: 4,
  },
  {
    slug: "sensor-porta",
    icone: "door-open",
    nome: "Sensor de porta e janela",
    familia: "integracao",
    resumo: "Avisa quando abre, e quando fica aberta tempo demais.",
    pasta: "firmware/integracoes/sensor-porta",
    gravar: "./scripts/gravar.sh porta",
    sinric: "ContactSensor",
    saida: "rele",
    carga: "baixa_tensao",
    gpio_saida: 27,
  },
  {
    slug: "medidor-casa",
    icone: "gauge",
    nome: "Medidor de consumo da casa",
    familia: "integracao",
    resumo: "Quanto a casa inteira está gastando, agora.",
    pasta: "firmware/integracoes/medidor-casa",
    gravar: "./scripts/gravar.sh medidor",
    sinric: null,
    saida: "rele",
    carga: "rede_eletrica",
    gpio_saida: 16,
    cuidado:
      "O módulo mede tensão de verdade e vive dentro do quadro. Instale com o disjuntor geral desligado, e a bobina abraça um condutor só.",
  },
  {
    slug: "cortina",
    icone: "blinds",
    nome: "Cortina motorizada",
    // Saiu de "integracao" em 23/08/2026: deixou de ser código que compila e
    // virou placa gravada, online e obedecendo pelo painel. O motor ainda não
    // está no fio — quem diz isso é o `estado: "parcial"` do produto, que é
    // onde essa distinção mora.
    familia: "produto",
    resumo: "Abre, fecha e para em qualquer porcentagem.",
    pasta: "firmware/integracoes/cortina",
    // A única do catálogo que grava noutra arquitetura. O PLACA=r4 troca o FQBN
    // e procura o secrets daquela placa.
    gravar: "PLACA=r4 ./scripts/gravar.sh cortina",
    sinric: "Blinds",
    saida: "rele",
    carga: "rede_eletrica",
    gpio_saida: 7,
    cuidado:
      "Rede elétrica. Só a fase passa pelo relé e o neutro vai direto ao motor; a montagem fecha numa caixa antes de energizar. O motor fica no alto de uma janela, onde refazer a ligação depois é bem menos confortável.",
  },
  {
    slug: "sensor-agua",
    icone: "droplets",
    nome: "Sensor de vazamento de água",
    familia: "integracao",
    resumo: "Avisa no primeiro pingo, e pode fechar o registro.",
    pasta: "firmware/integracoes/sensor-agua",
    gravar: "./scripts/gravar.sh agua",
    sinric: "ContactSensor",
    saida: "rele",
    carga: "baixa_tensao",
    gpio_saida: 25,
    cuidado:
      "Se usar válvula, escolha a normalmente aberta: a fechada precisa de energia para deixar a água passar, e numa queda de luz a casa fica sem água.",
  },
];

export function acharMolde(slug: string) {
  return CATALOGO.find((p) => p.slug === slug);
}

export const PRODUTOS_DO_CATALOGO = CATALOGO.filter((p) => p.familia === "produto");
export const INTEGRACOES_DO_CATALOGO = CATALOGO.filter((p) => p.familia === "integracao");

/**
 * Onde salvar o `secrets.h` que o painel gera, para um aparelho.
 *
 * O cartão do dispositivo dizia `luz-rgb/secrets-rgb.h` para fita e
 * `luz-completo/secrets-completo.h` para todo o resto — o que valia enquanto o
 * projeto tinha três aparelhos e uma arquitetura. Com a cortina num Arduino UNO
 * R4 WiFi, os dois estavam errados: a pasta é outra e o arquivo é outro.
 *
 * O sufixo por placa não é organização: o `DEVICE_TOKEN` e o `MQTT_BASE` são de
 * UM dispositivo. A mesma cortina em duas placas são dois aparelhos no painel,
 * com histórico próprio — um `secrets.h` só faria as duas escreverem na mesma
 * linha. O `PLACA=r4` do `gravar.sh` procura por este nome sozinho.
 */
export function caminhoDoSecrets(slug: string, placa?: string | null): string {
  const molde = CATALOGO.find((p) => p.slug === slug);

  // Fita e relé são anteriores ao catálogo e têm nome de arquivo próprio; os
  // demais seguem a convenção das integrações, que é `secrets.h` na pasta.
  const especiais: Record<string, string> = {
    "fita-led": "firmware/luz-rgb/secrets-rgb.h",
    cafeteira: "firmware/cafeteira/secrets-cafeteira.h",
  };

  const base = especiais[slug] ?? (molde ? `${molde.pasta}/secrets.h` : "firmware/<a pasta do sketch>/secrets.h");

  return /R4/i.test(placa ?? "") ? base.replace(/\.h$/, "-r4.h") : base;
}

/**
 * O que "relé" e "fita endereçável" querem dizer PARA ESTE aparelho.
 *
 * O seletor de tipo de saída trazia dois textos fixos — "liga e desliga uma
 * fita comum" e "cor, brilho e efeitos por LED" — repetidos em todos os
 * aparelhos. Numa cafeteira isso oferecia efeito de fogo; numa cortina, a
 * escolha entre acender e chavear um motor de 127 V era descrita como se as
 * duas fossem sobre iluminação.
 *
 * O tipo de saída é uma decisão real e às vezes perigosa: ele muda o firmware
 * que a placa precisa ter gravado. Descrever a escolha na linguagem do aparelho
 * é o mínimo para que ela seja tomada de olhos abertos.
 *
 * `aplicavel` marca a opção que não faz sentido ali. Ela continua clicável de
 * propósito — o painel não sabe o que está gravado na placa, e proibir a troca
 * impediria alguém de corrigir um cadastro errado.
 */
export type OpcaoDeSaida = {
  valor: "rele" | "ws2812";
  nome: string;
  descricao: string;
  aplicavel: boolean;
};

export function opcoesDeSaida(slug: string, nome?: string): OpcaoDeSaida[] {
  const aparelho = nome ?? CATALOGO.find((p) => p.slug === slug)?.nome ?? "este aparelho";

  const porSlug: Record<string, { rele: string; ws2812: string; padrao: "rele" | "ws2812" }> = {
    "fita-led": {
      rele: "Liga e desliga uma fita comum, de cor única. Firmware luz-completo.",
      ws2812: "Cada LED obedece sozinho: cor, brilho e seis efeitos. Firmware luz-rgb.",
      padrao: "ws2812",
    },
    cafeteira: {
      rele: "Fecha o contato no fio de fase da cafeteira. Firmware cafeteira.",
      ws2812: "Não se aplica: uma cafeteira não tem LED endereçável para comandar.",
      padrao: "rele",
    },
    "ar-condicionado": {
      rele: "Saída digital. Aqui ela pulsa o LED infravermelho, não um relé. Firmware ar-condicionado.",
      ws2812: "Não se aplica: o ar é comandado por infravermelho, não por LED endereçável.",
      padrao: "rele",
    },
    cortina: {
      rele: "Chaveia a fase do motor da cortina, no pino D7 do Arduino. Firmware cortina.",
      ws2812: "Não se aplica: quem move a cortina é um motor, não uma fita.",
      padrao: "rele",
    },
  };

  const t = porSlug[slug] ?? {
    rele: `Saída digital: um nível lógico aciona ${aparelho}. Firmware luz-completo.`,
    ws2812: "Fita endereçável: cor, brilho e efeitos por LED. Firmware luz-rgb.",
    padrao: "rele" as const,
  };

  return [
    { valor: "rele", nome: "Relé", descricao: t.rele, aplicavel: true },
    {
      valor: "ws2812",
      nome: "Fita endereçável",
      descricao: t.ws2812,
      aplicavel: t.padrao === "ws2812",
    },
  ];
}
