/**
 * Aquecedor com termostato.
 *
 * Placas: ESP32 e ESP8266.
 *
 * Um relé liga o aquecedor e um sensor mede a sala. O firmware é que decide
 * quando cortar: você pede 22 graus e ele mantém, em vez de ligar e desligar
 * na unha. É a diferença entre uma tomada inteligente e um termostato.
 *
 * Por que existe histerese. Um termostato que liga abaixo de 22 e desliga
 * acima de 22 vai chavear o relé dezenas de vezes por hora quando a
 * temperatura ficar rondando o alvo. Relé mecânico tem vida contada em
 * ciclos, e aquecedor não gosta de partida seguida. Com a banda de 0,5 grau
 * daqui, ele liga em 21,5 e só desliga em 22,5.
 *
 * Ligação (ESP32):
 *
 *   relé IN   -> GPIO 26     relé VCC -> VIN (5V)
 *   DS18B20   -> GPIO 4, com resistor de 4,7k entre o dado e o 3V3
 *   GND comum entre tudo
 *
 * O DS18B20 é preferível ao DHT22 aqui porque ele aceita cabo longo: o sensor
 * precisa ficar longe do aquecedor, senão mede o próprio aparelho e desliga
 * com a sala ainda fria.
 *
 * ⚠️ Aquecedor é carga alta. Um modelo de 1500 W em 127 V puxa 11,8 A, acima
 * do que o relé comum de 10 A aguenta com folga. Acima de 1000 W use um
 * contator, e nunca um módulo de quatro canais — ver o sketch da régua.
 *
 * ⚠️ Corte por segurança: se o sensor parar de responder, o firmware desliga o
 * aquecedor e não liga de novo. Um termostato cego que deixa o relé fechado é
 * um aquecedor ligado a noite inteira.
 *
 * Na Alexa: device do tipo "Thermostat" no Sinric Pro. Aceita ligar, desligar
 * e "colocar em 22 graus".
 *
 * Bibliotecas: SinricPro, OneWire, DallasTemperature.
 */

#define APARELHO "aquecedor-termostato"

#include "secrets.h"
#include <AlexaIotBase.h>

#include <OneWire.h>
#include <DallasTemperature.h>
#include <SinricPro.h>
#include <SinricProThermostat.h>

// ----------------------------------------------------------------- ajustes

#define PINO_RELE   26
#define PINO_SENSOR 4

#define NIVEL_LIGADO LOW

#define ALVO_MINIMO 10.0f
#define ALVO_MAXIMO 30.0f

// Metade para cada lado do alvo. Menos que isso e o relé chaveia demais; mais
// e a sala oscila de forma perceptível.
#define HISTERESE 0.5f

// Sem leitura válida por este tempo, desliga e trava. Três minutos cobrem
// qualquer soluço do barramento sem deixar o aquecedor solto.
#define LIMITE_SEM_LEITURA_MS 180000UL

#define INTERVALO_LEITURA_MS 5000UL

// ------------------------------------------------------------------ estado

OneWire barramento(PINO_SENSOR);
DallasTemperature sensores(&barramento);

bool  habilitado = false;      // o termostato está no ar?
bool  aquecendo = false;       // o relé está fechado agora?
float alvo = 21.0f;
float temperatura = NAN;
uint32_t ultimaLeituraBoa = 0;
uint32_t ultimaLeitura = 0;
bool  travadoPorFalha = false;

// -------------------------------------------------------------------- ações

void acionar(bool novo, const char *motivo) {
  if (novo == aquecendo) return;
  aquecendo = novo;
  digitalWrite(PINO_RELE, aquecendo ? NIVEL_LIGADO : !NIVEL_LIGADO);
  Serial.printf("[termostato] aquecedor %s (%s)\n", aquecendo ? "ligado" : "desligado", motivo);

  basePublicar("estado", String("{\"habilitado\":") + (habilitado ? "true" : "false") +
                             ",\"aquecendo\":" + (aquecendo ? "true" : "false") +
                             ",\"alvo\":" + String(alvo, 1) +
                             ",\"temperatura\":" + (isnan(temperatura) ? "null" : String(temperatura, 1)) +
                             ",\"motivo\":\"" + motivo + "\"}");
}

/** A regra do termostato, com a banda que evita o chaveamento nervoso. */
void decidir() {
  if (travadoPorFalha || !habilitado || isnan(temperatura)) {
    acionar(false, travadoPorFalha ? "sensor sem resposta" : "desabilitado");
    return;
  }
  if (temperatura < alvo - HISTERESE) acionar(true, "abaixo do alvo");
  else if (temperatura > alvo + HISTERESE) acionar(false, "acima do alvo");
}

void lerSensor() {
  sensores.requestTemperatures();
  float t = sensores.getTempCByIndex(0);

  // -127 é o que a DallasTemperature devolve quando ninguém respondeu no
  // barramento. Tratar isso como temperatura ligaria o aquecedor para sempre.
  if (t <= -100.0f || t >= 85.0f) {
    if (millis() - ultimaLeituraBoa > LIMITE_SEM_LEITURA_MS && !travadoPorFalha) {
      travadoPorFalha = true;
      Serial.println("[termostato] sensor mudo: desligando por segurança");
      basePublicar("alerta", "{\"tipo\":\"sensor-sem-resposta\"}");
    }
    return;
  }

  temperatura = t;
  ultimaLeituraBoa = millis();
  if (travadoPorFalha) {
    travadoPorFalha = false;
    Serial.println("[termostato] sensor voltou");
  }
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_temperatura\":") + (isnan(temperatura) ? "null" : String(temperatura, 1)) +
         ",\"p_alvo\":" + String(alvo, 1) +
         ",\"p_aquecendo\":" + (aquecendo ? "true" : "false") +
         ",\"p_habilitado\":" + (habilitado ? "true" : "false") +
         ",\"p_travado\":" + (travadoPorFalha ? "true" : "false");
}

void aoReceberComando(const String &topico, const String &carga) {
  if (carga.indexOf("desligar") >= 0) habilitado = false;
  else if (carga.indexOf("ligar") >= 0) habilitado = true;

  int pos = carga.indexOf("\"alvo\":");
  if (pos >= 0) {
    float v = carga.substring(pos + 7).toFloat();
    if (v >= ALVO_MINIMO && v <= ALVO_MAXIMO) alvo = v;
  }

  decidir();
}

// ------------------------------------------------------------- pela Alexa

bool aoLigarDesligar(const String &id, bool &estado) {
  habilitado = estado;
  decidir();
  return true;
}

bool aoDefinirAlvo(const String &id, float &novo) {
  if (novo < ALVO_MINIMO) novo = ALVO_MINIMO;
  if (novo > ALVO_MAXIMO) novo = ALVO_MAXIMO;
  alvo = novo;
  // Pedir uma temperatura com o termostato desligado só faz sentido se ele
  // ligar junto: é o que qualquer pessoa espera ao dizer a frase.
  habilitado = true;
  decidir();
  return true;
}

bool aoAjustarAlvo(const String &id, float &delta) {
  alvo += delta;
  if (alvo < ALVO_MINIMO) alvo = ALVO_MINIMO;
  if (alvo > ALVO_MAXIMO) alvo = ALVO_MAXIMO;
  delta = alvo;
  decidir();
  return true;
}

bool aoDefinirModo(const String &id, String &modo) {
  habilitado = (modo != "OFF");
  decidir();
  return true;
}

// -------------------------------------------------------------------- ciclo

void setup() {
  digitalWrite(PINO_RELE, !NIVEL_LIGADO);
  pinMode(PINO_RELE, OUTPUT);
  digitalWrite(PINO_RELE, !NIVEL_LIGADO);

  sensores.begin();
  ultimaLeituraBoa = millis();

  baseIniciar();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProThermostat &aparelho = SinricPro[SINRIC_DEVICE_ID];
    aparelho.onPowerState(aoLigarDesligar);
    aparelho.onTargetTemperature(aoDefinirAlvo);
    aparelho.onAdjustTargetTemperature(aoAjustarAlvo);
    aparelho.onThermostatMode(aoDefinirModo);
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();

  if (millis() - ultimaLeitura >= INTERVALO_LEITURA_MS) {
    ultimaLeitura = millis();
    lerSensor();
    decidir();
  }
}
