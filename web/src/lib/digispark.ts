/**
 * Catálogo de automações para o Digispark.
 *
 * O Digispark é o oposto do ESP32 deste projeto, e vale entender a diferença
 * antes de esperar dele o que ele não faz. Não tem Wi-Fi, não tem porta serial,
 * e tem 6 KB de flash úteis — cabe uma automação, não um firmware. O que ele
 * tem de único é o USB por software: o computador o enxerga como teclado ou
 * mouse de verdade, e nenhum sistema pede permissão para um teclado.
 *
 * É por isso que ele resolve o que o ESP32 não resolve. O ESP32 fala com a
 * nuvem; o Digispark fala com a máquina em que está plugado.
 *
 * Espelhado em App/lib/digispark.ts. Ao mudar um, mude o outro na mesma tarefa.
 */

export type CategoriaScript =
  | "primeiro-teste"
  | "produtividade"
  | "sistema"
  | "projeto"
  | "hardware";

export type ScriptDigispark = {
  slug: string;
  nome: string;
  resumo: string;
  categoria: CategoriaScript;
  /** Bibliotecas que precisam estar disponíveis. Todas vêm no pacote da placa. */
  precisa: string[];
  comoFunciona: string;
  /** Aviso que precede plugar. Aparece em destaque. */
  cuidado?: string;
  codigo: string;
};

export const CATEGORIAS: { id: CategoriaScript; nome: string; descricao: string }[] = [
  {
    id: "primeiro-teste",
    nome: "Primeiro teste",
    descricao:
      "Comece por aqui. Provam que a placa, o cabo e o gravador funcionam antes de você culpar o código.",
  },
  {
    id: "produtividade",
    nome: "Produtividade",
    descricao: "Automações do dia a dia, que economizam gesto repetido.",
  },
  {
    id: "sistema",
    nome: "Sistema",
    descricao: "Atalhos de sistema operacional e controle de mídia.",
  },
  {
    id: "projeto",
    nome: "Ligado ao projeto",
    descricao: "Atalhos para o painel da fita e para a bancada.",
  },
  {
    id: "hardware",
    nome: "Sem teclado",
    descricao:
      "O Digispark não serve só para digitar. Estes usam os pinos — e são os que continuam funcionando com a placa longe de qualquer computador, alimentada por uma fonte no VIN.",
  },
];

/** O que a pessoa precisa instalar antes de qualquer script funcionar. */
export const PREPARO = {
  /**
   * O índice original da Digistump saiu do ar e o mantido pela comunidade é o
   * que funciona hoje. Apontar para o antigo é o motivo mais comum de "não
   * aparece a placa na lista".
   */
  indicePlacas:
    "https://raw.githubusercontent.com/ArminJo/DigistumpArduino/master/package_digistump_index.json",
  placa: "Digispark (Default - 16.5mhz)",
  passos: [
    "Arduino IDE → Preferências → URLs adicionais para gerenciadores de placas: cole o índice acima.",
    "Ferramentas → Placa → Gerenciador de placas → procure por Digistump AVR e instale.",
    "Ferramentas → Placa → Digispark (Default - 16.5mhz).",
    "No Linux, instale a regra de udev do micronucleus, senão a gravação falha por permissão.",
  ],
  gravacao: [
    "Escreva o código com a placa DESCONECTADA.",
    "Clique em carregar e espere a mensagem pedindo para plugar.",
    "Só então plugue o Digispark. Você tem 60 segundos para começar.",
    "Não use hub USB: a maioria atrapalha o USB por software do ATtiny85.",
  ],
};

/**
 * O que morde quem chega agora. Cada item aqui custou uma hora para alguém.
 */
export const ARMADILHAS = [
  {
    titulo: "Ele não aparece como porta serial",
    texto:
      "O USB do Digispark é feito em software (V-USB), e ele se apresenta como HID, não como porta. Procurar por /dev/cu.* ou COM não vai achar nada — e não é defeito. É por isso que o painel web e o aplicativo de celular não conseguem detectar a placa: navegador não enxerga HID cru, e o app do Expo não fala USB. Só o aplicativo de computador detecta.",
  },
  {
    titulo: "A janela do bootloader dura cerca de 5 segundos",
    texto:
      "Ao plugar, o micronucleus fica disponível por poucos segundos e depois entrega o controle ao seu código. Se o script começa a digitar assim que liga, você tem essa janela para regravar. Um DigiKeyboard.delay(5000) no início do setup é o que garante que você consiga recuperar a placa depois.",
  },
  {
    titulo: "P3 e P4 são do USB",
    texto:
      "Usar esses dois pinos para outra coisa derruba a comunicação com o computador. Sobram P0, P1, P2 e P5 — e o P5 vem configurado como reset de fábrica na maioria das placas, então na prática são três.",
  },
  {
    titulo: "6 KB, e o teclado come quase 2",
    texto:
      "São 8 KB de flash menos o bootloader. A biblioteca de teclado sozinha ocupa perto de 2 KB. Isso é o suficiente para uma automação bem feita e não é suficiente para duas.",
  },
  {
    titulo: "O layout do teclado é o americano",
    texto:
      "A biblioteca manda códigos de tecla, não letras. Num teclado ABNT2, o que sai pode não ser o que você escreveu — acentos, barra, ponto e vírgula mudam de lugar. Teste antes de confiar numa senha digitada por ele.",
  },
];

export const SCRIPTS: ScriptDigispark[] = [
  {
    slug: "pisca",
    nome: "Pisca-pisca",
    resumo: "O primeiro de todos: prova que a gravação funciona.",
    categoria: "primeiro-teste",
    precisa: [],
    comoFunciona:
      "Acende e apaga o LED da própria placa. Não usa USB nem biblioteca nenhuma, então se este não funcionar o problema é a placa, o cabo ou o gravador — nunca o código. É o teste que separa o hardware do resto, e vale gastar dois minutos com ele antes de qualquer outro.",
    cuidado:
      "O LED é o P1 na maioria das placas, mas há lotes em que ele está no P0. Se não piscar, troque o número antes de achar que a gravação falhou.",
    codigo: `// Pisca o LED da placa. Sem USB, sem biblioteca: o teste mais puro que existe.
// Se este não roda, o problema não é software.

#define LED 1  // P1 na maioria das placas; há lotes com o LED no P0

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}`,
  },
  {
    slug: "ola-teclado",
    nome: "Escrever uma frase",
    resumo: "Prova que o computador aceita a placa como teclado.",
    categoria: "primeiro-teste",
    precisa: ["DigisparkKeyboard"],
    comoFunciona:
      "Espera cinco segundos e escreve uma frase onde estiver o cursor. Os cinco segundos são a parte importante: são eles que te dão tempo de tirar a placa se algo der errado, e de regravar depois. Abra um editor de texto antes de plugar.",
    cuidado:
      "A partir daqui a placa digita sozinha ao ser plugada, em qualquer computador. Um dispositivo que digita pode fazer tudo que você faria pelo teclado — é por isso que não se pluga um USB desconhecido. Vale para o seu também: rotule.",
    codigo: `// Escreve uma frase onde o cursor estiver. Abra um editor antes de plugar.
#include "DigiKeyboard.h"

void setup() {
  // Esta espera não é enfeite: é a janela em que você consegue arrancar a
  // placa se ela começar a digitar no lugar errado, e é o que torna a
  // regravação tranquila depois.
  DigiKeyboard.delay(5000);

  DigiKeyboard.sendKeyStroke(0);  // acorda o host antes da primeira tecla
  DigiKeyboard.println("Ola, aqui e o Digispark do projeto AlexaIoT.");
}

void loop() {
  // Uma vez só. Sem isto ele reescreveria a frase para sempre.
}`,
  },
  {
    slug: "anti-ausencia",
    nome: "Anti-ausência",
    resumo: "Move o mouse um pixel para a tela não dormir.",
    categoria: "produtividade",
    precisa: ["DigisparkMouse"],
    comoFunciona:
      "A cada trinta segundos empurra o cursor um pixel para a direita e traz de volta. O movimento é pequeno demais para atrapalhar, e é movimento de verdade — o sistema não distingue de um humano, porque para ele é um mouse. Resolve apresentação que apaga no meio e sessão remota que cai por inatividade.",
    codigo: `// Mantém a máquina acordada com o menor movimento possível.
#include "DigiMouse.h"

#define PAUSA_MS 30000

void setup() {
  DigiMouse.begin();
}

void loop() {
  // A ida e a volta se cancelam: o cursor termina onde começou, e ninguém
  // percebe o cursor andando sozinho pela tela.
  DigiMouse.moveX(1);
  DigiMouse.delay(80);
  DigiMouse.moveX(-1);

  // O delay do DigiMouse é obrigatório no lugar do delay comum: ele continua
  // atendendo o USB enquanto espera. Com delay() puro o host desconecta.
  for (unsigned int i = 0; i < PAUSA_MS / 50; i++) {
    DigiMouse.delay(50);
  }
}`,
  },
  {
    slug: "bloquear-tela",
    nome: "Bloquear a tela ao plugar",
    resumo: "Um gesto: pluga e a máquina tranca.",
    categoria: "sistema",
    precisa: ["DigisparkKeyboard"],
    comoFunciona:
      "Manda o atalho de bloqueio do sistema assim que é plugado. Vira um chaveiro: você levanta da mesa, pluga, a tela tranca. Escolha o sistema descomentando a linha certa — o atalho é diferente em cada um, e não existe um que sirva para os três.",
    codigo: `// Tranca a tela ao ser plugado. Descomente a linha do seu sistema.
#include "DigiKeyboard.h"

void setup() {
  DigiKeyboard.delay(3000);
  DigiKeyboard.sendKeyStroke(0);

  // Windows: tecla Windows + L
  DigiKeyboard.sendKeyStroke(KEY_L, MOD_GUI_LEFT);

  // macOS: Control + Command + Q
  // DigiKeyboard.sendKeyStroke(KEY_Q, MOD_CONTROL_LEFT | MOD_GUI_LEFT);

  // GNOME: Super + L  (igual ao Windows)
  // DigiKeyboard.sendKeyStroke(KEY_L, MOD_GUI_LEFT);
}

void loop() {
}`,
  },
  {
    slug: "botao-macro",
    nome: "Botão de macro",
    resumo: "Um botão físico no P0 que dispara o atalho.",
    categoria: "produtividade",
    precisa: ["DigisparkKeyboard"],
    comoFunciona:
      "Diferente dos outros, este não faz nada ao ser plugado: espera você apertar um botão ligado entre o P0 e o terra. É o desenho mais seguro do catálogo, porque nada acontece por acidente — e é o que transforma a placa num pedal ou num botão de bancada.",
    cuidado:
      "O pull-up interno mantém o pino em nível alto, então o botão fecha para o terra e o código lê LOW ao apertar. Ligar o botão para o positivo em vez do terra faz ele disparar sozinho o tempo todo.",
    codigo: `// Botão entre P0 e GND. Nada acontece até você apertar.
#include "DigiKeyboard.h"

#define BOTAO 0

void setup() {
  // Pull-up interno: o pino fica em HIGH sozinho, e o botão o puxa para LOW.
  // Sem ele o pino fica solto e lê ruído como aperto.
  pinMode(BOTAO, INPUT_PULLUP);
  DigiKeyboard.delay(3000);
}

void loop() {
  DigiKeyboard.update();  // mantém o USB vivo; sem isto o host derruba a placa

  if (digitalRead(BOTAO) == LOW) {
    DigiKeyboard.sendKeyStroke(0);
    DigiKeyboard.println("texto que voce repete todo dia");

    // Espera soltar, senão um aperto vira dez repetições.
    while (digitalRead(BOTAO) == LOW) DigiKeyboard.update();
    DigiKeyboard.delay(50);  // absorve o repique mecânico do contato
  }
}`,
  },
  {
    slug: "abrir-painel",
    nome: "Abrir o painel da fita",
    resumo: "Pluga e o navegador abre no painel do projeto.",
    categoria: "projeto",
    precisa: ["DigisparkKeyboard"],
    comoFunciona:
      "Abre a caixa de execução do sistema, escreve o endereço do painel e dá enter. É a ponte entre as duas metades do projeto: o ESP32 controla a fita pela nuvem, e o Digispark abre a tela que controla o ESP32.",
    cuidado:
      "As pausas entre os passos são o que faz isto funcionar. O Digispark digita muito mais rápido que qualquer pessoa, e sem esperar o navegador abrir ele escreve o endereço no vazio.",
    codigo: `// Abre o painel do projeto no navegador padrão.
#include "DigiKeyboard.h"

void setup() {
  DigiKeyboard.delay(3000);
  DigiKeyboard.sendKeyStroke(0);

  // Windows: caixa Executar
  DigiKeyboard.sendKeyStroke(KEY_R, MOD_GUI_LEFT);
  // macOS: Spotlight
  // DigiKeyboard.sendKeyStroke(KEY_SPACE, MOD_GUI_LEFT);

  // A janela leva um instante para receber foco. Digitar antes disso manda o
  // texto para quem estava na frente — que é o erro mais comum aqui.
  DigiKeyboard.delay(800);

  DigiKeyboard.println("https://iot-fita-led.vercel.app/painel");
  DigiKeyboard.delay(200);
  DigiKeyboard.sendKeyStroke(KEY_ENTER);
}

void loop() {
}`,
  },
  {
    slug: "controle-midia",
    nome: "Controle de mídia",
    resumo: "Dois botões: play e mudo.",
    categoria: "sistema",
    precisa: ["DigisparkKeyboard"],
    comoFunciona:
      "Botões no P0 e no P2 mandam teclas de mídia, que funcionam em qualquer player sem configurar nada. É o mesmo desenho do botão de macro, com dois em vez de um — e mostra como crescer o catálogo sem crescer o código.",
    cuidado:
      "Nem todo sistema aceita teclas de mídia pela descrição HID que essa biblioteca declara. Se não responder, o caminho é trocar por um atalho do próprio player.",
    codigo: `// Play/pausa no P0, mudo no P2. Ambos fecham para o GND.
#include "DigiKeyboard.h"

#define PLAY 0
#define MUDO 2

void setup() {
  pinMode(PLAY, INPUT_PULLUP);
  pinMode(MUDO, INPUT_PULLUP);
  DigiKeyboard.delay(3000);
}

void aoApertar(uint8_t pino, uint8_t tecla) {
  if (digitalRead(pino) != LOW) return;
  DigiKeyboard.sendKeyStroke(tecla);
  while (digitalRead(pino) == LOW) DigiKeyboard.update();
  DigiKeyboard.delay(50);
}

void loop() {
  DigiKeyboard.update();
  aoApertar(PLAY, KEY_MEDIA_PLAY_PAUSE);
  aoApertar(MUDO, KEY_MEDIA_MUTE);
}`,
  },
  {
    slug: "texto-longo",
    nome: "Escrever texto guardado",
    resumo: "Endereço, chave PIX, assinatura — o que você repete.",
    categoria: "produtividade",
    precisa: ["DigisparkKeyboard"],
    comoFunciona:
      "Guarda um texto e escreve com um aperto de botão. Serve para o que você digita toda semana e nunca lembra por inteiro: endereço completo, chave PIX, número de matrícula, bloco de assinatura de e-mail.",
    cuidado:
      "O texto fica em texto puro dentro da placa, e qualquer pessoa com ela em mãos e o micronucleus consegue ler de volta. Isso não serve para senha — use um gerenciador de senhas para isso. Serve para o que é chato de digitar, não para o que é secreto.",
    codigo: `// Escreve um texto guardado quando o botão do P0 é apertado.
#include "DigiKeyboard.h"

#define BOTAO 0

// Texto puro, legível por quem tiver a placa. Nada que seja segredo.
const char TEXTO[] = "Rua Exemplo, 123 - Bairro - Cidade/UF - CEP 00000-000";

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  DigiKeyboard.delay(3000);
}

void loop() {
  DigiKeyboard.update();

  if (digitalRead(BOTAO) == LOW) {
    DigiKeyboard.sendKeyStroke(0);
    DigiKeyboard.print(TEXTO);
    while (digitalRead(BOTAO) == LOW) DigiKeyboard.update();
    DigiKeyboard.delay(50);
  }
}`,
  },
  {
    slug: "recuperar",
    nome: "Recuperar a placa",
    resumo: "Não é um script: é o que fazer quando ela não para de digitar.",
    categoria: "primeiro-teste",
    precisa: [],
    comoFunciona:
      "Se você gravou algo que digita sem parar, a placa fica difícil de regravar — ela assume o teclado antes de você clicar em carregar. O jeito é inverter a ordem: mande carregar com ela desconectada, espere a mensagem pedindo para plugar, e só então plugue. O micronucleus pega a placa nos primeiros segundos, antes do seu código assumir. Grave este pisca-pisca por cima para devolver a placa ao estado calmo.",
    cuidado:
      "Se mesmo assim não pegar, o problema costuma ser hub USB ou cabo só de carga. Ligue direto na máquina e use um cabo que você sabe que transfere dados.",
    codigo: `// Grave este por cima para calar uma placa que digita sem parar.
// Ele não usa USB, então devolve a placa ao estado mais fácil de regravar.

#define LED 1

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(100);
  digitalWrite(LED, LOW);
  delay(900);
}`,
  },
  {
    slug: "fita-por-botao",
    nome: "Botão físico que abre a fita no painel",
    resumo: "Um botão na bancada, e a página da fita abre no computador.",
    categoria: "projeto",
    precisa: ["DigisparkKeyboard"],
    comoFunciona:
      "Um botão entre P0 e o GND, com o pull-up interno ligado. Ao apertar, o Digispark abre a caixa de execução do sistema e digita o endereço do painel. É o gesto mais curto entre estar na bancada e ver o estado da placa — sem tirar a mão do ferro de solda para procurar a aba certa.",
    cuidado:
      "O pull-up interno deixa o pino em nível alto em repouso, então o botão fecha para o GND. Ligar o botão ao 5V é o erro comum: o pino já está alto, e nada acontece.",
    codigo: `// Botão em P0 (o outro lado no GND) abre o painel da fita.
// Nada de resistor externo: o pull-up interno do ATtiny85 resolve.

#include "DigiKeyboard.h"

#define BOTAO 0
#define PAINEL "https://iot-fita-led.vercel.app/painel"

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
}

void loop() {
  DigiKeyboard.update();  // mantém o USB vivo entre os apertos

  if (digitalRead(BOTAO) == LOW) {
    // Windows: Win+R. No macOS, troque por GUI+SPACE (Spotlight).
    DigiKeyboard.sendKeyStroke(KEY_R, MOD_GUI_LEFT);
    DigiKeyboard.delay(600);
    DigiKeyboard.println(PAINEL);
    DigiKeyboard.delay(2000);   // não repetir enquanto o dedo ainda está no botão
  }

  DigiKeyboard.delay(30);       // debounce simples
}`,
  },
  {
    slug: "pisca-alerta",
    nome: "Alerta visual com LED RGB",
    resumo: "Três pinos, três cores, e um aviso que se vê do outro lado da sala.",
    categoria: "hardware",
    precisa: [],
    comoFunciona:
      "Um LED RGB de cátodo comum em P0, P1 e P2, com um resistor de 220 ohm em cada perna. Os três pinos fazem PWM, então dá para misturar cor. Serve de aviso de bancada: verde quando o teste passou, vermelho quando falhou, sem depender de olhar a tela.",
    cuidado:
      "Resistor em cada perna, não um só no cátodo comum. Com um resistor compartilhado, o brilho de cada cor muda conforme as outras acendem — e a mistura sai errada.",
    codigo: `// LED RGB de cátodo comum: R em P0, G em P1, B em P2.
// Um resistor de 220 ohm em CADA perna, e o cátodo no GND.

#define R 0
#define G 1
#define B 2

void cor(int r, int g, int b) {
  analogWrite(R, r);
  analogWrite(G, g);
  analogWrite(B, b);
}

void setup() {
  pinMode(R, OUTPUT);
  pinMode(G, OUTPUT);
  pinMode(B, OUTPUT);
}

void loop() {
  cor(255, 0, 0);   delay(600);   // vermelho
  cor(0, 255, 0);   delay(600);   // verde
  cor(0, 0, 255);   delay(600);   // azul
  cor(255, 140, 0); delay(600);   // âmbar, o acento do painel
}`,
  },
  {
    slug: "sensor-luz",
    nome: "Sensor de luz que acende sozinho",
    resumo: "Um LDR lendo o ambiente, e uma saída que reage sem computador nenhum.",
    categoria: "hardware",
    precisa: [],
    comoFunciona:
      "Um LDR e um resistor de 10k formam um divisor de tensão em P2, que é entrada analógica (A1). Quando escurece, a leitura cai e o Digispark aciona a saída em P0. É o projeto que mostra a placa fazendo algo sozinha: sem USB, alimentada por uma fonte no VIN.",
    cuidado:
      "P2 é A1, e não A2 — a numeração analógica do ATtiny85 não segue a dos pinos. Ler A2 devolve o valor de P4, que é uma das linhas do USB, e o número vai parecer aleatório.",
    codigo: `// LDR + resistor de 10k em P2 (que é a entrada analógica A1).
// Saída em P0: um LED, ou o IN de um módulo relé.

#define SAIDA 0
#define SENSOR A1     // A1 é o P2. Não é engano.
#define LIMIAR 400    // ajuste medindo no seu ambiente

void setup() {
  pinMode(SAIDA, OUTPUT);
}

void loop() {
  int luz = analogRead(SENSOR);

  // A margem evita o pisca-pisca no exato ponto do limiar, quando a leitura
  // oscila um ou dois valores por ruído.
  if (luz < LIMIAR - 20) digitalWrite(SAIDA, HIGH);
  if (luz > LIMIAR + 20) digitalWrite(SAIDA, LOW);

  delay(200);
}`,
  },
  {
    slug: "contador-usb",
    nome: "Volume por potenciômetro",
    resumo: "Um botão giratório de volume, que o sistema entende como teclado de mídia.",
    categoria: "hardware",
    precisa: ["DigisparkKeyboard"],
    comoFunciona:
      "Um potenciômetro em P2 vira um botão de volume físico. O Digispark lê a posição, compara com a anterior e manda as teclas de mídia correspondentes. O sistema não sabe que é um potenciômetro: para ele, alguém está apertando volume para cima muitas vezes.",
    cuidado:
      "Mandar uma tecla por leitura entope a fila do sistema e trava o cursor. O código só reage quando o giro passa de um degrau, que é o que separa movimento de ruído do conversor.",
    codigo: `// Potenciômetro de 10k em P2 (A1): as pontas em 5V e GND, o meio no pino.

#include "DigiKeyboard.h"

#define POT A1
#define DEGRAU 12     // quanto precisa girar para valer um passo

int anterior = 0;

void setup() {
  anterior = analogRead(POT);
}

void loop() {
  DigiKeyboard.update();

  int agora = analogRead(POT);
  int delta = agora - anterior;

  if (abs(delta) > DEGRAU) {
    // KEY_MEDIA_* não existe na DigisparkKeyboard; estas são as teclas de
    // volume do teclado comum, que todo sistema aceita.
    for (int i = 0; i < abs(delta) / DEGRAU; i++) {
      DigiKeyboard.sendKeyStroke(delta > 0 ? 0x80 : 0x81);
      DigiKeyboard.delay(20);
    }
    anterior = agora;
  }

  DigiKeyboard.delay(50);
}`,
  },
];
