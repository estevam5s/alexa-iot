/**
 * Metadados do projeto, compartilhados entre as telas de versão e integrações.
 * Ficam num arquivo só para não haver duas verdades sobre o que está pronto.
 */

export const VERSAO = "1.10.0";
export const ATUALIZADO_EM = "2026-08-23";

export type Componente = {
  nome: string;
  versao: string;
  papel: string;
};

export const PILHA: Componente[] = [
  { nome: "ESP32 Freenove WROOM", versao: "core esp32 2.0.17", papel: "firmware dos aparelhos" },
  {
    nome: "Arduino UNO R4 WiFi",
    versao: "core renesas_uno 1.6.0",
    papel: "segunda arquitetura do firmware",
  },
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
    versao: "1.10.0",
    data: "2026-08-23",
    itens: [
      "Cortina motorizada virou o quarto produto: entra em Produtos, Contas, na lateral e tem guia de montagem, ficha e maquete 3D próprios",
      "Cômodos: com mais de um ar-condicionado numa casa, o nome sozinho deixa de dizer qual é — a lateral e o seletor agrupam por cômodo, e a página da Alexa explica como nomear",
      "Três gráficos novos no painel: distribuição do sinal em faixas, intervalo entre leituras (que mostra reinício que nenhum outro mostrava) e mapa de uso por hora e dia",
      "Diagrama do Digispark, pino a pino, e quatro automações novas — três delas sem teclado, usando os pinos",
      "Quatro placas a mais em Placas: ESP32-S3, ESP32-C3, Raspberry Pi Pico W e o próprio Digispark, com o selo de cada uma",
      "Projeto final passou a ter uma caixa por projeto: a da cafeteira e a da cortina são maiores e têm divisória, porque nelas passa 127 V",
      "O hero do site virou um GIF do painel de verdade em uso, com 586 KB",
      "Trocar a rede Wi-Fi saiu de uma seção solta e foi para dentro do Configurar de cada aparelho",
      "Correção: o firmware da cortina esperava dois pinos e o diagrama mostrava um relé — agora são dois canais (D7 abre, D8 fecha), com modo de um canal que recusa fechar em vez de fingir",
      "Correção: o eixo da memória livre aparecia como cinco KB sem número, por corte de largura",
    ],
  },
  {
    versao: "1.9.0",
    data: "2026-08-23",
    itens: [
      "O firmware deixou de ser só de ESP32: o mesmo aparelho compila para o Arduino UNO R4 WiFi",
      "Camada de compatibilidade de placa (placas.h): o que dependia do chip saiu do meio da lógica de MQTT e virou um arquivo — acrescentar placa é acrescentar um bloco lá",
      "A cortina motorizada é o primeiro aparelho a rodar fora do ESP32: gravada no UNO R4, online, com telemetria no banco e obedecendo abrir, posição, parar e fechar",
      "Correção: a base anunciava o IP antes de o DHCP responder — associado ao Wi-Fi não é o mesmo que ter endereço, e a primeira tentativa de MQTT falhava por pressa",
      "Correção: o secrets por placa era conferido e não incluído; agora o sketch escolhe por #if e a gravação aborta se o sketch não mencionar o arquivo",
      "Correção: baixar o DTR calava placas de USB nativo — o boot.py escutava e não recebia nada, com a placa funcionando do outro lado",
      "PLACA=r4 antes do gravar.sh compila qualquer integração para outra placa, sem duplicar alvo",
      "Rota Placas no painel: o que roda em qual, com selo separado para \"compila\" e \"gravada\"",
      "A detecção de porta passou a distinguir arquiteturas — antes, duas placas diferentes na mesa faziam o script desistir",
      "O site diz quais placas o projeto aceita, e quais não aceita e por quê: Uno, Nano, Mega e a R4 Minima não têm rádio",
      "Correção: a página de novidades listava três lançamentos que nunca aconteceram; agora lê o histórico de verdade",
      "Correção: \"de um único Arduino a mais de 50.000 nós ESP32\" e \"junte-se a milhares de engenheiros\", herdados do modelo de SaaS, saíram do ar",
      "Correção: a varredura de segredo do gerador de código acusava cabeçalho HTTP escrito à mão como se fosse chave",
    ],
  },
  {
    versao: "1.8.0",
    data: "2026-08-21",
    itens: [
      "Rota do ar-condicionado por infravermelho, no painel, no celular e no computador",
      "Maquete 3D do ar: quatro fios e o feixe, que é a única ligação sem multímetro",
      "Oito integrações saíram de \"precisa de estudo\" e ganharam firmware que compila: régua de quatro canais, termostato, watchdog do roteador, controle universal, sensor de porta, sensor de vazamento, cortina e medidor da casa",
      "O firmware inteiro aparece nas Integrações, copiado do repositório no build e com as senhas apagadas",
      "Agenda passou a valer para qualquer aparelho; antes só enxergava o primeiro da lista",
      "Barra lateral mostra cada aparelho com nome e estado, no lugar do \"1 de 3 online\" que não dizia qual",
      "Uma placa, dois projetos: script que converte a mesma ESP32 entre cafeteira e ar-condicionado",
      "Rota Produtos, com fita, cafeteira e ar-condicionado como subrotas e ícone próprio na lateral",
      "Comandos de voz por aparelho: um relé não tem cor e um ar não tem brilho, e a página parou de prometer isso",
      "Correção: a telemetria das catorze integrações era recusada com 404 em silêncio",
      "Nove formas de instalar por linha de comando, agora como ícones na escolha da plataforma",
      "Aplicativo de computador e de celular na 1.8.0, junto com o painel",
    ],
  },
  {
    versao: "1.7.0",
    data: "2026-08-17",
    itens: [
      "Bot do Telegram controlando a casa por mensagem, com login antes de qualquer comando",
      "Interpretação dos pedidos por IA quando a regra não basta, e menu ao digitar \"/\"",
      "Rota de análise: cinco conjuntos de dados, exportação em quatro formatos e leitura por IA",
      "Landing com a fita em 3D acendendo conforme a página rola",
      "Troca de rede Wi-Fi e de conta do Sinric sem cabo, por script e pelo painel",
      "Sete formas de instalar por linha de comando, e imagem Docker do painel",
      "Correção: o gerador de código do Telegram usava uma codificação que o Postgres não tem",
      "Correção: o Home Assistant não conectava por descasamento de prefixo no broker",
    ],
  },
  {
    versao: "1.6.0",
    data: "2026-08-16",
    itens: [
      "A fita acendeu com as cores certas: gama e correção de LED, que faltavam desde sempre",
      "Correção: com brilho baixo a cor saía deslocada e mudava a cada comando",
      "Seletor de cor espera a mão parar antes de avisar a placa",
      "Painel relê o banco sozinho em vez de depender só do Realtime, que não entregava",
      "Home Assistant por MQTT Discovery, sem regravar a placa",
      "Rota de automações com nove scripts de Digispark",
      "Perfil com nome e foto, direto do navegador para o Storage",
      "Portal de configuração quando a placa não encontra rede conhecida",
      "A NVS de um sketch é apagada quando outro assume a placa",
    ],
  },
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

  // A partir daqui é o que ainda não tem uma linha de firmware escrita. Ficam
  // como "estudo" de propósito: descrever bem o caminho não é o mesmo que ter
  // percorrido ele, e o painel inteiro tem essa distinção justamente por isso.
  {
    nome: "Régua de tomadas de quatro canais",
    estado: "codigo-pronto",
    resumo: "Quatro aparelhos independentes numa placa só.",
    comoFunciona:
      "Um módulo de quatro relés e quatro aparelhos separados no Sinric, todos no mesmo ESP32. É o melhor retorno por placa do projeto: economiza três ESP32 e três fontes. O firmware liga os canais em escada, com 300 ms entre um e outro — quatro cargas partindo no mesmo instante somam quatro correntes de partida no mesmo cabo, e é isso que derruba disjuntor sem nenhum aparelho estar em falha. O comando aceita um canal só ou a régua inteira.",
    precisa: ["ESP32", "módulo 4 relés com optoacoplador", "fonte 5V 2A", "caixa com isolação"],
    icone: "plug-zap",
    alexa: "Switch, um por canal",
    cuidado:
      "Régua de tomadas é rede elétrica de 127 ou 220V. Um relé mal dimensionado ou um fio solto viram incêndio, não bug. Se você não tem prática com 220V, esta é a integração para fazer acompanhado.",
    pasta: "firmware/integracoes/regua-tomadas",
    gravar: "./scripts/gravar.sh regua",
    placas: ["ESP32", "ESP8266"],
  },
  {
    nome: "Aquecedor com termostato",
    estado: "codigo-pronto",
    resumo: "Liga sozinho abaixo da temperatura escolhida.",
    comoFunciona:
      "Fecha o laço entre duas integrações que já existem: o DS18B20 lê a sala e o relé liga o aquecedor. A banda morta é de meio grau para cada lado — pede 22 e ele liga em 21,5, desliga em 22,5 —, que é o que impede o relé de chavear dezenas de vezes por hora. Se o sensor parar de responder por três minutos, o firmware desliga e trava: um termostato cego com o relé fechado é um aquecedor ligado a noite inteira.",
    precisa: ["ESP32", "sensor DHT22 ou DS18B20", "relé de corrente alta", "aquecedor"],
    icone: "flame",
    alexa: "Thermostat",
    cuidado:
      "Aquecedor puxa muita corrente e o relé de 10A genérico costuma mentir na especificação. Confira o consumo real do seu aparelho em watts e divida pela tensão antes de escolher o relé — e nunca deixe um aquecedor sob controle automático sem alguém em casa.",
    pasta: "firmware/integracoes/aquecedor-termostato",
    gravar: "./scripts/gravar.sh aquecedor",
    placas: ["ESP32", "ESP8266"],
  },
  {
    nome: "Roteador que reinicia sozinho",
    estado: "codigo-pronto",
    resumo: "Corta e devolve a energia quando a internet cai.",
    comoFunciona:
      "Um relé na alimentação do roteador e um teste de internet a cada 30 segundos — uma conexão TCP em dois DNS públicos, não um ping no próprio roteador, que responderia mesmo sem internet. Cinco falhas seguidas cortam a energia por 20 segundos. Depois vêm quatro minutos de carência antes de voltar a julgar, e há um teto de quatro reinícios por dia: acima disso o problema não é travamento, é a operadora, e continuar cortando só piora.",
    precisa: ["ESP32", "módulo relé", "fonte independente do roteador"],
    icone: "router",
    alexa: "Switch",
    cuidado:
      "A placa não pode ser alimentada pelo roteador que ela reinicia: ao cortar a energia ela se desliga junto e nunca religa. Fonte separada, obrigatoriamente.",
    pasta: "firmware/integracoes/roteador-watchdog",
    gravar: "./scripts/gravar.sh roteador",
    placas: ["ESP32", "ESP8266"],
  },
  {
    nome: "Controle universal de infravermelho",
    estado: "codigo-pronto",
    resumo: "TV, som e ventilador pelo mesmo emissor.",
    comoFunciona:
      "Mesma peça do ar-condicionado, com outro alvo: uma tabela de códigos, um por botão, disparada pelo nome. TV, som e ventilador usam protocolos curtos (NEC, RC5) e cada tecla é um código isolado — diferente do ar, que manda o estado inteiro a cada toque. O firmware publica o catálogo de botões por MQTT, então o painel monta a tela sem ter uma segunda cópia da tabela. Os códigos saem do ar-descobrir que já está na bancada.",
    precisa: ["ESP32", "LED emissor IR com transistor", "receptor TSOP38238 para capturar"],
    icone: "tv",
    alexa: "TV",
    cuidado:
      "Infravermelho é de mão única: a placa manda e não sabe se funcionou. Se a TV já estava ligada, o comando de ligar desliga. Aparelho com botão separado de liga e desliga evita isso; com botão único, não há solução limpa sem um sensor de consumo.",
    pasta: "firmware/integracoes/controle-universal",
    gravar: "./scripts/gravar.sh universal",
    placas: ["ESP32", "ESP8266"],
  },
  {
    nome: "Sensor de porta e janela",
    estado: "codigo-pronto",
    resumo: "Avisa quando abre, e aciona o resto.",
    comoFunciona:
      "Um contato magnético num GPIO com pull-up interno. É a integração mais barata do projeto e a que mais amarra as outras. A polaridade é escolhida: a ampola fecha contra o GND com a porta fechada, então fio partido lê como aberta — o alarme, e não o silêncio. Além da borda, ele conta há quanto tempo está aberta e avisa aos cinco minutos: saber que a porta abriu é pouco, saber que ficou aberta é o que evita geladeira aberta a noite toda.",
    precisa: ["ESP32", "sensor magnético reed", "ímã na folha da porta"],
    icone: "door-open",
    alexa: "ContactSensor",
    pasta: "firmware/integracoes/sensor-porta",
    gravar: "./scripts/gravar.sh porta",
    placas: ["ESP32", "ESP8266"],
  },
  {
    nome: "Medidor de consumo da casa",
    estado: "codigo-pronto",
    resumo:
      "Quanto a casa inteira está gastando, agora.",
    comoFunciona:
      "Um PZEM-004T com bobina que abraça a fase de entrada do quadro, sem cortar fio nenhum, e devolve tensão, corrente, potência, energia acumulada e fator de potência por Modbus. O SCT-013 no ADC sairia mais barato e mediria só corrente — para virar potência faltariam a tensão e o defasamento, e o número na tela seria chute vezes 127. O acumulado em kWh vive dentro do módulo, então sobrevive a reinício e a falta de luz.",
    precisa: ["ESP32", "PZEM-004T v3 com bobina", "caixa DIN no quadro"],
    icone: "gauge",
    alexa: "não expõe à voz",
    cuidado:
      "O módulo mede tensão de verdade: ele é um aparelho de 127 ou 220V, mesmo com o lado de dados isolado. Instale com o disjuntor geral desligado. E a bobina precisa abraçar um condutor só — em volta de fase e neutro juntos as correntes se cancelam e a leitura dá zero, o que parece defeito e não é.",
    pasta: "firmware/integracoes/medidor-casa",
    gravar: "./scripts/gravar.sh medidor",
    placas: ["ESP32", "ESP8266"],
  },
  {
    nome: "Cortina motorizada",
    estado: "codigo-pronto",
    resumo: "Abre e fecha por voz, por horário ou pelo sol.",
    comoFunciona:
      "Um motor DC com redução e uma ponte H. A posição sai do tempo: o firmware sabe quanto dura o curso inteiro e usa a proporção para parar em qualquer porcentagem. Encoder daria precisão absoluta e exigiria hardware a mais e um zero conhecido; com tempo, o zero se conserta sozinho, porque mandar fechar sempre roda o curso completo mais uma folga até o batente. Fim de curso é opcional e recalibra a cada movimento inteiro.",
    precisa: ["ESP32", "motor DC com redução", "ponte H L298N ou DRV8871", "fonte do motor", "fim de curso (opcional)"],
    icone: "blinds",
    alexa: "Blind",
    cuidado:
      "Nunca acione os dois sentidos da ponte H ao mesmo tempo: nas pontes antigas isso é curto nos dois braços. O firmware sempre passa por parado antes de inverter, e é por isso que existe uma pausa de 250 ms no meio de qualquer troca de sentido.",
    pasta: "firmware/integracoes/cortina",
    gravar: "./scripts/gravar.sh cortina",
    placas: ["ESP32", "ESP8266"],
  },
  {
    nome: "Sensor de vazamento de água",
    estado: "codigo-pronto",
    resumo: "Avisa no primeiro pingo, e pode fechar o registro.",
    comoFunciona:
      "Dois eletrodos no chão perto da máquina ou do boiler, e uma válvula solenoide opcional para fechar a água sozinho. A leitura é pulsada: a trilha só é energizada no instante da medida, algumas vezes por minuto. Eletrodo sob tensão contínua dentro de água vira célula eletrolítica e se dissolve em semanas — pulsando, o mesmo sensor dura anos. Precisa de duas leituras molhadas seguidas para agir, porque fechar a água da casa por um respingo é pior que o respingo.",
    precisa: ["ESP32", "sensor de água ou dois eletrodos inox", "válvula solenoide NA 12V (opcional)"],
    icone: "droplets",
    alexa: "ContactSensor",
    cuidado:
      "Se usar válvula, escolha a normalmente aberta. A normalmente fechada precisa de energia para deixar a água passar, e numa queda de luz a casa fica sem água. E isto é um aviso com corte de conveniência, não um dispositivo de segurança homologado: não substitui registro de gaveta.",
    pasta: "firmware/integracoes/sensor-agua",
    gravar: "./scripts/gravar.sh agua",
    placas: ["ESP32", "ESP8266"],
  },
];
