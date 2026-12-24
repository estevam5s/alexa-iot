// ---------------------------------------------------------------------------
// Diagnóstico do relé: descobre em qual pino o fio de sinal está ligado.
//
// Varre os GPIOs seguros um por vez, alternando o nível algumas vezes em cada
// um. Você observa o relé: quando ele clicar e o LED mudar, o pino anunciado no
// serial é onde o fio está.
//
// Serve também para descobrir se o módulo é active low ou active high: o texto
// diz qual nível está sendo aplicado a cada instante.
//
// Gravar com:  ./scripts/gravar.sh diagnostico
// Acompanhar:  python3 scripts/boot.py
// ---------------------------------------------------------------------------

// GPIOs que podem ser saída sem atrapalhar o boot nem a memória flash.
// Ficam de fora: 0, 2, 12 e 15 (strapping), 6 a 11 (flash), 34 a 39 (entrada).
const int PINOS[] = {26, 25, 27, 33, 32, 14, 13, 4, 16, 17, 18, 19, 21, 22, 23};
const int TOTAL = sizeof(PINOS) / sizeof(PINOS[0]);

// Quantas vezes alternar em cada pino, e quanto tempo em cada nível.
#define TROCAS 4
#define ESPERA_MS 700

void setup() {
  Serial.begin(115200);
  delay(400);

  Serial.println("\n\n=== Diagnostico do rele ===");
  Serial.println("Observe o modulo. Quando ouvir o clique, anote o pino anunciado.");
  Serial.println("O LED do modulo tambem muda junto com o clique.\n");

  // Deixa tudo em HIGH primeiro: em módulo active low, HIGH é o estado de
  // repouso. Assim a varredura começa com o relé solto.
  for (int i = 0; i < TOTAL; i++) {
    pinMode(PINOS[i], OUTPUT);
    digitalWrite(PINOS[i], HIGH);
  }
  delay(1500);
}

void loop() {
  for (int i = 0; i < TOTAL; i++) {
    int pino = PINOS[i];
    Serial.printf("\n--- GPIO%d ---\n", pino);

    for (int t = 0; t < TROCAS; t++) {
      digitalWrite(pino, LOW);
      Serial.printf("  GPIO%d = LOW   (active low liga aqui)\n", pino);
      delay(ESPERA_MS);

      digitalWrite(pino, HIGH);
      Serial.printf("  GPIO%d = HIGH  (active high liga aqui)\n", pino);
      delay(ESPERA_MS);
    }

    // Volta ao repouso antes de passar para o próximo, para não deixar dois
    // pinos acionados ao mesmo tempo.
    digitalWrite(pino, HIGH);
    delay(300);
  }

  Serial.println("\n=== fim da varredura, recomecando ===\n");
  delay(2000);
}
