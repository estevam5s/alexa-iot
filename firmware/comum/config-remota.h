#pragma once

// ---------------------------------------------------------------------------
// Configuração remota: a placa busca no banco o que mudou no painel.
//
// Sem isto, trocar a rede Wi-Fi ou as credenciais exigia gerar o secrets.h,
// colar no arquivo e regravar por cabo. Aqui a placa pergunta junto da
// telemetria e aplica sozinha.
//
// O que fica gravado no secrets.h continua valendo como padrão de fábrica: é o
// que a placa usa no primeiro boot e para onde ela volta se a configuração nova
// não funcionar.
//
// O cuidado central é não deixar a placa órfã. Se um SSID errado for salvo e
// aplicado sem rede de segurança, a placa não conecta, não busca configuração
// nova e vira um tijolo que só o cabo resolve. Por isso o Wi-Fi novo entra em
// teste: só vira definitivo depois de conectar de fato.
// ---------------------------------------------------------------------------

#include <Preferences.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

// Namespace separado do estado do aparelho, para um erase de configuração não
// levar junto o "estava ligado".
static Preferences cfgNvs;

struct ConfigRemota {
  String wifiSsid, wifiSenha;
  String sinricKey, sinricSecret, sinricDevice;
  String mqttHost, mqttUsuario, mqttSenha, mqttBase;
  int    mqttPorta = 1883;
  int    gpio = 26;
  bool   releBaixo = true;
  int    numLeds = 60;
  int    versao = 0;
};

// -------------------------- leitura de JSON --------------------------------
// Um parser inteiro custaria memória que a placa usa melhor no TLS. Estes dois
// bastam para o formato fixo que a função do banco devolve.

static String cfgTexto(const String& json, const char* chave) {
  String alvo = String("\"") + chave + "\"";
  int i = json.indexOf(alvo);
  if (i < 0) return "";
  i = json.indexOf(':', i + alvo.length());
  if (i < 0) return "";
  int ini = json.indexOf('"', i);
  int virg = json.indexOf(',', i);
  // Valor nulo: o JSON traz null, sem aspas.
  if (ini < 0 || (virg > 0 && virg < ini)) return "";
  int fim = json.indexOf('"', ini + 1);
  if (fim < 0) return "";
  return json.substring(ini + 1, fim);
}

static int cfgNumero(const String& json, const char* chave, int padrao) {
  String alvo = String("\"") + chave + "\"";
  int i = json.indexOf(alvo);
  if (i < 0) return padrao;
  i = json.indexOf(':', i + alvo.length());
  if (i < 0) return padrao;
  return json.substring(i + 1).toInt();
}

static bool cfgBool(const String& json, const char* chave, bool padrao) {
  String alvo = String("\"") + chave + "\"";
  int i = json.indexOf(alvo);
  if (i < 0) return padrao;
  int t = json.indexOf("true", i);
  int f = json.indexOf("false", i);
  if (t < 0) return false;
  if (f < 0) return true;
  return t < f;
}

// --------------------------- persistência ----------------------------------

static void cfgIniciar() {
  cfgNvs.begin("cfg", false);
}

/** Preenche com o que está salvo, caindo para o padrão do secrets.h. */
static ConfigRemota cfgCarregar(
    const char* ssidPadrao, const char* senhaPadrao,
    const char* keyPadrao, const char* secretPadrao, const char* devicePadrao,
    const char* hostPadrao, int portaPadrao,
    const char* usuarioPadrao, const char* senhaMqttPadrao, const char* basePadrao,
    int gpioPadrao, bool releBaixoPadrao, int numLedsPadrao) {
  ConfigRemota c;
  c.wifiSsid     = cfgNvs.getString("wssid", ssidPadrao);
  c.wifiSenha    = cfgNvs.getString("wpass", senhaPadrao);
  c.sinricKey    = cfgNvs.getString("skey", keyPadrao);
  c.sinricSecret = cfgNvs.getString("ssec", secretPadrao);
  c.sinricDevice = cfgNvs.getString("sdev", devicePadrao);
  c.mqttHost     = cfgNvs.getString("mhost", hostPadrao);
  c.mqttPorta    = cfgNvs.getInt("mport", portaPadrao);
  c.mqttUsuario  = cfgNvs.getString("muser", usuarioPadrao);
  c.mqttSenha    = cfgNvs.getString("mpass", senhaMqttPadrao);
  c.mqttBase     = cfgNvs.getString("mbase", basePadrao);
  c.gpio         = cfgNvs.getInt("gpio", gpioPadrao);
  c.releBaixo    = cfgNvs.getBool("rbaixo", releBaixoPadrao);
  c.numLeds      = cfgNvs.getInt("nleds", numLedsPadrao);
  c.versao       = cfgNvs.getInt("versao", 0);
  return c;
}

/** Guarda o Wi-Fi que está funcionando, para poder voltar a ele. */
static void cfgGuardarWifiBom(const String& ssid, const String& senha) {
  cfgNvs.putString("okssid", ssid);
  cfgNvs.putString("okpass", senha);
}

/**
 * Volta ao último Wi-Fi que funcionou.
 *
 * Chamado quando a rede nova não conecta. Sem isso, um SSID digitado errado no
 * painel deixaria a placa sem caminho de volta.
 */
static bool cfgVoltarWifiBom(String& ssid, String& senha) {
  String s = cfgNvs.getString("okssid", "");
  if (s.length() == 0) return false;
  ssid = s;
  senha = cfgNvs.getString("okpass", "");
  // A versão NÃO volta a zero: se voltasse, a placa buscaria a mesma
  // configuração ruim no minuto seguinte e entraria em ciclo de reinício.
  // Fica marcada como recusada, e só uma versão nova é tentada de novo.
  cfgNvs.putBool("recusada", true);
  cfgNvs.putString("wssid", ssid);
  cfgNvs.putString("wpass", senha);
  return true;
}

// ------------------------------ busca --------------------------------------

/**
 * Pergunta ao banco se a configuração mudou.
 *
 * Devolve true quando algo que exige reinício foi salvo. Cor, brilho e efeito
 * não passam por aqui: para eles o MQTT já resolve sem reiniciar nada.
 */
static bool cfgBuscar(const char* urlSupabase, const char* anon, const char* token,
                      ConfigRemota& c) {
  if (WiFi.status() != WL_CONNECTED) return false;

  WiFiClientSecure cliente;
  cliente.setInsecure();
  cliente.setTimeout(8);

  HTTPClient http;
  if (!http.begin(cliente, String(urlSupabase) + "/rest/v1/rpc/buscar_config")) return false;

  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", anon);
  http.addHeader("Authorization", String("Bearer ") + anon);

  String corpo = String("{\"p_token\":\"") + token + "\",\"p_versao\":" + c.versao + "}";
  int codigo = http.POST(corpo);
  String r;
  if (codigo > 0) r = http.getString();
  http.end();

  if (codigo <= 0 || r.length() < 5) return false;
  if (r.indexOf("\"mudou\"") < 0) return false;
  if (!cfgBool(r, "mudou", false)) return false;

  int novaVersao = cfgNumero(r, "versao", c.versao);
  Serial.printf("[config] versao %d -> %d\n", c.versao, novaVersao);

  String ssid   = cfgTexto(r, "wifi_ssid");
  String senha  = cfgTexto(r, "wifi_senha");
  String base   = cfgTexto(r, "mqtt_base");
  String host   = cfgTexto(r, "mqtt_host");

  // Campo vazio no painel significa "não informado", nunca "apagar". Tratar
  // vazio como valor real fez a placa tentar conectar sem senha numa rede que
  // tem senha, e só o retorno automático salvou a conexão.
  bool trocaSsid  = ssid.length() > 0 && ssid != c.wifiSsid;
  bool trocaSenha = senha.length() > 0 && senha != c.wifiSenha;
  bool trocaWifi  = trocaSsid || trocaSenha;

  if (ssid.length() > 0) c.wifiSsid = ssid;
  if (senha.length() > 0) c.wifiSenha = senha;
  if (host.length() > 0) c.mqttHost = host;
  if (base.length() > 0) c.mqttBase = base;

  String v;
  v = cfgTexto(r, "sinric_app_key");    if (v.length() > 0) c.sinricKey = v;
  v = cfgTexto(r, "sinric_app_secret"); if (v.length() > 0) c.sinricSecret = v;
  v = cfgTexto(r, "sinric_device_id");  if (v.length() > 0) c.sinricDevice = v;
  v = cfgTexto(r, "mqtt_usuario");      if (v.length() > 0) c.mqttUsuario = v;
  v = cfgTexto(r, "mqtt_senha");        if (v.length() > 0) c.mqttSenha = v;

  c.mqttPorta = cfgNumero(r, "mqtt_porta", c.mqttPorta);
  c.gpio      = cfgNumero(r, "gpio", c.gpio);
  c.numLeds   = cfgNumero(r, "num_leds", c.numLeds);
  c.releBaixo = cfgBool(r, "rele_baixo", c.releBaixo);
  c.versao    = novaVersao;

  cfgNvs.putString("wssid", c.wifiSsid);
  cfgNvs.putString("wpass", c.wifiSenha);
  cfgNvs.putString("skey", c.sinricKey);
  cfgNvs.putString("ssec", c.sinricSecret);
  cfgNvs.putString("sdev", c.sinricDevice);
  cfgNvs.putString("mhost", c.mqttHost);
  cfgNvs.putInt("mport", c.mqttPorta);
  cfgNvs.putString("muser", c.mqttUsuario);
  cfgNvs.putString("mpass", c.mqttSenha);
  cfgNvs.putString("mbase", c.mqttBase);
  cfgNvs.putInt("gpio", c.gpio);
  cfgNvs.putBool("rbaixo", c.releBaixo);
  cfgNvs.putInt("nleds", c.numLeds);
  cfgNvs.putInt("versao", c.versao);

  // Marca que o Wi-Fi ainda não provou que funciona. Se o próximo boot não
  // conectar, o código de arranque usa isso para voltar ao anterior.
  if (trocaWifi) cfgNvs.putBool("wtestando", true);

  return true;
}

/** Diz ao banco qual versão a placa está rodando de fato. */
static void cfgConfirmar(const char* urlSupabase, const char* anon, const char* token,
                         int versao) {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure cliente;
  cliente.setInsecure();
  cliente.setTimeout(8);

  HTTPClient http;
  if (!http.begin(cliente, String(urlSupabase) + "/rest/v1/rpc/confirmar_config")) return;

  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", anon);
  http.addHeader("Authorization", String("Bearer ") + anon);
  http.POST(String("{\"p_token\":\"") + token + "\",\"p_versao\":" + versao + "}");
  http.end();
}

static bool cfgWifiEmTeste() {
  return cfgNvs.getBool("wtestando", false);
}

/** True quando a última configuração recebida não conseguiu conectar. */
static bool cfgFoiRecusada() {
  return cfgNvs.getBool("recusada", false);
}

static void cfgLimparRecusa() {
  cfgNvs.putBool("recusada", false);
}

static void cfgWifiAprovado() {
  cfgNvs.putBool("wtestando", false);
}
