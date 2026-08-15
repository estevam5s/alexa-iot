#pragma once
// ---------------------------------------------------------------------------
// Base comum dos aparelhos do AlexaIoT.
//
// Wi-Fi, MQTT, telemetria e gravação pela rede são iguais em todo aparelho do
// projeto. O que muda de um para o outro é o que se liga no GPIO e qual
// capacidade ele anuncia para a Alexa. Esta biblioteca carrega a parte
// repetida, e cada sketch fica só com a sua diferença — normalmente umas
// quarenta linhas.
//
// É header-only de propósito: assim ela enxerga o secrets.h do sketch, que é
// justamente o arquivo que não pode ser versionado.
//
// Serve para ESP32 e para ESP8266. Não serve para Arduino Uno, Nano ou Mega,
// que não têm rede; para esses o caminho é ligar no ESP por serial, e cada
// sketch que faz sentido nessa forma explica como no próprio cabeçalho.
//
// Uso:
//
//   #define APARELHO "sensor-temperatura"
//   #include "secrets.h"
//   #include <AlexaIotBase.h>
//
//   void aoReceberComando(const String &t, const String &c) { }
//   String camposDeTelemetria() { return ""; }
//
//   void setup() { baseIniciar(); }
//   void loop()  { baseAtualizar(); }
//
// Nada aqui altera o firmware das placas que já estão gravadas: a fita e a
// cafeteira continuam com o código delas, em outras pastas.
// ---------------------------------------------------------------------------

#if defined(ESP8266)
  #include <ESP8266WiFi.h>
  #include <ESP8266HTTPClient.h>
  #define PLACA_NOME "ESP8266"
#elif defined(ESP32)
  #include <WiFi.h>
  #include <HTTPClient.h>
  #define PLACA_NOME "ESP32"
#else
  #error "AlexaIotBase precisa de rede: use ESP32 ou ESP8266."
#endif

#include <ArduinoOTA.h>
#include <PubSubClient.h>
#include <WiFiClientSecure.h>

#ifndef APARELHO
  #error "Defina APARELHO antes de incluir a AlexaIotBase."
#endif

// De quanto em quanto tempo a leitura sobe para o banco. Um sketch pode
// diminuir isso antes do include — sensor de presença, por exemplo, não espera
// um minuto para contar que alguém entrou.
#ifndef INTERVALO_TELEMETRIA_MS
  #define INTERVALO_TELEMETRIA_MS 60000UL
#endif

// --------------------------------------------------------------- o contrato

/** O sketch decide o que fazer com o comando que chegou pelo MQTT. */
void aoReceberComando(const String &topico, const String &carga);

/**
 * O sketch acrescenta os campos dele à telemetria.
 * Devolva algo como `,"p_temperatura":23.4` — com a vírgula na frente, ou
 * string vazia se não houver nada a dizer.
 */
String camposDeTelemetria();

// ------------------------------------------------------------------- estado

static WiFiClient   baseRedeMqtt;
static PubSubClient baseMqtt(baseRedeMqtt);
static uint32_t     baseUltimaTelemetria = 0;
static uint32_t     baseUltimaTentativaMqtt = 0;
static uint32_t     baseQuedasDeWifi = 0;

// -------------------------------------------------------------------- Wi-Fi

inline void baseDefinirNome(const char *nome) {
#if defined(ESP8266)
  WiFi.hostname(nome);
#else
  WiFi.setHostname(nome);
#endif
}

inline bool baseConectarWifi() {
  WiFi.mode(WIFI_STA);
  baseDefinirNome(APARELHO);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  Serial.printf("[wifi] conectando em \"%s\"", WIFI_SSID);
  uint32_t inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < 30000) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("[wifi] IP %s, sinal %d dBm\n",
                  WiFi.localIP().toString().c_str(), WiFi.RSSI());
    return true;
  }

  // Reiniciar é melhor que ficar num laço mudo. O aparelho vai estar atrás de
  // um móvel, e quem reinicia lá é a tomada: uma placa que se reinicia sozinha
  // volta quando o roteador voltar, sem ninguém precisar levantar.
  Serial.println("[wifi] não conectou, reiniciando");
  delay(3000);
  ESP.restart();
  return false;
}

// ---------------------------------------------------------------------- MQTT

inline String baseTopico(const char *sufixo) {
  return String(MQTT_BASE) + "/" + sufixo;
}

inline void baseCallbackMqtt(char *topico, byte *dados, unsigned int tamanho) {
  String carga;
  carga.reserve(tamanho + 1);
  for (unsigned int i = 0; i < tamanho; i++) carga += (char)dados[i];
  Serial.printf("[mqtt] %s <- %s\n", topico, carga.c_str());
  aoReceberComando(String(topico), carga);
}

inline void baseConectarMqtt() {
  if (baseMqtt.connected()) return;
  if (baseUltimaTentativaMqtt && millis() - baseUltimaTentativaMqtt < 5000) return;
  baseUltimaTentativaMqtt = millis();

  String mac = WiFi.macAddress();
  mac.replace(":", "");
  String id = String(APARELHO) + "-" + mac;
  String presenca = baseTopico("online");

  // Last will retido: se a placa cair sem se despedir, quem publica "offline" é
  // o próprio broker. Sem isso o painel mostraria o aparelho ligado até alguém
  // reparar que a última telemetria é de meia hora atrás.
  if (baseMqtt.connect(id.c_str(), MQTT_USER, MQTT_PASS,
                       presenca.c_str(), 1, true, "offline")) {
    baseMqtt.publish(presenca.c_str(), "online", true);
    baseMqtt.subscribe(baseTopico("comando").c_str());
    Serial.printf("[mqtt] conectado como %s\n", id.c_str());
  } else {
    Serial.printf("[mqtt] falhou (estado %d)\n", baseMqtt.state());
  }
}

inline void basePublicar(const char *sufixo, const String &carga, bool reter = true) {
  if (baseMqtt.connected()) {
    baseMqtt.publish(baseTopico(sufixo).c_str(), carga.c_str(), reter);
  }
}

// ---------------------------------------------------------------- telemetria

/**
 * Manda a leitura para o Supabase.
 *
 * Vai com o token do aparelho, não com a chave de serviço. Se este firmware for
 * lido da flash por alguém, o que se perde é um aparelho, não a base inteira.
 */
inline void baseEnviarTelemetria() {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure cliente;
  // Sem cadeia de certificados na flash: quem autentica aqui é o token, e
  // guardar a raiz da Let's Encrypt significaria voltar de carro na placa toda
  // vez que ela rodar. O dado que sobe é temperatura e RSSI.
  cliente.setInsecure();

  HTTPClient http;
  String url = String(SUPABASE_URL) + "/rest/v1/rpc/registrar_telemetria";
  if (!http.begin(cliente, url)) {
    Serial.println("[supabase] URL inválida");
    return;
  }

  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_ANON);
  http.addHeader("Authorization", String("Bearer ") + SUPABASE_ANON);

  String corpo = String("{\"p_token\":\"") + DEVICE_TOKEN + "\"" +
                 ",\"p_rssi\":" + String(WiFi.RSSI()) +
                 ",\"p_heap_livre\":" + String((uint32_t)ESP.getFreeHeap()) +
                 ",\"p_uptime_ms\":" + String(millis()) +
                 ",\"p_ip\":\"" + WiFi.localIP().toString() + "\"" +
                 camposDeTelemetria() + "}";

  int codigo = http.POST(corpo);
  if (codigo >= 200 && codigo < 300) Serial.printf("[supabase] ok %d\n", codigo);
  else Serial.printf("[supabase] recusou %d\n", codigo);
  http.end();
}

// ----------------------------------------------------------------------- OTA

inline void baseIniciarOta() {
  ArduinoOTA.setHostname(APARELHO);
  ArduinoOTA.setPassword(SENHA_OTA);
  ArduinoOTA.onStart([]() { Serial.println("[ota] recebendo firmware"); });
  ArduinoOTA.onEnd([]() { Serial.println("[ota] gravado, reiniciando"); });
  ArduinoOTA.onError([](ota_error_t e) { Serial.printf("[ota] erro %u\n", e); });
  ArduinoOTA.begin();
}

// --------------------------------------------------------------------- ciclo

inline void baseIniciar() {
  Serial.begin(115200);
  delay(300);
  Serial.printf("\n\n=== %s em %s ===\n", APARELHO, PLACA_NOME);

  baseConectarWifi();
  baseIniciarOta();

  baseMqtt.setServer(MQTT_HOST, MQTT_PORT);
  baseMqtt.setCallback(baseCallbackMqtt);
  baseMqtt.setBufferSize(768);
  baseConectarMqtt();

  baseEnviarTelemetria();
  baseUltimaTelemetria = millis();
}

inline void baseAtualizar() {
  ArduinoOTA.handle();

  if (WiFi.status() != WL_CONNECTED) {
    baseQuedasDeWifi++;
    Serial.printf("[wifi] caiu (%u vez)\n", baseQuedasDeWifi);
    baseConectarWifi();
  }

  baseConectarMqtt();
  baseMqtt.loop();

  if (millis() - baseUltimaTelemetria >= INTERVALO_TELEMETRIA_MS) {
    baseUltimaTelemetria = millis();
    baseEnviarTelemetria();
  }
}
