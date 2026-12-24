/**
 * Descobrir o protocolo do seu ar-condicionado.
 *
 * Não controla nada e não usa rede: é um sketch de bancada, do mesmo espírito
 * do diagnostico-rele. Grave numa placa, aponte o controle original para o
 * receptor, aperte um botão e leia o monitor serial a 115200.
 *
 * O que sai na tela:
 *
 *   Protocol  : COOLIX
 *   Mode      : 1 (Cool)
 *   Temp      : 24C
 *
 * O nome em "Protocol" é o que entra em PROTOCOLO_DO_AR no sketch
 * ar-condicionado, com o prefixo decode_type_t. No exemplo acima:
 *
 *   #define PROTOCOLO_DO_AR decode_type_t::COOLIX
 *
 * Se aparecer UNKNOWN, tente outro ângulo, aproxime o controle e confira o
 * receptor. Se aparecer um protocolo que não é de ar (NEC, SONY), você apertou
 * o controle da TV.
 *
 * Ligação do receptor TSOP4838 / VS1838B, olhando a face arredondada de frente,
 * pernas para baixo:
 *
 *   perna 1 (esquerda) -> GPIO 15
 *   perna 2 (meio)     -> GND
 *   perna 3 (direita)  -> 3V3
 *
 * A pinagem varia entre fabricantes. Ligar 3V3 na perna errada queima o
 * receptor em silêncio: confira no datasheet do que você comprou.
 *
 * Bibliotecas: IRremoteESP8266.
 */

#include <IRremoteESP8266.h>
#include <IRrecv.h>
#include <IRutils.h>
#include <IRac.h>

#define PINO_RECEPTOR 15

// Pacote de ar-condicionado é longo — leva o estado inteiro, não uma tecla. O
// buffer padrão da biblioteca corta no meio e o resultado sai como UNKNOWN.
const uint16_t TAMANHO_BUFFER = 1024;
const uint8_t  SILENCIO_MS = 50;
const uint8_t  TOLERANCIA = 25;

IRrecv receptor(PINO_RECEPTOR, TAMANHO_BUFFER, SILENCIO_MS, true);
decode_results leitura;

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n\n=== descobrir o protocolo do ar-condicionado ===");
  Serial.println("Aponte o controle para o receptor e aperte um botao.\n");

  receptor.setTolerance(TOLERANCIA);
  receptor.enableIRIn();
}

void loop() {
  if (!receptor.decode(&leitura)) {
    delay(50);
    return;
  }

  Serial.println("------------------------------------------------");
  Serial.printf("Protocolo : %s\n", typeToString(leitura.decode_type, leitura.repeat).c_str());
  Serial.printf("Bits      : %d\n", leitura.bits);

  if (leitura.overflow) {
    Serial.println("AVISO: o buffer encheu. Aumente TAMANHO_BUFFER.");
  }

  // Para protocolos de ar, a biblioteca traduz o pacote em modo, temperatura e
  // ventilação — que é o que interessa conferir antes de confiar no envio.
  String legivel = IRAcUtils::resultAcToString(&leitura);
  if (legivel.length() > 0) {
    Serial.println(legivel);
    Serial.printf("\nUse:  #define PROTOCOLO_DO_AR decode_type_t::%s\n",
                  typeToString(leitura.decode_type).c_str());
  } else {
    Serial.println("Nao parece um controle de ar-condicionado.");
  }

  Serial.println();
  receptor.resume();
}
