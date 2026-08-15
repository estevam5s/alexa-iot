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
  /**
   * `pronta` é o que está montado e ligado agora. `codigo-pronto` é o que tem
   * firmware escrito e compilando, esperando a placa chegar — a distinção
   * importa: código que compila não é código testado no fio.
   */
  estado: "pronta" | "codigo-pronto" | "estudo";
  resumo: string;
  comoFunciona: string;
  precisa: string[];
  icone: string;
  /** Pasta do firmware no repositório, quando existe. */
  pasta?: string;
  /** Comando que grava esse firmware. */
  gravar?: string;
  /** Placas em que o sketch compila. */
  placas?: string[];
  /** Tipo de aparelho a criar no Sinric Pro para a voz funcionar. */
  alexa?: string;
  /** Aviso que precede o primeiro fio. Aparece em destaque no painel. */
  cuidado?: string;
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
    pasta: "firmware/luz-completo",
    gravar: "./scripts/gravar.sh completo",
    placas: ["ESP32"],
    alexa: "Switch",
  },
  {
    nome: "Fita endereçável",
    estado: "pronta",
    resumo: "Cor, brilho e seis efeitos, por LED.",
    comoFunciona:
      "Cada LED tem controlador próprio e recebe cor por uma linha de dados. O relé sai do circuito. O firmware aceita WS2812B, WS2811, SK6812, APA102 e mais — o catálogo de fitas fica em Dispositivos.",
    precisa: ["ESP32", "fita endereçável", "fonte dimensionada", "resistor 330 ohm"],
    icone: "palette",
    pasta: "firmware/luz-rgb",
    gravar: "./scripts/gravar.sh rgb",
    placas: ["ESP32"],
    alexa: "Light",
  },
  {
    nome: "Cafeteira",
    estado: "pronta",
    resumo: "Liga e desliga a cafeteira por voz ou agenda.",
    comoFunciona:
      "Mesmo desenho da fita com relé, em outra placa. Aparece como aparelho separado na Alexa e no painel, com agenda própria.",
    precisa: ["segundo ESP32", "módulo relé", "tomada com o aparelho"],
    icone: "coffee",
    pasta: "firmware/cafeteira",
    gravar: "./scripts/gravar.sh cafeteira",
    placas: ["ESP32"],
    alexa: "Switch",
  },

  {
    nome: "Sensor de temperatura e umidade",
    estado: "codigo-pronto",
    resumo: "Leitura ambiente no painel, com histórico.",
    comoFunciona:
      "Um DHT22 no GPIO 4 com resistor de 10k para o 3V3. O firmware só avisa quando a leitura muda mais de 0,3 grau: sem essa margem, o ruído de 0,1 geraria um evento por leitura e a conta do Sinric bateria no limite antes do fim do dia.",
    precisa: ["DHT22 (ou DHT11)", "resistor de 10k", "ESP32 ou ESP8266"],
    icone: "thermometer",
    pasta: "firmware/integracoes/sensor-temperatura",
    gravar: "./scripts/gravar.sh temperatura",
    placas: ["ESP32", "ESP8266"],
    alexa: "Temperature Sensor",
  },
  {
    nome: "Sensor de presença",
    estado: "codigo-pronto",
    resumo: "Acender ao entrar no cômodo.",
    comoFunciona:
      "PIR no GPIO 27. O trabalho não é ler o sensor, é a regra: o firmware espera 90 segundos sem movimento antes de declarar a sala vazia, e ignora troca de estado mais rápida que 1,5 segundo. Deixe o tempo do potenciômetro no mínimo — quem decide a espera é o código, não o parafuso.",
    precisa: ["HC-SR501 ou RCWL-0516", "ESP32 ou ESP8266"],
    icone: "radar",
    pasta: "firmware/integracoes/sensor-presenca",
    gravar: "./scripts/gravar.sh presenca",
    placas: ["ESP32", "ESP8266"],
    alexa: "Motion Sensor",
  },
  {
    nome: "Ar-condicionado por infravermelho",
    estado: "codigo-pronto",
    resumo: "Temperatura, modo e velocidade, sem perder o controle original.",
    comoFunciona:
      "Um LED infravermelho imita o controle remoto. É melhor que relé aqui: relé no cabo de força só liga e desliga, e ainda faz o aparelho perder a configuração. O preço é que IR é mão única — se alguém usar o controle físico, painel e aparelho ficam fora de sincronia até o próximo comando.",
    precisa: [
      "LED infravermelho, transistor 2N2222 e resistores",
      "receptor TSOP4838 para descobrir o protocolo",
      "ESP32 ou ESP8266",
    ],
    icone: "wind",
    pasta: "firmware/integracoes/ar-condicionado",
    gravar: "./scripts/gravar.sh ar",
    placas: ["ESP32", "ESP8266"],
    alexa: "Window AC Unit",
    cuidado:
      "Cada marca fala um protocolo. Grave antes o sketch ar-descobrir, aperte um botão do controle original e leia o nome que aparece no monitor serial.",
  },
  {
    nome: "Tomada inteligente medindo consumo",
    estado: "codigo-pronto",
    resumo: "Quanto cada aparelho gasta, em tempo real.",
    comoFunciona:
      "Um PZEM-004T mede tensão, corrente, potência e kWh acumulado e fala com o ESP32 por serial. O relé liga e desliga a carga. São dois aparelhos no Sinric: um Switch e um Power Sensor.",
    precisa: ["PZEM-004T v3", "módulo relé 10A", "ESP32 (ou ESP8266)", "caixa fechada"],
    icone: "plug",
    pasta: "firmware/integracoes/tomada-medida",
    gravar: "./scripts/gravar.sh tomada",
    placas: ["ESP32", "ESP8266"],
    alexa: "Switch + Power Sensor",
    cuidado:
      "Aqui passa 127 ou 220 V. Desligue o disjuntor antes de encostar em qualquer fio, e o transformador de corrente do PZEM abraça o fio de fase, não corta. Relé de 10A serve até uns 1000 W: chuveiro e forno pedem contator.",
  },
  {
    nome: "Fechadura elétrica",
    estado: "codigo-pronto",
    resumo: "Abrir por voz, com registro de quem abriu.",
    comoFunciona:
      "Solenoide 12V por relé, com fonte separada da fonte do ESP e diodo de roda livre na bobina. O firmware tranca sozinho depois de cinco segundos — solenoide energizado por muito tempo queima. Toda abertura vira registro no histórico, com a origem.",
    precisa: [
      "trava elétrica (confira se é fail-safe ou fail-secure)",
      "fonte 12V dedicada e diodo 1N4007",
      "reed switch para saber se a porta fechou",
    ],
    icone: "lock",
    pasta: "firmware/integracoes/fechadura",
    gravar: "./scripts/gravar.sh fechadura",
    placas: ["ESP32", "ESP8266"],
    alexa: "Lock",
    cuidado:
      "Um comando perdido numa luz é irrelevante, numa porta não. Mantenha a fechadura mecânica funcionando: esta placa é uma segunda forma de abrir, nunca a única. Falta de luz é o caso normal, não a exceção.",
  },
  {
    nome: "Câmera de segurança",
    estado: "codigo-pronto",
    resumo: "Vídeo ao vivo, na rede local.",
    comoFunciona:
      "ESP32-CAM servindo MJPEG em /stream e uma foto em /foto. O vídeo não sai da rede local, e isso é decisão: o resto do projeto sobe temperatura e estado de relé, que não valem nada se vazarem — imagem de dentro de casa vale. De fora, o caminho é VPN, não abrir porta no roteador.",
    precisa: ["ESP32-CAM AI Thinker", "adaptador FTDI em 5V para gravar", "fonte 5V 2A"],
    icone: "camera",
    pasta: "firmware/integracoes/camera",
    gravar: "./scripts/gravar.sh camera",
    placas: ["ESP32-CAM"],
    alexa: "Camera",
    cuidado:
      "A ESP32-CAM não tem USB. Para gravar, ligue IO0 no GND, aperte reset, grave, tire o fio e aperte reset de novo. O FTDI precisa estar em 5V: em 3,3V a placa reinicia na hora de capturar.",
  },
];
