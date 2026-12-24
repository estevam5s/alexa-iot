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

/**
 * Descarta a configuração se ela foi escrita por outro firmware.
 *
 * O espaço "cfg" da NVS é o mesmo para todos os sketches, e a mesma placa troca
 * de firmware com frequência nesta bancada — a da fita já rodou o luz-completo,
 * que é o do relé. Gravar por cima sem limpar faz o cfgCarregar ler a NVS antes
 * do secrets.h e subir com a base MQTT, o device do Sinric e o GPIO do
 * aparelho anterior. A placa acorda respondendo pelo nome errado, e nada no
 * boot denuncia isso: ela conecta, publica e parece saudável.
 *
 * A marca é o nome do sketch. Não confere, apaga tudo e recomeça do secrets.h,
 * que é justamente o padrão de fábrica que ele deve ser.
 *
 * Chamar depois de cfgIniciar() e antes de cfgCarregar().
 */
static void cfgGarantirDono(const char* sketch) {
  String dono = cfgNvs.getString("dono", "");
  if (dono == sketch) return;

  if (dono.length() > 0) {
    Serial.printf("[config] NVS era do \"%s\", agora e do \"%s\": limpando\n",
                  dono.c_str(), sketch);
  }
  cfgNvs.clear();
  cfgNvs.putString("dono", sketch);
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

// --------------------------- varredura de Wi-Fi ----------------------------
//
// O painel precisa mostrar as redes que ESTA placa enxerga, não as que o
// computador de quem abriu a página enxerga. São coisas diferentes: a placa
// está atrás do móvel, dentro da caixa, do outro lado da parede.
//
// A varredura é ASSÍNCRONA. A síncrona (`WiFi.scanNetworks()` sem argumento)
// trava o laço por 2 a 4 segundos, e nesse tempo o PubSubClient não roda: o
// broker não recebe o keep-alive, derruba a conexão, e a placa volta com um
// reconecta no meio da operação que o usuário está olhando. Com a assíncrona o
// laço continua girando e só o rádio fica ocupado.

static bool cfgVarrendo = false;
static uint32_t cfgVarreduraComecou = 0;

/** Abandona a varredura se ela não terminar. Rádio ocupado trava reconexão. */
#define CFG_LIMITE_VARREDURA_MS 15000UL

/** O nome do modo de segurança, como o painel espera receber. */
static const char* cfgSeguranca(int tipo) {
  switch (tipo) {
    case WIFI_AUTH_OPEN:            return "aberta";
    case WIFI_AUTH_WEP:             return "wep";
    case WIFI_AUTH_WPA_PSK:         return "wpa";
    case WIFI_AUTH_WPA2_PSK:        return "wpa2";
    case WIFI_AUTH_WPA_WPA2_PSK:    return "wpa2";
    case WIFI_AUTH_WPA2_ENTERPRISE: return "wpa2-empresarial";
#ifdef WIFI_AUTH_WPA3_PSK
    case WIFI_AUTH_WPA3_PSK:        return "wpa3";
    case WIFI_AUTH_WPA2_WPA3_PSK:   return "wpa3";
#endif
    default:                        return "desconhecida";
  }
}

/** Escapa aspas e barras: SSID aceita quase qualquer caractere. */
static String cfgEscaparJson(const String& bruto) {
  String saida;
  saida.reserve(bruto.length() + 8);
  for (size_t i = 0; i < bruto.length(); i++) {
    char c = bruto[i];
    if (c == '"' || c == '\\') { saida += '\\'; saida += c; }
    else if (c == '\n' || c == '\r' || c == '\t') saida += ' ';
    else if ((uint8_t)c < 0x20) continue;
    else saida += c;
  }
  return saida;
}

/** Dispara a varredura. Não bloqueia: quem colhe é o cfgVarreduraPronta(). */
static void cfgPedirVarredura() {
  if (cfgVarrendo) return;
  WiFi.scanDelete();
  // true = assíncrono, false = não mostrar redes ocultas (sem nome não dá para
  // escolher clicando, e elas só encompridariam a lista).
  WiFi.scanNetworks(true, false);
  cfgVarrendo = true;
  cfgVarreduraComecou = millis();
  Serial.println("[wifi] varrendo...");
}

/**
 * Colhe o resultado e manda para o banco. Chame a cada volta do laço.
 *
 * Devolve true quando acabou de enviar, só para quem quiser registrar no log.
 */
static bool cfgVarreduraPronta(const char* urlSupabase, const char* anon, const char* token) {
  if (!cfgVarrendo) return false;

  int achadas = WiFi.scanComplete();
  // -1 = ainda rodando, -2 = não foi disparada.
  if (achadas == WIFI_SCAN_RUNNING) {
    if (millis() - cfgVarreduraComecou > CFG_LIMITE_VARREDURA_MS) {
      Serial.println("[wifi] varredura nao terminou, desistindo");
      WiFi.scanDelete();
      cfgVarrendo = false;
    }
    return false;
  }

  cfgVarrendo = false;
  if (achadas < 0) { WiFi.scanDelete(); return false; }

  Serial.printf("[wifi] %d redes\n", achadas);

  // Limite de 30: o corpo do POST cresce com a lista, e a heap do ESP32 não é
  // grande. Trinta redes já é mais do que qualquer lugar tem de verdade.
  if (achadas > 30) achadas = 30;

  String lista = "[";
  for (int i = 0; i < achadas; i++) {
    String nome = WiFi.SSID(i);
    if (nome.length() == 0) continue;
    if (lista.length() > 1) lista += ",";
    lista += "{\"ssid\":\"" + cfgEscaparJson(nome) + "\"" +
             ",\"rssi\":" + String(WiFi.RSSI(i)) +
             ",\"canal\":" + String(WiFi.channel(i)) +
             ",\"seguranca\":\"" + cfgSeguranca(WiFi.encryptionType(i)) + "\"}";
  }
  lista += "]";
  WiFi.scanDelete();

  if (WiFi.status() != WL_CONNECTED) return false;

  WiFiClientSecure cliente;
  cliente.setInsecure();
  cliente.setTimeout(8);

  HTTPClient http;
  if (!http.begin(cliente, String(urlSupabase) + "/rest/v1/rpc/registrar_redes")) return false;
  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", anon);
  http.addHeader("Authorization", String("Bearer ") + anon);

  int codigo = http.POST(String("{\"p_token\":\"") + token + "\",\"p_redes\":" + lista + "}");
  http.end();

  if (codigo >= 200 && codigo < 300) Serial.printf("[wifi] lista enviada, HTTP %d\n", codigo);
  else Serial.printf("[wifi] envio recusado, HTTP %d\n", codigo);
  return codigo >= 200 && codigo < 300;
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
