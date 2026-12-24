/**
 * Fechadura elétrica — solenoide 12V por relé, com registro de quem abriu.
 *
 * Placas: ESP32 e ESP8266.
 *
 * ATENÇÃO, e isto não é formalidade. Uma luz que fica acesa sem motivo é
 * chateação; uma porta que abre sem motivo é outro problema. Antes de ligar
 * qualquer fio:
 *
 *   - Trava elétrica NÃO é substituta da chave. Deixe a fechadura mecânica
 *     funcionando; esta placa é uma segunda forma de abrir, nunca a única.
 *   - Fonte 12V dedicada, separada da fonte do ESP. Um solenoide puxa 1 a 2 A no
 *     instante em que arma, e essa queda derruba a placa se dividirem a mesma.
 *   - Diodo de roda livre (1N4007) em paralelo com a bobina, catodo no +12V. Sem
 *     ele o pico de desligamento queima o relé e reinicia o ESP.
 *   - Escolha o tipo certo: fail-secure (NC) trava sem energia, fail-safe (NO)
 *     destrava sem energia. Em porta de saída, a norma de incêndio pode exigir
 *     fail-safe. Confira antes de comprar.
 *   - Falta de luz é o caso normal, não a exceção. Se a porta é a única entrada,
 *     tenha nobreak ou a chave no bolso.
 *
 * Ligação (ESP32):
 *
 *   ESP32 GPIO 26 -> IN do módulo relé
 *   ESP32 5V/VIN  -> VCC do relé      (módulo de 1 canal com optoacoplador)
 *   ESP32 GND     -> GND do relé e GND da fonte 12V, juntos
 *   fonte 12V +   -> COM do relé
 *   relé NO       -> + do solenoide   (fail-secure: energizar destrava)
 *   solenoide -   -> fonte 12V -
 *
 * Na Alexa: device do tipo "Lock" no Sinric Pro. Vale configurar confirmação por
 * voz na rotina — a Alexa entende "destrancar a porta" de um vizinho falando
 * alto na varanda tão bem quanto de você.
 *
 * Bibliotecas: SinricPro.
 */

#define APARELHO "fechadura"

#include "secrets.h"
#include <AlexaIotBase.h>

#include <SinricPro.h>
#include <SinricProLock.h>

// ----------------------------------------------------------------- ajustes

#define PINO_RELE   26
#define PINO_SENSOR 25   // reed switch na porta; -1 desliga a verificação

// A maioria dos módulos relé de 1 e 2 canais é acionada em nível baixo. Se o seu
// arma ao contrário (relé clica ao ligar a placa), troque para HIGH.
#define RELE_ATIVO LOW

// Por quanto tempo o solenoide fica energizado. Solenoide não foi feito para
// ficar ligado: passa de uns segundos e ele esquenta a ponto de queimar. Este
// tempo limite é o que impede que um comando perdido derreta a bobina.
#define TEMPO_ABERTO_MS 5000UL

// -------------------------------------------------------------------- estado

bool destrancada = false;
uint32_t destrancouEm = 0;
uint32_t totalDeAberturas = 0;
String ultimaOrigem = "nenhuma";

// ------------------------------------------------------------------- ações

/** Verdadeiro se a porta está fisicamente fechada (reed switch fechado). */
bool portaFechada() {
  if (PINO_SENSOR < 0) return true;  // sem sensor, assume fechada
  return digitalRead(PINO_SENSOR) == LOW;
}

void acionar(bool abrir, const char *origem) {
  destrancada = abrir;
  ultimaOrigem = origem;
  digitalWrite(PINO_RELE, abrir ? RELE_ATIVO : !RELE_ATIVO);

  if (abrir) {
    destrancouEm = millis();
    totalDeAberturas++;
  }

  Serial.printf("[fechadura] %s por %s\n", abrir ? "DESTRANCADA" : "trancada", origem);

  // Toda abertura vira registro. Numa fechadura, saber quem abriu e quando é
  // metade do valor do aparelho — o painel guarda isso no histórico.
  basePublicar("estado", String("{\"destrancada\":") + (abrir ? "true" : "false") +
                             ",\"origem\":\"" + origem + "\"" +
                             ",\"aberturas\":" + String(totalDeAberturas) +
                             ",\"porta_fechada\":" + (portaFechada() ? "true" : "false") + "}");

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProLock &trava = SinricPro[SINRIC_DEVICE_ID];
    // O evento fala em "trancada": true é trancada, o contrário de `abrir`.
    trava.sendLockStateEvent(!abrir);
  }
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_destrancada\":") + (destrancada ? "true" : "false") +
         ",\"p_aberturas\":" + String(totalDeAberturas) +
         ",\"p_porta_fechada\":" + (portaFechada() ? "true" : "false");
}

void aoReceberComando(const String &topico, const String &carga) {
  if (carga.indexOf("destrancar") >= 0 || carga.indexOf("abrir") >= 0) acionar(true, "painel");
  else if (carga.indexOf("trancar") >= 0 || carga.indexOf("fechar") >= 0) acionar(false, "painel");
}

bool aoComandoDaAlexa(const String &id, bool &travar) {
  acionar(!travar, "alexa");
  return true;
}

// -------------------------------------------------------------------- ciclo

void setup() {
  // A ordem importa: define o nível antes de virar saída, senão o relé dá um
  // clique na energização e a porta abre sozinha toda vez que falta luz.
  digitalWrite(PINO_RELE, !RELE_ATIVO);
  pinMode(PINO_RELE, OUTPUT);
  digitalWrite(PINO_RELE, !RELE_ATIVO);

  if (PINO_SENSOR >= 0) pinMode(PINO_SENSOR, INPUT_PULLUP);

  baseIniciar();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProLock &trava = SinricPro[SINRIC_DEVICE_ID];
    trava.onLockState(aoComandoDaAlexa);
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();

  // Rede de segurança do solenoide: se por qualquer motivo o comando de trancar
  // não chegar, o tempo limite tranca sozinho.
  if (destrancada && millis() - destrancouEm >= TEMPO_ABERTO_MS) {
    acionar(false, "tempo limite");
  }
}
