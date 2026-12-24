/**
 * Sensor de porta e janela — reed switch.
 *
 * Placas: ESP32 e ESP8266.
 *
 * Duas peças: um ímã que fica na folha da porta e uma ampola de vidro com um
 * contato que fecha quando o ímã chega perto. Fechou, a porta está fechada.
 * Não tem eletrônica dentro, não gasta energia e não quebra.
 *
 * Por que não precisa de resistor externo: o GPIO usa o pull-up interno, e a
 * ampola liga o pino ao GND quando a porta está fechada. Aberta = pino alto.
 * Essa polaridade é de propósito — um fio partido no meio do caminho lê como
 * "aberta", que é o alarme, e não como "fechada", que seria o silêncio.
 *
 * Ligação (ESP32):
 *
 *   um fio da ampola -> GPIO 27
 *   outro fio        -> GND
 *
 * Não tem lado certo: reed switch não tem polaridade.
 *
 * O alerta de porta esquecida aberta é o motivo de este sketch existir em vez
 * de uma tomada inteligente qualquer: saber que a porta abriu é pouco, saber
 * que ela está aberta há dez minutos é o que evita geladeira aberta e portão
 * encostado a noite toda.
 *
 * Na Alexa: device do tipo "Contact Sensor" no Sinric Pro. Não é comandável;
 * serve para disparar rotina ("quando a porta abrir, acender a luz").
 *
 * Bibliotecas: SinricPro.
 */

#define APARELHO "sensor-porta"

// Porta é evento, não medição: a borda sobe na hora e a telemetria periódica é
// só sinal de vida.
#define INTERVALO_TELEMETRIA_MS 60000UL

#include "secrets.h"
#include <AlexaIotBase.h>

#include <SinricPro.h>
#include <SinricProContactsensor.h>

// ----------------------------------------------------------------- ajustes

#define PINO_REED 27

// Ampola mecânica treme ao encostar. Sem este intervalo, uma porta batendo
// gera meia dúzia de eventos e a rotina da Alexa dispara várias vezes.
#define ANTIRRUIDO_MS 120UL

// Quanto tempo aberta até avisar. Cinco minutos pega porta esquecida sem
// reclamar de quem só entrou e saiu.
#define AVISO_ABERTA_MS 300000UL

// Repete o aviso de tanto em tanto tempo enquanto continuar aberta.
#define REPETIR_AVISO_MS 600000UL

// ------------------------------------------------------------------ estado

bool aberta = false;
bool leituraAnterior = false;
uint32_t mudouEm = 0;
uint32_t abertaDesde = 0;
uint32_t ultimoAviso = 0;
uint32_t totalDeAberturas = 0;

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  uint32_t segundosAberta = aberta ? (millis() - abertaDesde) / 1000 : 0;
  return String(",\"p_aberta\":") + (aberta ? "true" : "false") +
         ",\"p_aberturas\":" + String(totalDeAberturas) +
         ",\"p_segundos_aberta\":" + String(segundosAberta);
}

void aoReceberComando(const String &topico, const String &carga) {
  // Sensor não obedece: ele conta. O único comando que faz sentido é pedir o
  // estado agora, para o painel não esperar o próximo ciclo de telemetria.
  if (carga.indexOf("estado") >= 0) {
    basePublicar("estado", String("{\"aberta\":") + (aberta ? "true" : "false") + "}");
  }
}

// -------------------------------------------------------------------- ações

void anunciar() {
  basePublicar("estado", String("{\"aberta\":") + (aberta ? "true" : "false") +
                             ",\"aberturas\":" + String(totalDeAberturas) + "}");

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProContactsensor &aparelho = SinricPro[SINRIC_DEVICE_ID];
    // A biblioteca fala em "closed": true quando fechado.
    aparelho.sendContactEvent(!aberta);
  }
}

// -------------------------------------------------------------------- ciclo

void setup() {
  pinMode(PINO_REED, INPUT_PULLUP);
  leituraAnterior = digitalRead(PINO_REED) == HIGH;
  aberta = leituraAnterior;
  abertaDesde = millis();

  baseIniciar();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    // Basta pegar a referência com o tipo certo: é isso que registra o
    // aparelho na biblioteca. Ela não tem um `as<T>()`.
    SinricProContactsensor &porta = SinricPro[SINRIC_DEVICE_ID];
    (void)porta;
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();

  bool agora = digitalRead(PINO_REED) == HIGH;

  if (agora != leituraAnterior) {
    leituraAnterior = agora;
    mudouEm = millis();
  }

  // Só aceita a leitura depois que ela ficou parada pelo tempo do antirruído.
  if (agora != aberta && millis() - mudouEm >= ANTIRRUIDO_MS) {
    aberta = agora;
    Serial.printf("[porta] %s\n", aberta ? "aberta" : "fechada");

    if (aberta) {
      totalDeAberturas++;
      abertaDesde = millis();
      ultimoAviso = 0;
    }
    anunciar();
  }

  if (!aberta) return;

  uint32_t tempoAberta = millis() - abertaDesde;
  bool primeiraVez = ultimoAviso == 0 && tempoAberta >= AVISO_ABERTA_MS;
  bool deNovo = ultimoAviso > 0 && millis() - ultimoAviso >= REPETIR_AVISO_MS;

  if (primeiraVez || deNovo) {
    ultimoAviso = millis();
    Serial.printf("[porta] aberta há %lu s\n", (unsigned long)(tempoAberta / 1000));
    basePublicar("alerta", String("{\"tipo\":\"porta-aberta\",\"segundos\":") +
                               String(tempoAberta / 1000) + "}", false);
  }
}
