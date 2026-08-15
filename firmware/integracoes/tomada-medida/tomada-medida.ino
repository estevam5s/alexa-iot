/**
 * Tomada inteligente com medição de consumo — relé + PZEM-004T v3.
 *
 * Placas: ESP32 (recomendado, tem duas seriais de hardware sobrando) e ESP8266
 * (aí o PZEM vai em SoftwareSerial, funciona mas é mais sensível a ruído).
 *
 * ATENÇÃO: aqui passa 127 ou 220 V. Diferente dos outros sketches, um erro de
 * ligação não queima uma placa de trinta reais, machuca alguém.
 *
 *   - Desligue o disjuntor antes de encostar em qualquer fio.
 *   - O PZEM tem duas partes: os terminais de tensão (fio fino, ligam em
 *     paralelo com a rede) e o transformador de corrente (o anel, que ABRAÇA o
 *     fio de fase — não corte o fio para passar dentro do bloco).
 *   - O lado de baixa (TX/RX/5V/GND) é isolado do lado de alta por opto. Não
 *     ligue nada seu no lado de alta.
 *   - Relé de 10 A é para carga de até uns 1000 W em 127 V. Chuveiro, forno e
 *     ar-condicionado passam disso: aí é contator, não relé.
 *   - Caixa fechada. Nada de rede elétrica em protoboard.
 *
 * Ligação (ESP32):
 *
 *   PZEM TX  -> GPIO 16 (RX2 do ESP32)
 *   PZEM RX  -> GPIO 17 (TX2 do ESP32)
 *   PZEM 5V  -> VIN     |  PZEM GND -> GND
 *   relé IN  -> GPIO 26 |  relé VCC -> VIN | relé GND -> GND
 *
 * O cruzamento TX/RX é o erro mais comum: a saída de um vai na entrada do outro.
 * Se as leituras vierem todas NaN, é quase sempre isso.
 *
 * Na Alexa: dois devices no Sinric Pro — um "Switch" para ligar e desligar e um
 * "Power Sensor" para o consumo. Dá para perguntar quanto está gastando.
 *
 * Bibliotecas: PZEM004Tv30, SinricPro.
 */

#define APARELHO "tomada-medida"

// Medição de consumo é gráfico: 30 segundos dá uma curva legível sem inflar a
// tabela de telemetria.
#define INTERVALO_TELEMETRIA_MS 30000UL

#include "secrets.h"
#include <AlexaIotBase.h>

#include <PZEM004Tv30.h>
#include <SinricPro.h>
#include <SinricProSwitch.h>
#include <SinricProPowerSensor.h>

// ----------------------------------------------------------------- ajustes

#define PINO_RELE  26
#define RELE_ATIVO LOW

#if defined(ESP32)
  #define PZEM_RX 16
  #define PZEM_TX 17
  PZEM004Tv30 pzem(Serial2, PZEM_RX, PZEM_TX);
#else
  #include <SoftwareSerial.h>
  SoftwareSerial serialPzem(D5, D6);   // RX, TX
  PZEM004Tv30 pzem(serialPzem);
#endif

// Segundo device no Sinric, só para o consumo. Deixe vazio para não usar.
#ifndef SINRIC_DEVICE_ID_MEDIDOR
  #define SINRIC_DEVICE_ID_MEDIDOR ""
#endif

// ------------------------------------------------------------------ estado

bool ligada = false;
float tensao = NAN, corrente = NAN, potencia = NAN;
float energiaKwh = NAN, frequencia = NAN, fatorPotencia = NAN;
uint32_t ultimaMedicao = 0;

// ------------------------------------------------------------------- ações

void acionar(bool novo, const char *origem) {
  ligada = novo;
  digitalWrite(PINO_RELE, novo ? RELE_ATIVO : !RELE_ATIVO);
  Serial.printf("[tomada] %s por %s\n", novo ? "ligada" : "desligada", origem);

  basePublicar("estado", String("{\"ligada\":") + (novo ? "true" : "false") +
                             ",\"origem\":\"" + origem + "\"}");

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProSwitch &interruptor = SinricPro[SINRIC_DEVICE_ID];
    interruptor.sendPowerStateEvent(novo);
  }
}

void medir() {
  float v = pzem.voltage();
  if (isnan(v)) {
    Serial.println("[pzem] sem resposta — confira TX/RX cruzados e o 5V");
    return;
  }

  tensao = v;
  corrente = pzem.current();
  potencia = pzem.power();
  energiaKwh = pzem.energy();
  frequencia = pzem.frequency();
  fatorPotencia = pzem.pf();

  Serial.printf("[pzem] %.1f V  %.3f A  %.1f W  %.3f kWh  fp %.2f\n",
                tensao, corrente, potencia, energiaKwh, fatorPotencia);

  basePublicar("consumo", String("{\"tensao\":") + String(tensao, 1) +
                              ",\"corrente\":" + String(corrente, 3) +
                              ",\"potencia\":" + String(potencia, 1) +
                              ",\"energia_kwh\":" + String(energiaKwh, 3) +
                              ",\"fator_potencia\":" + String(fatorPotencia, 2) + "}");

  if (strlen(SINRIC_DEVICE_ID_MEDIDOR) > 0) {
    SinricProPowerSensor &medidor = SinricPro[SINRIC_DEVICE_ID_MEDIDOR];
    // A potência aparente sai de V×I; a reativa o Sinric calcula sozinho quando
    // recebe as duas e o fator.
    medidor.sendPowerSensorEvent(tensao, corrente, potencia, tensao * corrente,
                                 -1.0f, fatorPotencia);
  }
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  String campos = String(",\"p_ligada\":") + (ligada ? "true" : "false");
  if (!isnan(tensao)) {
    campos += ",\"p_tensao\":" + String(tensao, 1);
    campos += ",\"p_corrente\":" + String(corrente, 3);
    campos += ",\"p_potencia\":" + String(potencia, 1);
    campos += ",\"p_energia_kwh\":" + String(energiaKwh, 3);
  }
  return campos;
}

void aoReceberComando(const String &topico, const String &carga) {
  if (carga.indexOf("ligar") >= 0 || carga.indexOf("\"on\"") >= 0) acionar(true, "painel");
  else if (carga.indexOf("desligar") >= 0 || carga.indexOf("\"off\"") >= 0) acionar(false, "painel");
  else if (carga.indexOf("zerar") >= 0) {
    // Zera o acumulado de kWh do próprio PZEM. Útil no começo do mês.
    pzem.resetEnergy();
    Serial.println("[pzem] acumulado zerado");
  }
}

bool aoComandoDaAlexa(const String &id, bool &estado) {
  acionar(estado, "alexa");
  return true;
}

// -------------------------------------------------------------------- ciclo

void setup() {
  // Define o nível antes de virar saída: senão o relé clica na energização e a
  // carga liga sozinha toda vez que falta luz.
  digitalWrite(PINO_RELE, !RELE_ATIVO);
  pinMode(PINO_RELE, OUTPUT);
  digitalWrite(PINO_RELE, !RELE_ATIVO);

  baseIniciar();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProSwitch &interruptor = SinricPro[SINRIC_DEVICE_ID];
    interruptor.onPowerState(aoComandoDaAlexa);
  }
  if (strlen(SINRIC_DEVICE_ID_MEDIDOR) > 0) {
    SinricProPowerSensor &medidor = SinricPro[SINRIC_DEVICE_ID_MEDIDOR];
    (void)medidor;  // só reporta: não tem comando de entrada
  }
  if (strlen(SINRIC_DEVICE_ID) > 0 || strlen(SINRIC_DEVICE_ID_MEDIDOR) > 0) {
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  }
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0 || strlen(SINRIC_DEVICE_ID_MEDIDOR) > 0) SinricPro.handle();

  // O PZEM atualiza os registradores a cada segundo; pedir mais rápido só
  // devolve o mesmo valor e ocupa a serial.
  if (millis() - ultimaMedicao >= 2000) {
    ultimaMedicao = millis();
    medir();
  }
}
