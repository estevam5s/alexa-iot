/**
 * Metadados do projeto, compartilhados entre as telas de versão e integrações.
 * Ficam num arquivo só para não haver duas verdades sobre o que está pronto.
 */

export const VERSAO = "1.5.0";
export const ATUALIZADO_EM = "2026-08-13";

export type Componente = {
  nome: string;
  versao: string;
  papel: string;
};

export const PILHA: Componente[] = [
  { nome: "ESP32 Freenove WROOM", versao: "core esp32 2.0.17", papel: "firmware dos aparelhos" },
  { nome: "Next.js", versao: "16", papel: "painel web e API" },
  { nome: "React", versao: "19", papel: "interface do painel" },
  { nome: "Expo", versao: "SDK 54", papel: "aplicativo iOS e Android" },
  { nome: "Tauri", versao: "2", papel: "aplicativo de computador" },
  { nome: "Supabase", versao: "Postgres 17", papel: "banco, autenticação e tempo real" },
  { nome: "Mosquitto", versao: "2.1 na VPS", papel: "broker MQTT" },
  { nome: "Sinric Pro", versao: "SDK 4.1", papel: "ponte com a Alexa" },
  { nome: "Vercel", versao: "produção", papel: "hospedagem do painel" },
];

export type Mudanca = {
  versao: string;
  data: string;
  itens: string[];
};

export const HISTORICO: Mudanca[] = [
  {
    versao: "1.5.0",
    data: "2026-08-13",
    itens: [
      "Maquete 3D interativa na tela de ligação, com passeio ligação por ligação",
      "Foto da montagem da cafeteira, que antes não tinha nenhuma",
      "Guia de compra da fita: qual modelo, onde comprar e o que conferir no anúncio",
      "Rota de download do aplicativo, com o APK do Android e o estado do desktop",
      "Gravação de firmware pela rede, sem cabo, com o comando pronto por aparelho",
      "Roteiro de troca de conta do Sinric Pro, guardado por precaução",
      "Documentação com arquitetura, latências, API, variáveis e glossário",
      "Correção: o menu do celular abria preso na faixa do cabeçalho e vinha vazio",
      "Correção: o aplicativo enxergava só o primeiro aparelho e ignorava a cafeteira",
      "Aplicativo de computador em Tauri, com bandeja, avisos e as mesmas onze rotas",
      "Rota de projeto final: caixa impressa em 3D, placa soldada e maquete da montagem",
    ],
  },
  {
    versao: "1.4.0",
    data: "2026-08-12",
    itens: [
      "Cafeteira integrada, com segundo ESP32 e device próprio na Alexa",
      "Painel passa a alternar entre vários aparelhos",
      "Menu lateral agrupado por seção, com estado dos aparelhos",
      "Telas de documentação, versão e integrações",
      "Credenciais do Sinric editáveis pela interface",
      "Agendamentos e cenas podem ser criados pelo aplicativo",
      "Aplicativo rebaixado para o SDK 54, que é o distribuído no Expo Go",
    ],
  },
  {
    versao: "1.3.0",
    data: "2026-08-12",
    itens: [
      "Logo AlexaIoT como ícone do site, do app e da marca",
      "Guia de montagem completo, com foto real do circuito",
      "Cadastro de dispositivo com Wi-Fi, Sinric, broker e gerador de secrets.h",
      "Agenda com entrega garantida: push por MQTT e pull como reserva",
    ],
  },
  {
    versao: "1.2.0",
    data: "2026-08-12",
    itens: [
      "Agendamentos e cenas, executados pelo banco",
      "Quatro gráficos e métricas no painel",
      "Sete grupos de comandos de voz",
      "Latência do comando caiu de 60 s para 1,6 s",
    ],
  },
  {
    versao: "1.1.0",
    data: "2026-08-11",
    itens: [
      "Aplicativo React Native com Expo",
      "Broker MQTT próprio na VPS, com autenticação e ACL",
      "Painel publicado na Vercel",
      "Suporte a fita WS2812B com cor, brilho e efeitos",
    ],
  },
  {
    versao: "1.0.0",
    data: "2026-08-11",
    itens: [
      "Fita de LED controlada por voz, painel e API",
      "Firmware com Alexa, MQTT e telemetria",
      "Banco Supabase com RLS e tempo real",
    ],
  },
];

export type Integracao = {
  nome: string;
  estado: "pronta" | "possivel" | "estudo";
  resumo: string;
  comoFunciona: string;
  precisa: string[];
  icone: string;
};

export const INTEGRACOES: Integracao[] = [
  {
    nome: "Fita de LED com relé",
    estado: "pronta",
    resumo: "Liga e desliga uma fita comum de 12V.",
    comoFunciona:
      "O ESP32 aciona um módulo relé, que fecha o positivo da fonte. Simples e à prova de falha: sem energia na placa, a fita fica apagada.",
    precisa: ["ESP32", "módulo relé 5V", "fonte 12V dimensionada"],
    icone: "lightbulb",
  },
  {
    nome: "Fita WS2812B endereçável",
    estado: "pronta",
    resumo: "Cor, brilho e seis efeitos, por LED.",
    comoFunciona:
      "Cada LED tem controlador próprio e recebe cor por uma linha de dados. O relé sai do circuito. A Alexa aceita cor e temperatura por voz.",
    precisa: ["ESP32", "fita WS2812B 5V", "fonte 5V 3A", "resistor 330 ohm"],
    icone: "palette",
  },
  {
    nome: "Cafeteira",
    estado: "pronta",
    resumo: "Liga e desliga a cafeteira por voz ou agenda.",
    comoFunciona:
      "Mesmo desenho da fita com relé, em outra placa. Aparece como aparelho separado na Alexa e no painel, com agenda própria.",
    precisa: ["segundo ESP32", "módulo relé", "tomada com o aparelho"],
    icone: "coffee",
  },
  {
    nome: "Ar-condicionado por infravermelho",
    estado: "possivel",
    resumo: "Temperatura, modo e velocidade, sem perder o controle original.",
    comoFunciona:
      "Um LED infravermelho no ESP32 imita o controle remoto. É melhor que relé aqui: relé no cabo de força só liga e desliga, e ainda faz o aparelho perder a configuração. Com IR você mantém o controle físico funcionando e alcança temperatura e modo.",
    precisa: [
      "ESP32",
      "LED infravermelho e transistor",
      "biblioteca IRremoteESP8266",
      "device do tipo Window AC no Sinric",
    ],
    icone: "wind",
  },
  {
    nome: "Sensor de temperatura e umidade",
    estado: "possivel",
    resumo: "Leitura ambiente no painel, com histórico.",
    comoFunciona:
      "Um DHT22 ou BME280 no mesmo ESP32 que já existe. A telemetria já tem caminho pronto até o banco: bastaria acrescentar as colunas e o gráfico.",
    precisa: ["sensor DHT22 ou BME280", "resistor de pull-up"],
    icone: "thermometer",
  },
  {
    nome: "Tomada inteligente medindo consumo",
    estado: "possivel",
    resumo: "Quanto cada aparelho gasta, em tempo real.",
    comoFunciona:
      "Um PZEM-004T mede corrente e tensão e fala com o ESP32 por serial. O Sinric tem tipo próprio para sensor de energia.",
    precisa: ["PZEM-004T", "ESP32", "cuidado redobrado: mexe com a rede elétrica"],
    icone: "plug",
  },
  {
    nome: "Fechadura ou portão",
    estado: "estudo",
    resumo: "Abrir e fechar por voz.",
    comoFunciona:
      "Tecnicamente é o mesmo relé. O que muda é a consequência de uma falha: um comando perdido numa luz é irrelevante, numa fechadura não. Pediria confirmação por voz, registro de quem abriu e um caminho que não dependa de nuvem.",
    precisa: ["análise de segurança antes de qualquer fio", "trava elétrica", "fonte dedicada"],
    icone: "lock",
  },
  {
    nome: "Sensor de presença",
    estado: "estudo",
    resumo: "Acender ao entrar no cômodo.",
    comoFunciona:
      "Um PIR ou mmWave dispara a automação. O trabalho não é ler o sensor, é decidir a regra: quanto tempo esperar para apagar, o que fazer se houver gente parada, como não brigar com o comando manual.",
    precisa: ["sensor PIR ou LD2410", "regras de automação no banco"],
    icone: "radar",
  },
];
