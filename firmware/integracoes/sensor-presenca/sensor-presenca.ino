/**
 * Sensor de presença — PIR (HC-SR501) ou micro-ondas (RCWL-0516).
 *
 * Placas: ESP32 e ESP8266.
 *
 * Ligação (ESP32):
 *
 *   sensor VCC  -> VIN (5V)   — o HC-SR501 quer 5V; o RCWL-0516 aceita 4 a 28V
 *   sensor OUT  -> GPIO 27    — a saída é 3,3V nos dois, pode ir direto
 *   sensor GND  -> GND
 *
 * O HC-SR501 tem dois potenciômetros e um jumper. Deixe o jumper em H
 * (retrigger), sensibilidade no meio e o tempo no mínimo: quem decide quanto
 * tempo esperar para apagar a luz é este firmware, não o parafuso do sensor.
 * Se o tempo ficar no máximo, o sensor segura o sinal alto por 5 minutos e a
 * regra de "apagar depois de X" nunca chega a rodar.
 *
 * PIR lê calor e não atravessa parede; RCWL lê movimento por micro-ondas e
 * atravessa. Um dispara com gente parada, o outro dispara com gente do lado de
 * fora. Para acender luz de corredor, PIR. Para saber se tem alguém na sala,
 * RCWL ou um mmWave LD2410.
 *
 * Na Alexa: device do tipo "Motion Sensor" no Sinric Pro. Ele não é comandável;
 * serve para disparar rotina ("quando detectar movimento, acender a luz").
 *
 * Bibliotecas: SinricPro.
 */

#define APARELHO "sensor-presenca"

// Presença é o caso em que a telemetria periódica pouco importa: o que interessa
// é a borda, e ela é publicada na hora. Um minuto aqui é só sinal de vida.
#define INTERVALO_TELEMETRIA_MS 60000UL

#include "secrets.h"
#include <AlexaIotBase.h>

#include <SinricPro.h>
#include <SinricProMotionsensor.h>

// ----------------------------------------------------------------- ajustes

#define PINO_SENSOR 27

// Quanto tempo sem movimento até declarar a sala vazia. O sensor solta o sinal
// alguns segundos depois do último movimento; contar a partir daí evita que
// alguém sentado quieto por um instante apague a própria luz.
#define ESPERA_PARA_VAZIO_MS 90000UL

// Ignora troca de estado mais rápida que isso. Sensor perto de fonte de calor
// (ou de uma lâmpada que acabou de acender) oscila, e cada oscilação viraria um
// evento na Alexa.
#define ANTIRRUIDO_MS 1500UL

// ------------------------------------------------------------------ estado

bool temGente = false;
bool leituraAnterior = false;
uint32_t mudouEm = 0;
uint32_t ultimoMovimento = 0;
uint32_t totalDeDeteccoes = 0;

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_presenca\":") + (temGente ? "true" : "false") +
         ",\"p_deteccoes\":" + String(totalDeDeteccoes);
}

void aoReceberComando(const String &topico, const String &carga) {
  // Zerar o contador é o único comando que faz sentido: serve para medir
  // quantas vezes o cômodo foi usado a partir de agora.
  if (carga.indexOf("zerar") >= 0) {
    totalDeDeteccoes = 0;
    Serial.println("[presenca] contador zerado");
  }
}

// -------------------------------------------------------------------- ciclo

void anunciar(bool ocupado) {
  temGente = ocupado;
  Serial.printf("[presenca] %s\n", ocupado ? "alguém entrou" : "sala vazia");

  basePublicar("estado", String("{\"presenca\":") + (ocupado ? "true" : "false") +
                             ",\"deteccoes\":" + String(totalDeDeteccoes) + "}");

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProMotionsensor &sensor = SinricPro[SINRIC_DEVICE_ID];
    sensor.sendMotionEvent(ocupado);
  }
}

void setup() {
  baseIniciar();

  // O HC-SR501 já tem a saída definida; INPUT puro evita brigar com o
  // pull-down interno em placas onde ele existe.
  pinMode(PINO_SENSOR, INPUT);

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProMotionsensor &sensor = SinricPro[SINRIC_DEVICE_ID];
    (void)sensor;  // sensor não recebe comando: basta existir para o Sinric
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }

  // O HC-SR501 leva de 30 a 60 segundos calibrando ao ligar e dispara sozinho
  // nesse intervalo. Avisar no log evita a conclusão errada de que há fantasma.
  Serial.println("[presenca] o PIR calibra por até 1 minuto após ligar");
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();

  bool agora = digitalRead(PINO_SENSOR) == HIGH;

  if (agora != leituraAnterior) {
    leituraAnterior = agora;
    mudouEm = millis();
  }

  bool estavel = millis() - mudouEm >= ANTIRRUIDO_MS;

  if (agora && estavel) {
    ultimoMovimento = millis();
    if (!temGente) {
      totalDeDeteccoes++;
      anunciar(true);
    }
  }

  if (temGente && !agora && millis() - ultimoMovimento >= ESPERA_PARA_VAZIO_MS) {
    anunciar(false);
  }
}
