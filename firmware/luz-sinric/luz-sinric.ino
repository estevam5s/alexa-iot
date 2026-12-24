// ---------------------------------------------------------------------------
// Fase 2: controle remoto de verdade, funcionando fora de casa.
//
// O ESP32 abre uma conexão WebSocket com a nuvem do Sinric Pro e fica
// escutando. Como quem inicia a conexão é a placa, o roteador continua sem
// nenhuma porta aberta para a internet.
//
//   Voz  ->  Echo  ->  nuvem Alexa  ->  nuvem Sinric  ->  ESP32
//   App  ->  nuvem Sinric  ->  ESP32
//
// Antes de gravar:
//   1. crie a conta em https://sinric.pro e um device do tipo Switch
//   2. cp secrets-sinric.h.example secrets-sinric.h  e preencha
//   3. arduino-cli lib install "SinricPro"
//   4. ative a skill "Sinric Pro" no app Alexa e mande procurar dispositivos
//
// Este sketch não substitui o firmware local: escolha um dos dois para gravar.
// Detalhes em docs/alexa.md.
// ---------------------------------------------------------------------------

#include <WiFi.h>
#include <ArduinoOTA.h>
#include <Preferences.h>
#include <SinricPro.h>
#include <SinricProSwitch.h>

#include "secrets-sinric.h"

#define PINO_RELE 26
#define RELE_ATIVO_EM_LOW true
#define PINO_LED_STATUS 2
#define HOSTNAME "luz-esp32"
#define SENHA_OTA "otaLuz2026"

Preferences memoria;
bool ligada = false;

void aplicarNoRele() {
  digitalWrite(PINO_RELE, RELE_ATIVO_EM_LOW ? !ligada : ligada);
}

void definirEstado(bool novo, const char* origem) {
  ligada = novo;
  aplicarNoRele();
  memoria.putBool("ligada", ligada);
  Serial.printf("[%s] fita %s\n", origem, ligada ? "LIGADA" : "DESLIGADA");
}

// Chamado quando o comando vem da Alexa ou do app Sinric.
bool aoReceberComando(const String& idDispositivo, bool& estado) {
  definirEstado(estado, "sinric");
  return true;  // confirma para a nuvem que o comando foi aplicado
}

void conectarWiFi() {
  Serial.printf("Conectando em \"%s\"", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.setHostname(HOSTNAME);
  WiFi.setSleep(false);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  while (WiFi.status() != WL_CONNECTED) {
    digitalWrite(PINO_LED_STATUS, !digitalRead(PINO_LED_STATUS));
    delay(250);
    Serial.print(".");
  }

  digitalWrite(PINO_LED_STATUS, HIGH);
  Serial.print("\nIP: ");
  Serial.println(WiFi.localIP());
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n\n=== Fita de LED via Sinric Pro ===");

  pinMode(PINO_LED_STATUS, OUTPUT);
  digitalWrite(PINO_LED_STATUS, LOW);

  digitalWrite(PINO_RELE, RELE_ATIVO_EM_LOW ? HIGH : LOW);
  pinMode(PINO_RELE, OUTPUT);

  memoria.begin("luz", false);
  ligada = memoria.getBool("ligada", false);
  aplicarNoRele();

  conectarWiFi();

  ArduinoOTA.setHostname(HOSTNAME);
  ArduinoOTA.setPassword(SENHA_OTA);
  ArduinoOTA.begin();

  SinricProSwitch& interruptor = SinricPro[SINRIC_DEVICE_ID];
  interruptor.onPowerState(aoReceberComando);

  SinricPro.onConnected([]() {
    Serial.println("Conectado a nuvem Sinric Pro.");
    // Informa o estado atual assim que a conexão sobe, para o app não ficar
    // mostrando o contrário do que a fita está fazendo.
    SinricProSwitch& s = SinricPro[SINRIC_DEVICE_ID];
    s.sendPowerStateEvent(ligada);
  });
  SinricPro.onDisconnected([]() {
    Serial.println("Desconectado da nuvem. A fita mantem o estado atual.");
  });

  SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  Serial.println("Pronto.\n");
}

void loop() {
  SinricPro.handle();
  ArduinoOTA.handle();

  static uint32_t ultimaChecagem = 0;
  if (millis() - ultimaChecagem > 15000) {
    ultimaChecagem = millis();
    if (WiFi.status() != WL_CONNECTED) {
      Serial.println("Wi-Fi caiu. Reconectando...");
      digitalWrite(PINO_LED_STATUS, LOW);
      WiFi.disconnect();
      conectarWiFi();
    }
  }
}
