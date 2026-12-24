/**
 * O projeto na versão definitiva: placa soldada dentro de uma caixa impressa.
 *
 * A protoboard existe para descobrir se a ideia funciona. Ela não serve de
 * produto: o contato é por pressão de mola, oxida, afrouxa com vibração e solta
 * quando alguém esbarra na bancada. Numa fita ligada à rede o pior que acontece
 * é apagar; num relé de cafeteira, o fio que salta é o de 127 V.
 *
 * Os números aqui não são estimativa: saíram do gerador em hardware/caixa, que
 * confere a malha e calcula o volume antes de gravar o STL.
 */

export const CAIXA = {
  externoLargura: 83,
  externoProfundidade: 103,
  alturaFechada: 37.5,
  internoLargura: 78,
  internoProfundidade: 98,
  alturaLivre: 25.9,
  parede: 2.5,
  volumeBase: 51.0,
  volumeTampa: 23.5,
  gramasPla: 92,
  /** Placa ilhada de 7 x 9 cm, a mais comum nas lojas. */
  placaLargura: 70,
  placaProfundidade: 90,
};

/**
 * As caixas, uma por projeto.
 *
 * A página do projeto final descrevia UMA caixa — a da fita — como se fosse a
 * caixa do projeto. Com quatro produtos isso deixou de ser verdade de um jeito
 * que importa: a da cafeteira precisa de mais volume e de isolamento porque
 * dentro dela passa 127 V, e a da cortina precisa ser maior porque um Arduino
 * UNO R4 tem 68,6 x 53,4 mm contra os 55 x 28 de um ESP32.
 *
 * `gerada` distingue o que saiu do gerador em `hardware/caixa` — com malha
 * conferida e volume calculado — do que está dimensionado no papel. Os números
 * da segunda categoria são reais (medidas de componente que existe), mas
 * ninguém imprimiu.
 */
export type CaixaDeProjeto = {
  slug: string;
  nome: string;
  /** `gerada` tem STL conferido; `dimensionada` foi calculada e não impressa. */
  estado: "gerada" | "dimensionada";
  externoLargura: number;
  externoProfundidade: number;
  alturaFechada: number;
  gramasPla: number;
  /** A placa que mora dentro, e o que ela obriga. */
  placa: string;
  /** Por que esta caixa não é a mesma da anterior. */
  porque: string;
  /** O que ela tem de diferente, item a item. */
  diferencas: string[];
};

export const CAIXAS: CaixaDeProjeto[] = [
  {
    slug: "fita-led",
    nome: "Fita de LED",
    estado: "gerada",
    externoLargura: 83,
    externoProfundidade: 103,
    alturaFechada: 37.5,
    gramasPla: 92,
    placa: "ESP32 WROOM em placa ilhada de 7 × 9 cm",
    porque:
      "É a caixa original, e a única com STL gerado e malha conferida. Tudo aqui dentro é de baixa tensão: o pior que um erro faz é apagar a fita.",
    diferencas: [
      "Passagem lateral para o cabo de dados da fita e para o P4 da fonte de 12 V",
      "Recorte do USB alinhado ao ESP32, para regravar sem abrir a caixa",
      "Sem exigência de isolamento: 12 V não pede distância de escoamento",
    ],
  },
  {
    slug: "cafeteira",
    nome: "Cafeteira",
    estado: "dimensionada",
    externoLargura: 96,
    externoProfundidade: 118,
    alturaFechada: 45,
    gramasPla: 128,
    placa: "ESP32 WROOM e módulo relé de 1 canal, em placa ilhada de 7 × 9 cm",
    porque:
      "Aqui passa 127 V, e isso muda a caixa inteira: ela deixa de ser um invólucro bonito e passa a ser o que separa a rede elétrica de quem encosta.",
    diferencas: [
      "13 mm a mais de altura: o relé tem 15,5 mm e a bobina não pode encostar na tampa",
      "Divisória interna entre o lado de 3,3 V e o lado da rede, com 8 mm de distância de escoamento",
      "Prensa-cabo nas duas entradas de 127 V — cabo de rede que passa por furo liso arranca",
      "Sem recorte de USB voltado para fora: abrir a caixa energizada é o gesto que ela precisa dificultar",
    ],
  },
  {
    slug: "cortina",
    nome: "Cortina motorizada",
    estado: "dimensionada",
    externoLargura: 104,
    externoProfundidade: 126,
    alturaFechada: 45,
    gramasPla: 146,
    placa: "Arduino UNO R4 WiFi (68,6 × 53,4 mm) e módulo relé de 2 canais",
    porque:
      "A maior das três, por dois motivos somados: o UNO R4 é fisicamente maior que um ESP32, e aqui também passa 127 V — com dois canais de relé em vez de um.",
    diferencas: [
      "Furação de 68,6 × 53,4 mm com os 4 furos M3 do padrão Arduino, que não é o do ESP32",
      "Recorte para o jaque de alimentação, que o ESP32 não tem",
      "Janela sobre a matriz de LEDs da placa: é o painel de estado do firmware, e uma caixa fechada o esconderia",
      "Mesma divisória e mesmos prensa-cabos da cafeteira, com espaço para o módulo de 2 canais",
    ],
  },
];

export type ParteDaCaixa = {
  id: string;
  nome: string;
  texto: string;
  cor: string;
};

/** Cada peça que ganha destaque e explicação na lista lateral. */
export const PARTES_DA_CAIXA: ParteDaCaixa[] = [
  {
    id: "tampa",
    nome: "Tampa",
    texto:
      "Fecha por cima e prende com quatro parafusos M3. Os rasgos no meio são respiro: o regulador de 5V esquenta quando a fita puxa corrente.",
    cor: "#7a8a99",
  },
  {
    id: "esp",
    nome: "ESP32 em soquete",
    texto:
      "Encaixado em barra fêmea, nunca soldado direto. Sai para regravar por cabo se o envio pela rede falhar. O USB fica de frente para o entalhe da parede esquerda.",
    cor: "#123a2a",
  },
  {
    id: "regulador",
    nome: "Regulador 12V para 5V",
    texto:
      "É o que elimina o cabo USB: tira os 5V do próprio 12V da fonte. Ajuste para 5,0V com o multímetro antes de encaixar o ESP32.",
    cor: "#1b4fa0",
  },
  {
    id: "ci",
    nome: "74AHCT125",
    texto:
      "Eleva o dado de 3,3V para 5V. Em soquete também: é a peça mais provável de queimar se der curto na saída.",
    cor: "#1a1a1a",
  },
  {
    id: "capacitor",
    nome: "Capacitor 1000 µF",
    texto:
      "Amortece o tranco quando a fita acende de uma vez. É o componente mais alto da placa, e o que define a altura interna da caixa.",
    cor: "#2b3a55",
  },
  {
    id: "bornes",
    nome: "Bornes de entrada e saída",
    texto:
      "Dois na borda da frente, alinhados com os entalhes: 12V da fonte à esquerda, fita à direita. Entre eles corre o fio grosso que leva os 3A.",
    cor: "#1f7a34",
  },
  {
    id: "placa",
    nome: "Placa ilhada 7 x 9 cm",
    texto:
      "Apoiada em quatro pilares de 5 mm, o que deixa espaço para as pernas soldadas por baixo sem raspar no piso.",
    cor: "#3f6d4a",
  },
  {
    id: "base",
    nome: "Base impressa",
    texto:
      "Paredes de 2,5 mm com entalhes abertos no topo. Nenhum furo no meio de parede: assim imprime sem suporte nenhum.",
    cor: "#6b7280",
  },
];

export type Peca = {
  arquivo: string;
  nome: string;
  descricao: string;
  tempo: string;
  gramas: number;
};

export const PECAS: Peca[] = [
  {
    arquivo: "caixa-base.stl",
    nome: "Base",
    descricao:
      "Piso, quatro paredes e os apoios da placa. Imprime apoiada no fundo, sem suporte.",
    tempo: "cerca de 2 h",
    gramas: 63,
  },
  {
    arquivo: "caixa-tampa.stl",
    nome: "Tampa",
    descricao:
      "Chapa com respiros e o lábio que entra na cavidade. Imprime com a face lisa na mesa.",
    tempo: "cerca de 1 h",
    gramas: 29,
  },
];

/** Ajustes de fatiamento. Valem para qualquer impressora de bico 0,4 mm. */
export const IMPRESSAO = [
  { item: "Material", valor: "PLA ou PETG", nota: "PETG se a caixa ficar em lugar quente" },
  { item: "Altura de camada", valor: "0,2 mm", nota: "0,28 também serve e corta o tempo em um terço" },
  { item: "Perímetros", valor: "3", nota: "a parede tem 2,5 mm e já sai maciça" },
  { item: "Preenchimento", valor: "20%", nota: "quase não há volume interno para preencher" },
  { item: "Suporte", valor: "nenhum", nota: "o modelo foi desenhado para dispensar" },
  { item: "Balsa ou borda", valor: "borda de 5 mm", nota: "a base é alta e estreita, ajuda a não descolar" },
  { item: "Temperatura", valor: "200 °C e mesa a 60 °C", nota: "valores de PLA; PETG pede 235 e 80" },
];

// ---------------------------------------------------------------- circuito

export type Componente = {
  ref: string;
  item: string;
  papel: string;
  preco: string;
  atencao?: string;
};

export const COMPONENTES: Componente[] = [
  {
    ref: "PL1",
    item: "Placa ilhada 7 x 9 cm",
    papel: "A base de tudo. Ilhada, com um furo por ponto, e não a de trilhas.",
    preco: "R$ 8",
  },
  {
    ref: "ESP1",
    item: "ESP32 Freenove WROOM",
    papel: "O mesmo do protótipo, agora em soquete.",
    preco: "já tem",
    atencao: "Não solde o ESP32 direto na placa. Em barra fêmea ele sai para regravar ou trocar.",
  },
  {
    ref: "J1, J2",
    item: "Barra de pinos fêmea 1x19, duas unidades",
    papel: "O soquete onde o ESP32 encaixa.",
    preco: "R$ 4",
  },
  {
    ref: "REG1",
    item: "Módulo regulador MP1584EN",
    papel: "Converte os 12 V da fonte em 5 V para o ESP32. É o que elimina o cabo USB.",
    preco: "R$ 10",
    atencao: "Sai de fábrica em tensão qualquer. Ajuste para 5,0 V ANTES de encostar no ESP32.",
  },
  {
    ref: "CI1",
    item: "74AHCT125 em encapsulamento DIP-14",
    papel: "Eleva o dado de 3,3 V para 5 V, que é o nível que a WS2811 reconhece com folga.",
    preco: "R$ 8",
  },
  {
    ref: "SOQ1",
    item: "Soquete DIP-14",
    papel: "Para o circuito integrado sair sem dessoldar.",
    preco: "R$ 2",
  },
  {
    ref: "R1",
    item: "Resistor 330 Ω, 1/4 W",
    papel: "Em série com o dado, segurando o degrau de tensão na entrada da fita.",
    preco: "R$ 0,20",
  },
  {
    ref: "C1",
    item: "Capacitor eletrolítico 1000 µF 25 V",
    papel: "Amortece o tranco de corrente quando a fita acende de uma vez.",
    preco: "R$ 2",
    atencao: "Tem polaridade. A perna curta e a tarja clara são o negativo.",
  },
  {
    ref: "C2",
    item: "Capacitor cerâmico 100 nF",
    papel: "Desacopla a alimentação do circuito integrado. Fica colado nos pinos 14 e 7.",
    preco: "R$ 0,50",
  },
  {
    ref: "X1",
    item: "Borne KF301 de 2 vias",
    papel: "Entrada dos 12 V da fonte.",
    preco: "R$ 2",
  },
  {
    ref: "X2",
    item: "Borne KF301 de 3 vias",
    papel: "Saída para a fita: 12 V, dado e terra.",
    preco: "R$ 3",
  },
  {
    ref: "F1",
    item: "Porta-fusível de placa e fusível 5 A",
    papel: "Se algo entrar em curto, queima o fusível e não a fonte nem a fiação.",
    preco: "R$ 5",
  },
  {
    ref: "W1",
    item: "Fio 20 AWG, vermelho e preto",
    papel: "O caminho dos 12 V até a fita. Fio fino aquece com 3 A.",
    preco: "R$ 5",
  },
  {
    ref: "MEC",
    item: "Parafusos M3: quatro de 8 mm e quatro de 12 mm",
    papel: "Os curtos prendem a placa nos apoios; os longos fecham a tampa.",
    preco: "R$ 5",
  },
];

export const CUSTO_TOTAL = "cerca de R$ 55, fora o ESP32 e a fonte";

/** As ligações do circuito, em texto, para conferir contra a placa montada. */
export type Ligacao = { de: string; para: string; nota: string; grossa?: boolean };

export const LIGACOES: Ligacao[] = [
  {
    de: "X1 pino 1 (+12V)",
    para: "F1 fusível",
    nota: "Tudo que entra passa pelo fusível antes de qualquer outra coisa.",
    grossa: true,
  },
  {
    de: "F1 fusível",
    para: "trilho +12V",
    nota: "Daqui saem o capacitor, o regulador e a saída da fita.",
    grossa: true,
  },
  {
    de: "trilho +12V",
    para: "X2 pino 1 (12V da fita)",
    nota: "Fio de 20 AWG, direto de borne a borne. É o caminho que leva os 3 A.",
    grossa: true,
  },
  { de: "trilho +12V", para: "C1 positivo", nota: "O negativo vai ao terra. Confira a tarja." },
  { de: "trilho +12V", para: "REG1 IN+", nota: "Entrada do regulador." },
  { de: "REG1 OUT+", para: "trilho 5V", nota: "Só depois de ajustado para 5,0 V." },
  { de: "trilho 5V", para: "ESP1 pino 5V", nota: "É isto que dispensa o cabo USB." },
  { de: "trilho 5V", para: "CI1 pino 14 (VCC)", nota: "Alimentação do circuito integrado." },
  { de: "CI1 pino 14", para: "CI1 pino 7", nota: "Com o capacitor C2 de 100 nF entre os dois." },
  { de: "ESP1 GPIO13", para: "CI1 pino 2 (1A)", nota: "Entrada do buffer: o dado em 3,3 V." },
  { de: "CI1 pino 1 (1OE)", para: "terra", nota: "Nível baixo habilita o buffer 1." },
  { de: "CI1 pino 3 (1Y)", para: "R1", nota: "Saída do buffer, agora em 5 V." },
  { de: "R1", para: "X2 pino 2 (dado da fita)", nota: "O resistor fica o mais perto possível da saída." },
  {
    de: "CI1 pinos 4, 10 e 13",
    para: "trilho 5V",
    nota: "Buffers que sobraram, desligados. Entrada solta em CMOS oscila e esquenta.",
  },
  { de: "CI1 pinos 5, 9 e 12", para: "terra", nota: "Entradas dos buffers desligados, aterradas." },
  {
    de: "X1 pino 2, REG1 GND, CI1 pino 7, ESP1 GND, C1 negativo",
    para: "X2 pino 3",
    nota: "Terra comum. Tudo se encontra aqui, inclusive o terra da fita.",
    grossa: true,
  },
];

// -------------------------------------------------------------- montagem

export type PassoSolda = {
  titulo: string;
  paragrafos: string[];
  comando?: string;
  confere?: string;
  /** Passo em que errar custa um componente, e não cinco minutos. */
  perigo?: boolean;
};

export const PASSOS_SOLDA: PassoSolda[] = [
  {
    titulo: "Posicione tudo antes de soldar nada",
    paragrafos: [
      "Encaixe os componentes na placa sem solda e veja se cabe. O ESP32 precisa ficar com o USB apontando para a parede esquerda da caixa, senão o entalhe não serve de nada.",
      "Deixe os bornes na borda da frente, alinhados com os entalhes: o de força na altura dos 18 mm e o da fita na dos 44 mm, medindo do canto esquerdo.",
    ],
    confere: "A placa entra na caixa com folga e nenhum componente encosta na parede.",
  },
  {
    titulo: "Solde do mais baixo para o mais alto",
    paragrafos: [
      "Resistor, soquete do circuito integrado, capacitor cerâmico, barras fêmea, bornes, porta-fusível e por último o capacitor eletrolítico.",
      "A ordem existe porque a placa fica apoiada de cabeça para baixo enquanto você solda. Componente alto soldado cedo faz a placa balançar e as juntas seguintes saem frias.",
      "Junta boa tem formato de vulcão, brilhante, cobrindo a ilha inteira. Bola opaca e redonda é junta fria: reaqueça e acrescente estanho.",
    ],
    confere: "Nenhuma junta opaca, nenhum ponto de estanho tocando o vizinho.",
  },
  {
    titulo: "Não solde o ESP32 nem o circuito integrado",
    paragrafos: [
      "Os dois entram em soquete. O ESP32 precisa sair para regravar por cabo se um dia o OTA falhar, e o 74AHCT125 é a peça mais provável de queimar se algo der errado na saída.",
      "Solde as barras fêmea com o ESP32 encaixado nelas, sem energia. Assim elas ficam alinhadas e a placa entra depois sem forçar.",
    ],
    confere: "O ESP32 entra e sai sem precisar de força.",
  },
  {
    titulo: "Puxe os 12 V com fio grosso, de borne a borne",
    paragrafos: [
      "O caminho que leva os 12 V até a fita não passa pelas ilhas: vai de fio 20 AWG direto do borne de entrada ao de saída, por baixo da placa.",
      "Três ampères numa trilha de placa ilhada aquecem, e placa ilhada nem trilha tem — o que existe é a ponte de estanho que você fizer, e ela não foi feita para isso.",
    ],
    confere: "O fio de 12 V vai de borne a borne sem passar por nenhuma ilha intermediária.",
    perigo: true,
  },
  {
    titulo: "Ajuste o regulador para 5,0 V antes de tudo",
    paragrafos: [
      "Com o soquete do ESP32 vazio e o circuito integrado fora, ligue a fonte de 12 V. Meça a saída do regulador com o multímetro e gire o trimpot até chegar em 5,0 V.",
      "Os módulos MP1584EN saem de fábrica com a saída em qualquer valor, às vezes acima de 10 V. Encaixar o ESP32 antes de conferir é a forma mais rápida de perder a placa.",
    ],
    confere: "O multímetro marca entre 4,9 e 5,1 V, e o valor não muda sozinho.",
    perigo: true,
  },
  {
    titulo: "Confira a continuidade com o multímetro",
    paragrafos: [
      "Fonte desligada, multímetro no apito. Entre o trilho de 12 V e o terra não pode apitar: se apitar, existe curto e a fonte vai desarmar ou o fusível vai queimar.",
      "Confira também que o terra é mesmo comum: apito entre o negativo do borne de entrada, o GND do soquete do ESP32 e o pino 3 do borne de saída.",
    ],
    confere: "Sem apito entre 12 V e terra. Com apito entre todos os pontos de terra.",
  },
  {
    titulo: "Só agora encaixe o ESP32 e o circuito integrado",
    paragrafos: [
      "Repare na marca do pino 1 do 74AHCT125: é a meia-lua ou o ponto numa das pontas. Encaixado ao contrário ele esquenta em segundos.",
      "Ligue a fonte e observe. O LED do ESP32 acende, e em alguns segundos a fita responde ao painel.",
    ],
    comando: "python3 scripts/boot.py",
    confere: "O log mostra a placa conectando ao Wi-Fi e ao Sinric, sem reinício em ciclo.",
  },
  {
    titulo: "Feche a caixa",
    paragrafos: [
      "Placa nos quatro apoios com os parafusos de 8 mm, sem apertar demais: rosca em plástico impresso espana fácil.",
      "Passe os cabos pelos entalhes, encaixe a tampa pelo lábio e prenda com os parafusos de 12 mm.",
    ],
    confere: "A tampa fecha sem forçar e nenhum fio fica prensado entre ela e a parede.",
  },
];

/** O que a caixa resolve e que a protoboard não resolvia. */
export const POR_QUE_SAIR_DA_PROTOBOARD = [
  {
    titulo: "Contato por mola afrouxa",
    texto:
      "A protoboard segura o fio por pressão. Com o tempo a mola cede, o contato oxida e a fita começa a piscar sem motivo aparente. Solda não afrouxa.",
  },
  {
    titulo: "Um esbarrão desfaz tudo",
    texto:
      "Qualquer jumper que salte muda o circuito em silêncio. Se o que saltar for o terra comum, a fita acende cores aleatórias e você vai procurar o defeito no software.",
  },
  {
    titulo: "Três ampères não são para jumper",
    texto:
      "Jumper de protoboard é fio 26 AWG. Ele aquece com a corrente da fita inteira acesa. Na placa definitiva esse caminho vira fio 20 AWG e passa longe das ilhas.",
  },
  {
    titulo: "Some o cabo USB",
    texto:
      "O regulador tira os 5 V do próprio 12 V da fonte. O aparelho passa a ter um cabo só, o da tomada, e liga sozinho quando volta a energia.",
  },
  {
    titulo: "A caixa é a parte elétrica",
    texto:
      "Fechada, ela evita que um clipe de papel ou uma gota d'água encoste no circuito. Também é o que faz o projeto deixar de parecer experimento em cima da mesa.",
  },
];
