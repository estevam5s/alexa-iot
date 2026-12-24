// ---------------------------------------------------------------------------
// Cafeteira: mesmo desenho do firmware da fita, em outra placa.
//
//   Voz    ->  Echo  ->  nuvem Alexa  ->  nuvem Sinric  ->  WebSocket  ->  ESP32
//   Painel ->  broker MQTT  ->  ESP32
//   ESP32  ->  Supabase (telemetria e eventos, por HTTPS)
//
// Os três caminhos compartilham o mesmo estado: ligar pela voz atualiza o
// painel, e ligar pelo painel atualiza o app da Alexa.
//
// Placa: Freenove ESP32-WROOM, perfil "ESP32 Dev Module".
// Gravar com:  ./scripts/gravar.sh completo
// ---------------------------------------------------------------------------

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoOTA.h>
#include <Preferences.h>
#include <PubSubClient.h>
#include <SinricPro.h>
#include <SinricProSwitch.h>

#include "secrets-cafeteira.h"
#include "config-remota.h"

// ------------------------------- hardware ----------------------------------

#define PINO_RELE 26  // mesmo pino do outro projeto
#define RELE_ATIVO_EM_LOW true
#define PINO_LED_STATUS 2
#define HOSTNAME "cafeteira-esp32"
#define SENHA_OTA "otaCafe2026"

// A cada quanto tempo mandar telemetria para o painel e para o banco.
#define INTERVALO_TELEMETRIA_MS 60000UL
#define INTERVALO_MQTT_MS       15000UL

// ------------------------------- estado ------------------------------------

WiFiClient   redeMqtt;
PubSubClient mqtt(redeMqtt);
Preferences  memoria;

bool ligada = false;
uint32_t ultimaTelemetria = 0;
uint32_t ultimoEstadoMqtt = 0;
uint32_t ultimaTentativaMqtt = 0;

// O painel publicado acompanha o estado pelo banco, não pelo MQTT. Toda
// mudança precisa chegar ao Supabase rápido, não só na volta do ciclo de um
// minuto. A flag adia o envio para fora do callback, porque o HTTPS demora.
bool     telemetriaPendente = false;
uint32_t ultimoEnvioForcado = 0;
#define ESPACO_MINIMO_ENVIO_MS 2500UL

// Tópicos montados a partir do namespace do dispositivo.
String topComando, topEstado, topTelemetria, topPresenca;

// Configuração viva: começa com o que está no secrets.h e passa a valer o que
// o painel mandar. Ver config-remota.h.
ConfigRemota cfg;
uint32_t ultimaBuscaConfig = 0;
#define INTERVALO_CONFIG_MS 60000UL

// ------------------------------- relé --------------------------------------

void aplicarNoRele() {
  digitalWrite(cfg.gpio, cfg.releBaixo ? !ligada : ligada);
}

void publicarEstado() {
  if (!mqtt.connected()) return;
  String carga = String("{\"ligado\":") + (ligada ? "true" : "false") + "}";
  // Retido: o painel abre já sabendo o estado, sem esperar a próxima mensagem.
  mqtt.publish(topEstado.c_str(), carga.c_str(), true);
  ultimoEstadoMqtt = millis();
}

void definirEstado(bool novo, const char* origem) {
  bool mudou = (novo != ligada);
  ligada = novo;
  aplicarNoRele();
  memoria.putBool("ligada", ligada);

  Serial.printf("[%s] cafeteira %s\n", origem, ligada ? "LIGADA" : "DESLIGADA");

  publicarEstado();
  telemetriaPendente = true;

  // Mantém o app da Alexa sincronizado quando o comando veio de outro caminho.
  if (mudou && strcmp(origem, "sinric") != 0 && SinricPro.isConnected()) {
    SinricProSwitch& s = SinricPro[cfg.sinricDevice.c_str()];
    s.sendPowerStateEvent(ligada);
  }
}

// ------------------------------- Alexa -------------------------------------

bool aoReceberDaAlexa(const String& idDispositivo, bool& estado) {
  definirEstado(estado, "sinric");
  return true;
}

// ------------------------------- MQTT --------------------------------------

void aoReceberMqtt(char* topico, byte* carga, unsigned int tamanho) {
  String texto;
  texto.reserve(tamanho);
  for (unsigned int i = 0; i < tamanho; i++) texto += (char)carga[i];
  texto.trim();
  texto.toLowerCase();

  Serial.printf("[mqtt] %s <- %s\n", topico, texto.c_str());

  if (texto == "ligar" || texto == "on" || texto == "1") {
    definirEstado(true, "mqtt");
  } else if (texto == "desligar" || texto == "off" || texto == "0") {
    definirEstado(false, "mqtt");
  } else if (texto == "alternar" || texto == "toggle") {
    definirEstado(!ligada, "mqtt");
  } else if (texto == "estado") {
    publicarEstado();
  } else if (texto.startsWith("{")) {
    // A agenda e as cenas mandam JSON, porque no firmware da fita a mesma
    // mensagem carrega cor e brilho. Aqui só o campo "ligado" importa, mas
    // ignorar o formato faria o agendamento não acontecer.
    texto.replace(" ", "");
    if (texto.indexOf("\"ligado\":true") >= 0)       definirEstado(true, "mqtt");
    else if (texto.indexOf("\"ligado\":false") >= 0) definirEstado(false, "mqtt");
  }
}

bool conectarMqtt() {
  if (mqtt.connected()) return true;

  // Espaça as tentativas para não travar o loop quando o broker está fora.
  if (millis() - ultimaTentativaMqtt < 5000) return false;
  ultimaTentativaMqtt = millis();

  String idCliente = String("esp32-") + String((uint32_t)ESP.getEfuseMac(), HEX);

  // Last Will: se a placa cair sem se despedir, o broker avisa o painel.
  bool ok = mqtt.connect(
      idCliente.c_str(),
      cfg.mqttUsuario.c_str(), cfg.mqttSenha.c_str(),
      topPresenca.c_str(), 1, true, "offline");

  if (!ok) {
    Serial.printf("[mqtt] falhou, estado %d\n", mqtt.state());
    return false;
  }

  Serial.println("[mqtt] conectado");
  mqtt.publish(topPresenca.c_str(), "online", true);
  mqtt.subscribe(topComando.c_str(), 1);
  publicarEstado();
  return true;
}

// ---------------------------- Supabase -------------------------------------

void enviarTelemetria() {
  if (WiFi.status() != WL_CONNECTED) return;

  String carga = "{";
  carga += "\"ligado\":";  carga += ligada ? "true" : "false";
  carga += ",\"rssi\":";   carga += WiFi.RSSI();
  carga += ",\"heap\":";   carga += ESP.getFreeHeap();
  carga += ",\"uptime\":"; carga += millis();
  carga += ",\"ip\":\"";   carga += WiFi.localIP().toString(); carga += "\"";
  carga += "}";

  // Publica no broker para o painel ver na hora.
  if (mqtt.connected()) {
    mqtt.publish(topTelemetria.c_str(), carga.c_str(), true);
  }

  // E grava no banco, que é o que sobrevive a recarregar a página.
  WiFiClientSecure cliente;
  cliente.setInsecure();  // o broker de certificados do Supabase muda; aqui o
                          // dado é telemetria de uma fita de LED
  cliente.setTimeout(8);

  HTTPClient http;
  String url = String(SUPABASE_URL) + "/rest/v1/rpc/registrar_telemetria";

  if (!http.begin(cliente, url)) {
    Serial.println("[supabase] nao consegui abrir a conexao");
    return;
  }

  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_ANON);
  http.addHeader("Authorization", String("Bearer ") + SUPABASE_ANON);

  String corpo = "{";
  corpo += "\"p_token\":\"";  corpo += DEVICE_TOKEN; corpo += "\"";
  corpo += ",\"p_ligado\":";  corpo += ligada ? "true" : "false";
  corpo += ",\"p_rssi\":";    corpo += WiFi.RSSI();
  corpo += ",\"p_heap_livre\":"; corpo += ESP.getFreeHeap();
  corpo += ",\"p_uptime_ms\":";  corpo += millis();
  corpo += ",\"p_ip\":\"";    corpo += WiFi.localIP().toString(); corpo += "\"";
  corpo += "}";

  int codigo = http.POST(corpo);
  if (codigo > 0) {
    Serial.printf("[supabase] telemetria enviada, HTTP %d\n", codigo);
  } else {
    Serial.printf("[supabase] falhou: %s\n", http.errorToString(codigo).c_str());
  }
  http.end();

  buscarPendente();
}

/**
 * Rede de segurança da agenda.
 *
 * O comando agendado chega por MQTT, que é rápido mas não garante entrega: uma
 * assinatura caída sem a placa perceber faz a mensagem se perder em silêncio.
 * Aqui a placa pergunta se ficou algo para trás, junto da telemetria.
 */
void buscarPendente() {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure cliente;
  cliente.setInsecure();
  cliente.setTimeout(8);

  HTTPClient http;
  if (!http.begin(cliente, String(SUPABASE_URL) + "/rest/v1/rpc/buscar_comando_pendente")) return;

  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_ANON);
  http.addHeader("Authorization", String("Bearer ") + SUPABASE_ANON);

  int codigo = http.POST(String("{\"p_token\":\"") + DEVICE_TOKEN + "\"}");
  String r;
  if (codigo > 0) r = http.getString();
  http.end();

  r.trim();
  if (r.length() < 3 || r == "null") return;

  Serial.printf("[agenda] pendente: %s\n", r.c_str());
  // O Postgres formata o JSON com espaços. Tirá-los deixa a comparação
  // independente de como o servidor resolveu imprimir.
  r.replace(" ", "");

  if (r.indexOf("\"ligado\":true") >= 0 && !ligada)  definirEstado(true, "agenda");
  if (r.indexOf("\"ligado\":false") >= 0 && ligada)  definirEstado(false, "agenda");
}

void registrarEvento(const char* tipo, const char* mensagem) {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure cliente;
  cliente.setInsecure();
  cliente.setTimeout(8);

  HTTPClient http;
  if (!http.begin(cliente, String(SUPABASE_URL) + "/rest/v1/rpc/registrar_evento")) return;

  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_ANON);
  http.addHeader("Authorization", String("Bearer ") + SUPABASE_ANON);

  String corpo = String("{\"p_token\":\"") + DEVICE_TOKEN +
                 "\",\"p_tipo\":\"" + tipo +
                 "\",\"p_mensagem\":\"" + mensagem + "\"}";

  http.POST(corpo);
  http.end();
}

// ------------------------------- Wi-Fi -------------------------------------

void conectarWiFi() {
  Serial.printf("Conectando em \"%s\"", cfg.wifiSsid.c_str());
  WiFi.mode(WIFI_STA);
  WiFi.setHostname(HOSTNAME);
  WiFi.setSleep(false);
  WiFi.begin(cfg.wifiSsid.c_str(), cfg.wifiSenha.c_str());

  uint32_t inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < 30000) {
    digitalWrite(PINO_LED_STATUS, !digitalRead(PINO_LED_STATUS));
    delay(250);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() != WL_CONNECTED) {
    // Rede nova que não conecta deixaria a placa órfã: sem rede não há como
    // receber a correção. Aqui ela volta sozinha para a última que funcionou.
    if (cfgWifiEmTeste()) {
      String s, p;
      if (cfgVoltarWifiBom(s, p)) {
        Serial.printf("Rede \"%s\" nao conectou. Voltando para \"%s\".\n",
                      cfg.wifiSsid.c_str(), s.c_str());
        cfg.wifiSsid = s;
        cfg.wifiSenha = p;
        cfgWifiAprovado();
        delay(1000);
        ESP.restart();
      }
    }
    Serial.println("Wi-Fi nao conectou. Reiniciando...");
    delay(2000);
    ESP.restart();
  }

  // Conectou: esta rede está aprovada e vira o ponto de retorno.
  cfgWifiAprovado();
  cfgGuardarWifiBom(cfg.wifiSsid, cfg.wifiSenha);

  digitalWrite(PINO_LED_STATUS, HIGH);
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
}

// ---------------------------------------------------------------------------

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n\n=== Cafeteira: Alexa + MQTT + Supabase ===");

  pinMode(PINO_LED_STATUS, OUTPUT);
  digitalWrite(PINO_LED_STATUS, LOW);

  // O secrets.h é o padrão de fábrica; o que estiver salvo tem precedência.
  cfgIniciar();
  // Placas trocam de firmware nesta bancada, e o espaço "cfg" da NVS é o mesmo
  // para todos. Sem isto, um sketch sobe com a configuração do anterior.
  cfgGarantirDono("cafeteira");
  cfg = cfgCarregar(WIFI_SSID, WIFI_PASS,
                    SINRIC_APP_KEY, SINRIC_APP_SECRET, SINRIC_DEVICE_ID,
                    MQTT_HOST, MQTT_PORT, MQTT_USER, MQTT_PASS, MQTT_BASE,
                    PINO_RELE, RELE_ATIVO_EM_LOW, 60);
  Serial.printf("Config versao %d\n", cfg.versao);

  // Define o nível antes de virar saída, para o relé não pulsar no boot.
  digitalWrite(cfg.gpio, cfg.releBaixo ? HIGH : LOW);
  pinMode(cfg.gpio, OUTPUT);

  memoria.begin("luz", false);
  ligada = memoria.getBool("ligada", false);
  aplicarNoRele();
  Serial.printf("Estado restaurado: %s\n", ligada ? "LIGADA" : "DESLIGADA");

  topComando    = cfg.mqttBase + "/comando";
  topEstado     = cfg.mqttBase + "/estado";
  topTelemetria = cfg.mqttBase + "/telemetria";
  topPresenca   = cfg.mqttBase + "/online";
  Serial.printf("Topicos em %s/*\n", MQTT_BASE);

  conectarWiFi();

  ArduinoOTA.setHostname(HOSTNAME);
  ArduinoOTA.setPassword(SENHA_OTA);
  ArduinoOTA.begin();

  mqtt.setServer(cfg.mqttHost.c_str(), cfg.mqttPorta);
  mqtt.setCallback(aoReceberMqtt);
  mqtt.setBufferSize(512);
  mqtt.setKeepAlive(30);
  conectarMqtt();

  SinricProSwitch& interruptor = SinricPro[cfg.sinricDevice.c_str()];
  interruptor.onPowerState(aoReceberDaAlexa);

  SinricPro.onConnected([]() {
    Serial.println("[sinric] conectado a nuvem");
    SinricProSwitch& s = SinricPro[cfg.sinricDevice.c_str()];
    s.sendPowerStateEvent(ligada);
  });
  SinricPro.onDisconnected([]() {
    Serial.println("[sinric] desconectado");
  });

  SinricPro.begin(cfg.sinricKey.c_str(), cfg.sinricSecret.c_str());

  registrarEvento("conexao", "Cafeteira iniciada e conectada.");
  enviarTelemetria();

  Serial.println("Pronto.\n");
}

void loop() {
  SinricPro.handle();
  ArduinoOTA.handle();

  if (WiFi.status() != WL_CONNECTED) {
    digitalWrite(PINO_LED_STATUS, LOW);
    Serial.println("Wi-Fi caiu. Reconectando...");
    WiFi.disconnect();
    conectarWiFi();
  }

  if (conectarMqtt()) {
    mqtt.loop();
  }

  uint32_t agora = millis();

  if (telemetriaPendente && agora - ultimoEnvioForcado >= ESPACO_MINIMO_ENVIO_MS) {
    telemetriaPendente = false;
    ultimoEnvioForcado = agora;
    ultimaTelemetria = agora;
    enviarTelemetria();
  }

  if (agora - ultimaBuscaConfig >= INTERVALO_CONFIG_MS) {
    ultimaBuscaConfig = agora;
    if (cfgBuscar(SUPABASE_URL, SUPABASE_ANON, DEVICE_TOKEN, cfg)) {
      // Wi-Fi, broker e Sinric só assumem no boot: reiniciar é mais simples e
      // seguro que desmontar e remontar três conexões em pé.
      Serial.println("[config] nova configuracao salva, reiniciando...");
      cfgConfirmar(SUPABASE_URL, SUPABASE_ANON, DEVICE_TOKEN, cfg.versao);
      delay(600);
      ESP.restart();
    }
  }

  if (agora - ultimaTelemetria >= INTERVALO_TELEMETRIA_MS) {
    ultimaTelemetria = agora;
    enviarTelemetria();
  }

  // Reforça o estado retido de tempos em tempos: se o broker reiniciar, o
  // painel volta a saber o que está aceso sem precisar de comando.
  if (agora - ultimoEstadoMqtt >= INTERVALO_MQTT_MS) {
    publicarEstado();
  }

  delay(2);
}
