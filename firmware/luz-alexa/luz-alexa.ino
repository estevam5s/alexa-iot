// ---------------------------------------------------------------------------
// Fita de LED controlada por Alexa e por página web
//
// Placa   : Freenove ESP32-WROOM (esp32:esp32:esp32)
// Saída   : módulo relé de 1 canal chaveando o positivo de 12V da fita
//
// A Alexa enxerga o ESP32 como uma lâmpada Philips Hue na rede local, então
// não é preciso criar skill nem conta em serviço de nuvem. O mesmo aparelho
// também expõe uma página web e uma API REST na porta 80.
// ---------------------------------------------------------------------------

#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <ArduinoOTA.h>
#include <Preferences.h>
#include <Espalexa.h>

#include "config.h"
#include "secrets.h"
#include "pagina.h"

WebServer servidor(80);
Espalexa espalexa;
Preferences memoria;

bool ligada = false;
uint8_t brilho = 255;  // guardado só para a Alexa aceitar "coloque em 50%"

// --------------------------------------------------------------------------
// Controle do relé
// --------------------------------------------------------------------------

void aplicarNoRele() {
  bool nivel = RELE_ATIVO_EM_LOW ? !ligada : ligada;
  digitalWrite(PINO_RELE, nivel);
}

void definirEstado(bool novo, const char* origem) {
  ligada = novo;
  if (ligada && brilho == 0) brilho = 255;
  aplicarNoRele();

  memoria.putBool("ligada", ligada);
  memoria.putUChar("brilho", brilho);

  // Mantém o app da Alexa sincronizado quando o comando veio da web.
  EspalexaDevice* d = espalexa.getDevice(0);
  if (d != nullptr) d->setValue(ligada ? brilho : 0);

  Serial.printf("[%s] fita %s\n", origem, ligada ? "LIGADA" : "DESLIGADA");
}

// --------------------------------------------------------------------------
// Alexa
// --------------------------------------------------------------------------

void aoReceberDaAlexa(EspalexaDevice* dispositivo) {
  if (dispositivo == nullptr) return;
  uint8_t valor = dispositivo->getValue();
  if (valor > 0) brilho = valor;
  definirEstado(valor > 0, "alexa");
}

// --------------------------------------------------------------------------
// API REST
// --------------------------------------------------------------------------

// Libera a página standalone em web/index.html (aberta de outra origem) a
// conversar com o ESP32. Dentro da rede local o risco é baixo, e as rotas de
// ação continuam exigindo o token.
void enviarCabecalhosCors() {
  servidor.sendHeader("Access-Control-Allow-Origin", "*");
  servidor.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  servidor.sendHeader("Access-Control-Allow-Headers", "X-Token, Content-Type");
  servidor.sendHeader("Access-Control-Max-Age", "86400");
}

String jsonEstado() {
  String j = "{";
  j += "\"ligada\":";  j += ligada ? "true" : "false";
  j += ",\"brilho\":"; j += brilho;
  j += ",\"ip\":\"";   j += WiFi.localIP().toString();  j += "\"";
  j += ",\"rede\":\""; j += WiFi.SSID();                j += "\"";
  j += ",\"rssi\":";   j += WiFi.RSSI();
  j += ",\"uptime\":"; j += millis();
  j += ",\"heap\":";   j += ESP.getFreeHeap();
  j += ",\"nome\":\"";  j += NOME_ALEXA;  j += "\"";
  j += "}";
  return j;
}

void responderEstado() {
  enviarCabecalhosCors();
  servidor.sendHeader("Cache-Control", "no-store");
  servidor.send(200, "application/json", jsonEstado());
}

bool autorizado() {
  if (servidor.hasHeader("X-Token") && servidor.header("X-Token") == API_TOKEN) return true;
  if (servidor.hasArg("token") && servidor.arg("token") == API_TOKEN) return true;

  enviarCabecalhosCors();
  servidor.send(401, "application/json", "{\"erro\":\"token invalido\"}");
  return false;
}

void rotaPagina() {
  String html = FPSTR(PAGINA_HTML);
  html.replace("{{TOKEN}}", API_TOKEN);
  html.replace("{{NOME}}", NOME_ALEXA);
  servidor.send(200, "text/html; charset=utf-8", html);
}

// --------------------------------------------------------------------------
// Wi-Fi
// --------------------------------------------------------------------------

bool conectarWiFi(uint32_t limiteMs = 20000) {
  Serial.printf("Conectando em \"%s\"", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.setHostname(HOSTNAME);
  WiFi.setSleep(false);  // sem isso a descoberta da Alexa fica intermitente
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  uint32_t inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < limiteMs) {
    digitalWrite(PINO_LED_STATUS, !digitalRead(PINO_LED_STATUS));
    delay(250);
    Serial.print(".");
  }
  Serial.println();

  bool ok = WiFi.status() == WL_CONNECTED;
  digitalWrite(PINO_LED_STATUS, ok ? HIGH : LOW);
  return ok;
}

// --------------------------------------------------------------------------

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n\n=== Fita de LED com Alexa ===");

  pinMode(PINO_LED_STATUS, OUTPUT);
  digitalWrite(PINO_LED_STATUS, LOW);

  // Define o nível do pino ANTES de virar saída, para o relé não dar um
  // pulso indesejado durante o boot.
  digitalWrite(PINO_RELE, RELE_ATIVO_EM_LOW ? HIGH : LOW);
  pinMode(PINO_RELE, OUTPUT);

  memoria.begin("luz", false);
  if (RESTAURAR_ESTADO) {
    ligada = memoria.getBool("ligada", false);
    brilho = memoria.getUChar("brilho", 255);
  }
  aplicarNoRele();
  Serial.printf("Estado inicial: %s\n", ligada ? "LIGADA" : "DESLIGADA");

  if (!conectarWiFi()) {
    Serial.println("Falha no Wi-Fi. Reiniciando em 5s...");
    delay(5000);
    ESP.restart();
  }

  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
  Serial.printf("Sinal: %d dBm\n", WiFi.RSSI());

  if (MDNS.begin(HOSTNAME)) {
    MDNS.addService("http", "tcp", 80);
    Serial.printf("Pagina: http://%s.local\n", HOSTNAME);
  }

  // --- rotas ---
  servidor.on("/", HTTP_GET, rotaPagina);
  servidor.on("/api/estado", HTTP_GET, responderEstado);

  servidor.on("/api/ligar", HTTP_POST, []() {
    if (!autorizado()) return;
    definirEstado(true, "web");
    responderEstado();
  });

  servidor.on("/api/desligar", HTTP_POST, []() {
    if (!autorizado()) return;
    definirEstado(false, "web");
    responderEstado();
  });

  servidor.on("/api/alternar", HTTP_POST, []() {
    if (!autorizado()) return;
    definirEstado(!ligada, "web");
    responderEstado();
  });

  // Preflight do navegador para as chamadas vindas de outra origem.
  auto responderPreflight = []() {
    enviarCabecalhosCors();
    servidor.send(204);
  };
  servidor.on("/api/ligar", HTTP_OPTIONS, responderPreflight);
  servidor.on("/api/desligar", HTTP_OPTIONS, responderPreflight);
  servidor.on("/api/alternar", HTTP_OPTIONS, responderPreflight);
  servidor.on("/api/estado", HTTP_OPTIONS, responderPreflight);

  // O Espalexa responde ao protocolo Hue por dentro do onNotFound.
  servidor.onNotFound([]() {
    if (!espalexa.handleAlexaApiCall(servidor.uri(), servidor.arg(0))) {
      servidor.send(404, "text/plain", "nao encontrado");
    }
  });

  // Necessário para que a API possa ser lida pelo header X-Token.
  const char* cabecalhos[] = { "X-Token" };
  servidor.collectHeaders(cabecalhos, 1);

  espalexa.addDevice(NOME_ALEXA, aoReceberDaAlexa, EspalexaDeviceType::dimmable,
                     ligada ? brilho : 0);
  espalexa.begin(&servidor);
  Serial.printf("Alexa: procure por \"%s\"\n", NOME_ALEXA);

  // --- atualização pelo ar ---
  ArduinoOTA.setHostname(HOSTNAME);
  ArduinoOTA.setPassword(SENHA_OTA);
  ArduinoOTA.onStart([]() { Serial.println("OTA iniciando..."); });
  ArduinoOTA.onEnd([]() { Serial.println("OTA concluida."); });
  ArduinoOTA.begin();

  Serial.println("Pronto.\n");
}

void loop() {
  espalexa.loop();   // já chama servidor.handleClient() internamente
  ArduinoOTA.handle();

  // Reconexão automática se o roteador cair.
  static uint32_t ultimaChecagem = 0;
  if (millis() - ultimaChecagem > 15000) {
    ultimaChecagem = millis();
    if (WiFi.status() != WL_CONNECTED) {
      Serial.println("Wi-Fi caiu. Reconectando...");
      digitalWrite(PINO_LED_STATUS, LOW);
      WiFi.disconnect();
      if (conectarWiFi(15000)) {
        Serial.print("Reconectado. IP: ");
        Serial.println(WiFi.localIP());
      }
    }
  }

  delay(1);
}
