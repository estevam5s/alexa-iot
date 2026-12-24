// ---------------------------------------------------------------------------
// Diagnóstico da fita endereçável: descobre em que pino o fio de dados está.
//
// É o irmão do diagnostico-rele. Aquele varre os GPIOs procurando o relé pelo
// clique; este varre procurando a fita pela luz.
//
// Não usa Wi-Fi, MQTT, Sinric nem banco. Nada de nuvem, nada de credencial:
// se acender aqui, o problema estava na configuração; se não acender aqui, o
// problema é físico e nenhum ajuste de software vai resolver.
//
// Como funciona: registra a mesma fita em 17 pinos diferentes e acende um de
// cada vez, dois segundos e meio cada, anunciando no monitor serial qual está
// ativo. Você olha para a fita; quando ela acender, o pino que estiver escrito
// na tela é o pino onde o fio realmente está.
//
// A cor é BRANCO de propósito. Branco é vermelho, verde e azul no máximo ao
// mesmo tempo, então independe da ordem de cores — uma fita BRG lida como RGB
// mostra branco do mesmo jeito. Assim este teste separa "não chega dado" de
// "chega dado com a ordem errada", que é outra conversa.
//
// Depois da varredura vem a segunda rodada, só com os três primeiros pixels
// acesos. Três pixels puxam quase nada; se a fita acender nesta parte e ficar
// apagada na primeira, a fonte não dá conta do conjunto todo.
//
//   ./scripts/gravar.sh diagnostico-fita
//   ./scripts/monitor.sh
//
// Terminado o diagnóstico, volte para o firmware de verdade:
//
//   ./scripts/gravar.sh rgb
// ---------------------------------------------------------------------------

#include <FastLED.h>

// Não precisa bater com a fita: sobrar dado é inofensivo, o excesso cai no
// vazio depois do último pixel. Faltar é que deixaria um pedaço apagado.
#define NUM_LEDS 60

// A fita é de 12V. O teto de corrente vale para o conjunto inteiro no branco,
// que é justamente o pior caso — e é onde uma fonte fraca se denuncia.
#define TENSAO_FITA 12
#define LIMITE_MILIAMPERES 4000

#define TEMPO_POR_PINO_MS 2500

CRGB leds[NUM_LEDS];

struct Alvo {
  const char *nome;
  CLEDController *controlador;
};

// Ficam de fora: 6 a 11, que falam com a memória flash e travam a placa; 34 a
// 39, que só entram sinal e não saem; e 1 e 3, que são a própria serial — usar
// qualquer um deles quebraria este diagnóstico em vez de ajudar.
Alvo alvos[17];
int total = 0;

// A FastLED recebe o pino como parâmetro de template, então cada um precisa
// aparecer escrito. Não há laço que resolva isso: é decidido na compilação.
#define REGISTRAR(pino)                                                        \
  alvos[total].nome = "GPIO " #pino;                                           \
  alvos[total].controlador =                                                   \
      &FastLED.addLeds<WS2811, pino, BRG>(leds, NUM_LEDS);                     \
  total++;

void apagarTudo() {
  fill_solid(leds, NUM_LEDS, CRGB::Black);
  for (int i = 0; i < total; i++) alvos[i].controlador->showLeds(255);
}

void setup() {
  Serial.begin(115200);
  delay(600);

  Serial.println("\n\n=== diagnóstico da fita endereçável ===");
  Serial.println("Olhe para a fita. Quando ela acender, anote o pino da tela.\n");

  REGISTRAR(13)
  REGISTRAR(12)
  REGISTRAR(14)
  REGISTRAR(27)
  REGISTRAR(26)
  REGISTRAR(25)
  REGISTRAR(33)
  REGISTRAR(32)
  REGISTRAR(4)
  REGISTRAR(16)
  REGISTRAR(17)
  REGISTRAR(5)
  REGISTRAR(18)
  REGISTRAR(19)
  REGISTRAR(21)
  REGISTRAR(22)
  REGISTRAR(23)

  FastLED.setMaxPowerInVoltsAndMilliamps(TENSAO_FITA, LIMITE_MILIAMPERES);
  FastLED.setBrightness(255);

  Serial.printf("%d pinos na varredura, %d ms cada.\n\n", total,
                TEMPO_POR_PINO_MS);
  apagarTudo();
  delay(500);
}

void loop() {
  // ------------------------------------------------- rodada 1: fita inteira
  Serial.println("--- rodada 1: fita inteira em branco ---");
  for (int i = 0; i < total; i++) {
    apagarTudo();
    fill_solid(leds, NUM_LEDS, CRGB::White);
    alvos[i].controlador->showLeds(255);

    Serial.printf("  [%2d/%2d] %-8s  <- acendeu agora?\n", i + 1, total,
                  alvos[i].nome);
    delay(TEMPO_POR_PINO_MS);
  }

  // ------------------------------------------- rodada 2: só 3 pixels
  // Se a fita reagir aqui e não na rodada 1, o dado chega e o que falta é
  // corrente: a fonte não segura o conjunto inteiro no branco.
  Serial.println("\n--- rodada 2: só os 3 primeiros pixels (quase sem corrente) ---");
  for (int i = 0; i < total; i++) {
    apagarTudo();
    for (int p = 0; p < 3 && p < NUM_LEDS; p++) leds[p] = CRGB::White;
    alvos[i].controlador->showLeds(255);

    Serial.printf("  [%2d/%2d] %-8s  <- acendeu agora?\n", i + 1, total,
                  alvos[i].nome);
    delay(TEMPO_POR_PINO_MS);
  }

  Serial.println("\n=== fim da varredura, recomeçando ===\n");
  apagarTudo();
  delay(1500);
}
