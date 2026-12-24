/**
 * Sensor de temperatura e umidade — DHT22 (ou DHT11).
 *
 * Placas: ESP32 e ESP8266. Um Arduino Uno também lê o DHT, mas não tem rede;
 * nesse caso ele vira só o sensor e manda a leitura por serial para um ESP.
 *
 * Ligação (ESP32):
 *
 *   DHT22 pino 1 (VCC)  -> 3V3
 *   DHT22 pino 2 (DATA) -> GPIO 4, com resistor de 10k entre DATA e 3V3
 *   DHT22 pino 3        -> não usa
 *   DHT22 pino 4 (GND)  -> GND
 *
 * No ESP8266 troque PINO_DHT por D2 (que é o GPIO 4 também).
 *
 * O resistor de pull-up não é opcional. Sem ele a leitura sai como NaN de vez
 * em quando e parece defeito do sensor. Muitos módulos de três pinos já trazem
 * o resistor na plaquinha: nesses, não coloque outro.
 *
 * Na Alexa: crie no Sinric Pro um device do tipo "Temperature Sensor". Aí dá
 * para perguntar "Alexa, qual a temperatura do quarto".
 *
 * Bibliotecas: DHT sensor library, Adafruit Unified Sensor, SinricPro.
 */

#define APARELHO "sensor-temperatura"

// O DHT22 só entrega leitura nova a cada dois segundos, e o histórico do painel
// não precisa de mais que isso. 30 segundos dá um gráfico bom sem encher tabela.
#define INTERVALO_TELEMETRIA_MS 30000UL

#include "secrets.h"
#include <AlexaIotBase.h>

#include <DHT.h>
#include <SinricPro.h>
#include <SinricProTemperaturesensor.h>

// ----------------------------------------------------------------- ajustes

#define PINO_DHT   4
#define TIPO_DHT   DHT22   // troque para DHT11 se for o sensor azul

// Quanto a temperatura precisa mudar para avisar a Alexa. Sem essa margem, o
// ruído de 0,1 grau geraria um evento a cada leitura e a conta bateria no
// limite de requisições do Sinric antes do fim do dia.
#define MUDANCA_MINIMA_C  0.3f
#define MUDANCA_MINIMA_UR 1.0f

// ------------------------------------------------------------------ estado

DHT dht(PINO_DHT, TIPO_DHT);

float temperatura = NAN;
float umidade = NAN;
float ultimaEnviadaC = NAN;
float ultimaEnviadaUr = NAN;
uint32_t ultimaLeitura = 0;
uint32_t leiturasRuins = 0;

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  if (isnan(temperatura)) return "";
  return String(",\"p_temperatura\":") + String(temperatura, 1) +
         ",\"p_umidade\":" + String(umidade, 1);
}

void aoReceberComando(const String &topico, const String &carga) {
  // Um sensor não recebe ordens. A única coisa útil é forçar uma leitura agora,
  // para quem estiver olhando o painel não esperar os 30 segundos.
  if (carga.indexOf("ler") >= 0) ultimaLeitura = 0;
}

// -------------------------------------------------------------------- ciclo

void publicarSeMudou() {
  if (isnan(temperatura)) return;

  bool mudouC = isnan(ultimaEnviadaC) || fabs(temperatura - ultimaEnviadaC) >= MUDANCA_MINIMA_C;
  bool mudouUr = isnan(ultimaEnviadaUr) || fabs(umidade - ultimaEnviadaUr) >= MUDANCA_MINIMA_UR;
  if (!mudouC && !mudouUr) return;

  ultimaEnviadaC = temperatura;
  ultimaEnviadaUr = umidade;

  basePublicar("estado", String("{\"temperatura\":") + String(temperatura, 1) +
                             ",\"umidade\":" + String(umidade, 1) + "}");

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProTemperaturesensor &sensor = SinricPro[SINRIC_DEVICE_ID];
    sensor.sendTemperatureEvent(temperatura, umidade);
  }
}

void lerSensor() {
  float t = dht.readTemperature();
  float u = dht.readHumidity();

  if (isnan(t) || isnan(u)) {
    leiturasRuins++;
    Serial.printf("[dht] leitura inválida (%u seguidas)\n", leiturasRuins);
    // Cinco falhas em sequência é fio solto ou pull-up faltando, não ruído.
    if (leiturasRuins >= 5) Serial.println("[dht] confira o resistor de 10k e o GND");
    return;
  }

  leiturasRuins = 0;
  temperatura = t;
  umidade = u;
  Serial.printf("[dht] %.1f C, %.0f%%\n", t, u);
  publicarSeMudou();
}

void setup() {
  baseIniciar();
  dht.begin();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProTemperaturesensor &sensor = SinricPro[SINRIC_DEVICE_ID];
    (void)sensor;  // sensor não recebe comando: basta existir para o Sinric
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }

  lerSensor();
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();

  if (millis() - ultimaLeitura >= 2500) {
    ultimaLeitura = millis();
    lerSensor();
  }
}
