// ---------------------------------------------------------------------------
// Fita WS2812B endereçável: cor, brilho e efeitos, com Alexa, painel e banco.
//
//   Voz    ->  Echo -> nuvem Alexa -> nuvem Sinric -> WebSocket -> ESP32
//   Painel ->  broker MQTT na VPS -> ESP32
//   ESP32  ->  Supabase (telemetria, estado visual e eventos)
//
// Diferença para o firmware do relé: aqui não há contato mecânico. Cada LED
// tem um controlador próprio e recebe cor por uma linha de dados só, o que
// permite cor, brilho e animação.
//
// Placa: Freenove ESP32-WROOM, perfil "ESP32 Dev Module".
// Gravar com:  ./scripts/gravar.sh rgb
// ---------------------------------------------------------------------------

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoOTA.h>
#include <Preferences.h>
#include <PubSubClient.h>

// A versão da FastLED aqui é fixa em 3.7.8, e isso é o que faz a fita acender.
//
// A 3.10 decide se pode usar a RMT do ESP32 assim:
//
//     #define FASTLED_ESP32_HAS_RMT SOC_RMT_SUPPORTED
//
// Só que SOC_RMT_SUPPORTED nasceu no ESP-IDF 5. No core 2.0.17, que é o que
// este projeto usa, o soc_caps.h tem SOC_RMT_GROUPS, SOC_RMT_CHANNELS_PER_GROUP
// e mais uma dúzia de irmãos, mas não esse. Num #if, macro que não existe vale
// zero: a FastLED conclui que a placa não tem RMT e cai num controlador que
// gera os pulsos batendo o pino na unha.
//
// O ESP32 tem RMT. O que não existia era o nome da macro.
//
// A consequência não é "fica mais lento": WS2811 e WS2812 leem cada bit pelo
// tempo que a linha fica alta, em centenas de nanossegundos, e um laço em C
// interrompido pelo Wi-Fi não segura isso. A fita fica apagada, sem erro em
// lugar nenhum — o firmware acha que escreveu, e escreveu mesmo, só que
// ninguém do outro lado entendeu.
//
// Definir a macro na mão destrava a detecção, mas aí aparece o motivo real de
// ela estar quebrada: o driver RMT4 da 3.10 não compila. Ele referencia
// ChannelEngineRMT4::create(), que não existe, e declara um método que não
// casa com nenhuma declaração da classe base. Esse caminho apodreceu na
// biblioteca porque o IDF 4 saiu de suporte e ninguém mais o exercita.
//
// A 3.7.8 é anterior a essa refatoração, detecta o ESP32 sozinha e usa a RMT.
// Fica presa por scripts/setup.sh. Subir a FastLED só vale junto com o core
// 3.x, que usa RMT5 — e o core 3.x é o que não coube no disco desta máquina.
#include <FastLED.h>
#include <SinricPro.h>
#include <SinricProLight.h>

#include "secrets-rgb.h"

// Configuração viva: nasce com o que está no secrets.h e passa a valer o que o
// painel mandar, sem cabo. O portal é a rede de segurança para quando não há
// rede nenhuma para o painel chegar. Ver os dois arquivos.
#include "config-remota.h"
#include "portal-wifi.h"

// ------------------------------- hardware ----------------------------------

#define PINO_LED_STATUS 2
#define HOSTNAME "luz-esp32"
#define SENHA_OTA "otaLuz2026"

// ------------------------------ tipo de fita -------------------------------
//
// A FastLED recebe o chip como parâmetro de template, então esta escolha é de
// compilação: ao contrário do número de LEDs, ela não chega pelo painel.
//
//   WS2812B, GRB   fita de 5V, um LED por pixel. É a do guia original.
//   WS2811,  BRG   fita de 12V, três LEDs em série por pixel. É o que as lojas
//                  brasileiras vendem como "fita digital 6803": o nome do chip
//                  quase nunca aparece no anúncio, mas são três fios e 12V.
//
// A ordem das cores varia de lote. Se o vermelho sair azul, troque BRG por RGB
// ou GRB até acertar — é o único jeito, não há como consultar o chip.
#define CHIP_FITA   WS2811
#define ORDEM_CORES BRG

// Tensão da fita, usada só pelo limitador de corrente da FastLED. Precisa bater
// com a fonte, senão o cálculo de potência sai errado por um fator de dois.
#define TENSAO_FITA 12

// Teto de corrente da fonte. A FastLED escurece proporcionalmente ao chegar
// perto dele, em vez de deixar a fonte afundar e a fita piscar.
//
// Com 50 pixels de 12V no branco pleno dá cerca de 3 A; 4000 deixa folga sem
// encostar no limite de uma fonte de 5 A.
#define LIMITE_MILIAMPERES 4000

#define INTERVALO_TELEMETRIA_MS 60000UL
#define INTERVALO_ESTADO_MS     15000UL
#define INTERVALO_CONFIG_MS     60000UL
#define FPS 60

// Expoente da correção de gama. 2,2 é o do sRGB, que é o espaço em que o
// navegador entrega a cor. Se a fita ficar escura demais para o seu gosto,
// baixe para 1,8 — é ajuste de calibração, não constante da física, e depende
// do lote da fita. Ver o comentário grande em renderizar().
#define GAMA_FITA 2.2

// Senha do Wi-Fi que a placa abre quando não acha rede. Fica no secrets.h junto
// das outras, mas com padrão embutido: se a pessoa precisa do portal, é porque
// perdeu o acesso — não dá para exigir que ela lembre de ter configurado isto.
#ifndef SENHA_PORTAL
#define SENHA_PORTAL "configurar"
#endif

// ------------------------------- estado ------------------------------------

// NUM_LEDS é o teto compilado, e reserva a memória. Quantos realmente acendem
// vem da configuração e cabe mudar sem regravar — para cima do teto, não.
CRGB leds[NUM_LEDS];
int  ledsAtivos = NUM_LEDS;

// Configuração viva. Ver config-remota.h.
ConfigRemota cfg;
uint32_t ultimaBuscaConfig = 0;

WiFiClient   redeMqtt;
PubSubClient mqtt(redeMqtt);
Preferences  memoria;

bool    ligada = false;
uint8_t brilho = 80;        // 0 a 100, como no painel
CRGB    cor    = CRGB(255, 183, 77);
String  efeito = "solido";

uint32_t ultimaTelemetria = 0;
uint32_t ultimoEstado = 0;
uint32_t ultimaTentativaMqtt = 0;
uint8_t  passo = 0;         // avança as animações

// O painel publicado na internet acompanha o estado pelo banco, não pelo MQTT.
// Por isso toda mudança precisa chegar ao Supabase rápido, e não só na volta do
// ciclo de um minuto. A flag agenda o envio para fora do callback: HTTPS leva
// perto de um segundo e travaria o arraste do controle de brilho.
bool     telemetriaPendente = false;
uint32_t ultimoEnvioForcado = 0;
#define ESPACO_MINIMO_ENVIO_MS 2500UL

String topComando, topEstado, topTelemetria, topPresenca;

// ------------------------------- utilidades --------------------------------

String corParaHex(const CRGB& c) {
  char buf[8];
  snprintf(buf, sizeof(buf), "#%02X%02X%02X", c.r, c.g, c.b);
  return String(buf);
}

CRGB hexParaCor(const String& hex) {
  String h = hex;
  h.trim();
  if (h.startsWith("#")) h.remove(0, 1);
  if (h.length() != 6) return cor;
  long v = strtol(h.c_str(), nullptr, 16);
  return CRGB((v >> 16) & 0xFF, (v >> 8) & 0xFF, v & 0xFF);
}

// ------------------------------- efeitos -----------------------------------

void renderizar() {
  if (!ligada) {
    fill_solid(leds, ledsAtivos, CRGB::Black);
    FastLED.show();
    return;
  }

  // O brilho do painel é percentual; a FastLED trabalha em 0-255.
  FastLED.setBrightness(map(brilho, 0, 100, 0, 255));

  // O dithering temporal da FastLED liga sozinho com brilho abaixo de 255: ela
  // alterna o valor entre quadros e deixa o olho tirar a média. Isso só
  // funciona com show() rodando sem parar, e no sólido o loop() pinta uma vez e
  // para. O quadro congela numa fase qualquer do ciclo, que é uma amostra
  // enviesada — a cor sai deslocada, e deslocada de um jeito diferente a cada
  // comando. Era o que fazia o painel acertar a cor "às vezes" com brilho
  // baixo. Nos efeitos o show() corre a 60 fps, então lá o dithering cumpre o
  // que promete e continua ligado.
  FastLED.setDither(efeito == "solido" ? DISABLE_DITHER : BINARY_DITHER);

  if (efeito == "arco-iris") {
    fill_rainbow(leds, ledsAtivos, passo, 255 / ledsAtivos + 1);

  } else if (efeito == "respirar") {
    // Curva senoidal fica mais natural que rampa linear: o olho percebe
    // brilho em escala logarítmica.
    uint8_t onda = sin8(passo);
    CRGB c = cor;
    c.nscale8(onda);
    fill_solid(leds, ledsAtivos, c);

  } else if (efeito == "onda") {
    fill_solid(leds, ledsAtivos, CRGB::Black);
    for (int i = 0; i < ledsAtivos; i++) {
      uint8_t d = sin8(passo * 2 + i * (255 / ledsAtivos));
      CRGB c = cor;
      c.nscale8(d);
      leds[i] = c;
    }

  } else if (efeito == "cintilar") {
    fadeToBlackBy(leds, ledsAtivos, 24);
    if (random8() < 70) leds[random16(ledsAtivos)] = cor;

  } else if (efeito == "fogo") {
    // Paleta quente com ruído: aleatório puro pisca demais e fica artificial.
    for (int i = 0; i < ledsAtivos; i++) {
      uint8_t calor = inoise8(i * 60, passo * 6);
      leds[i] = HeatColor(qsub8(calor, 20));
    }

  } else {  // solido
    fill_solid(leds, ledsAtivos, cor);
  }

  // Correção de gama, no quadro inteiro e no último instante.
  //
  // O que vem do navegador é sRGB, onde a escala é perceptual: o "213" de um
  // seletor de cor não quer dizer 213/255 de luz, quer dizer perto de 68%. Um
  // LED é o oposto — o PWM é linear, e escrever 213 cru entrega 83% de luz.
  //
  // A conta erra pouco nos extremos e muito no meio, e é justamente onde vive
  // toda cor que não é primária pura. Escolher uma turquesa (0,255,213) e ver
  // sair um ciano lavado é isso: o azul chega com metade a mais de luz do que
  // devia e come a diferença que fazia dela turquesa. Vermelho puro sempre
  // acertou porque (255,0,0) é ponta de escala, onde a curva não erra.
  //
  // Aplicar aqui, e não na cor guardada, é de propósito: `cor` continua sendo
  // exatamente o que o painel pediu, e é isso que volta na telemetria. A
  // correção é da fita, não do estado.
  for (int i = 0; i < ledsAtivos; i++) {
    napplyGamma_video(leds[i], GAMA_FITA);
  }

  FastLED.show();
}

// --------------------------- publicação de estado --------------------------

String jsonEstado() {
  String j = "{";
  j += "\"ligado\":";   j += ligada ? "true" : "false";
  j += ",\"cor\":\"";   j += corParaHex(cor); j += "\"";
  j += ",\"brilho\":";  j += brilho;
  j += ",\"efeito\":\""; j += efeito; j += "\"";
  j += "}";
  return j;
}

void publicarEstado() {
  if (!mqtt.connected()) return;
  mqtt.publish(topEstado.c_str(), jsonEstado().c_str(), true);
  ultimoEstado = millis();
}

void salvar() {
  memoria.putBool("ligada", ligada);
  memoria.putUChar("brilho", brilho);
  memoria.putUInt("cor", ((uint32_t)cor.r << 16) | ((uint32_t)cor.g << 8) | cor.b);
  memoria.putString("efeito", efeito);
}

void avisarAlexa() {
  if (!SinricPro.isConnected()) return;
  SinricProLight& luz = SinricPro[cfg.sinricDevice.c_str()];
  luz.sendPowerStateEvent(ligada);
  if (ligada) {
    luz.sendBrightnessEvent(brilho);
    luz.sendColorEvent(cor.r, cor.g, cor.b);
  }
}

void aplicar(const char* origem, bool avisar = true) {
  renderizar();
  salvar();
  publicarEstado();
  telemetriaPendente = true;
  if (avisar) avisarAlexa();

  Serial.printf("[%s] %s | cor %s | brilho %d%% | efeito %s\n",
                origem, ligada ? "LIGADA" : "APAGADA",
                corParaHex(cor).c_str(), brilho, efeito.c_str());
}

// ------------------------------- Alexa -------------------------------------

bool aoLigarDesligar(const String& id, bool& estado) {
  ligada = estado;
  aplicar("alexa", false);
  return true;
}

bool aoMudarBrilho(const String& id, int& valor) {
  brilho = constrain(valor, 0, 100);
  if (brilho > 0) ligada = true;
  aplicar("alexa", false);
  return true;
}

bool aoAjustarBrilho(const String& id, int& delta) {
  brilho = constrain((int)brilho + delta, 0, 100);
  delta = brilho;
  aplicar("alexa", false);
  return true;
}

bool aoMudarCor(const String& id, byte& r, byte& g, byte& b) {
  cor = CRGB(r, g, b);
  ligada = true;
  // Cor pedida por voz sobre um efeito animado confunde: volta para sólido.
  if (efeito == "arco-iris" || efeito == "fogo") efeito = "solido";
  aplicar("alexa", false);
  return true;
}

/**
 * Converte temperatura de cor em RGB, aproximação de Tanner Helland.
 *
 * A Alexa manda Kelvin quando você pede "branco quente" ou "luz fria". Sem
 * isto, o device anuncia a capacidade e falha ao ser usado.
 */
CRGB kelvinParaRgb(int kelvin) {
  float t = constrain(kelvin, 1000, 40000) / 100.0f;
  float r, g, b;

  if (t <= 66) {
    r = 255;
    g = 99.4708025861f * log(t) - 161.1195681661f;
    b = (t <= 19) ? 0 : 138.5177312231f * log(t - 10) - 305.0447927307f;
  } else {
    r = 329.698727446f * pow(t - 60, -0.1332047592f);
    g = 288.1221695283f * pow(t - 60, -0.0755148492f);
    b = 255;
  }

  return CRGB(constrain((int)r, 0, 255), constrain((int)g, 0, 255), constrain((int)b, 0, 255));
}

bool aoMudarTemperatura(const String& id, int& kelvin) {
  cor = kelvinParaRgb(kelvin);
  ligada = true;
  if (efeito == "arco-iris" || efeito == "fogo") efeito = "solido";
  Serial.printf("[alexa] temperatura %d K\n", kelvin);
  aplicar("alexa", false);
  return true;
}

// ------------------------------- MQTT --------------------------------------

/** Lê um campo de string simples do JSON sem carregar um parser inteiro. */
bool extrair(const String& json, const char* chave, String& saida) {
  String alvo = String("\"") + chave + "\"";
  int i = json.indexOf(alvo);
  if (i < 0) return false;
  i = json.indexOf(':', i);
  if (i < 0) return false;
  int ini = json.indexOf('"', i);
  int fim = (ini >= 0) ? json.indexOf('"', ini + 1) : -1;
  if (ini < 0 || fim < 0) return false;
  saida = json.substring(ini + 1, fim);
  return true;
}

bool extrairNumero(const String& json, const char* chave, int& saida) {
  String alvo = String("\"") + chave + "\"";
  int i = json.indexOf(alvo);
  if (i < 0) return false;
  i = json.indexOf(':', i);
  if (i < 0) return false;
  saida = json.substring(i + 1).toInt();
  return true;
}

void aoReceberMqtt(char* topico, byte* carga, unsigned int tamanho) {
  String texto;
  texto.reserve(tamanho);
  for (unsigned int i = 0; i < tamanho; i++) texto += (char)carga[i];
  texto.trim();

  Serial.printf("[mqtt] %s <- %s\n", topico, texto.c_str());

  // Comandos simples continuam funcionando como no firmware do relé.
  String simples = texto;
  simples.toLowerCase();
  if (simples == "ligar" || simples == "on") {
    ligada = true; aplicar("mqtt"); return;
  }
  if (simples == "desligar" || simples == "off") {
    ligada = false; aplicar("mqtt"); return;
  }
  if (simples == "alternar" || simples == "toggle") {
    ligada = !ligada; aplicar("mqtt"); return;
  }
  if (simples == "estado") { publicarEstado(); return; }

  // Varredura e releitura de configuração chegam por MQTT porque MQTT chega em
  // milissegundos. Esperar o ciclo de um minuto do cfgBuscar faria o painel
  // parecer travado justo no momento em que a pessoa está olhando para ele.
  if (simples == "escanear" || texto.indexOf("\"acao\":\"escanear\"") >= 0) {
    cfgPedirVarredura();
    return;
  }
  if (simples == "reler-config" || texto.indexOf("\"acao\":\"reler-config\"") >= 0) {
    // Zera o relógio da busca: a próxima volta do laço já consulta o banco.
    ultimaBuscaConfig = 0;
    return;
  }

  // Comando estruturado: {"ligado":true,"cor":"#FF0000","brilho":60,"efeito":"onda"}
  if (!texto.startsWith("{")) return;

  String s;
  int n;
  bool mudou = false;

  if (extrair(texto, "cor", s))    { cor = hexParaCor(s); ligada = true; mudou = true; }
  if (extrair(texto, "efeito", s)) { efeito = s; mudou = true; }
  if (extrairNumero(texto, "brilho", n)) { brilho = constrain(n, 0, 100); mudou = true; }
  if (texto.indexOf("\"ligado\":true") >= 0)  { ligada = true;  mudou = true; }
  if (texto.indexOf("\"ligado\":false") >= 0) { ligada = false; mudou = true; }

  if (mudou) aplicar("mqtt");
}

bool conectarMqtt() {
  if (mqtt.connected()) return true;
  if (millis() - ultimaTentativaMqtt < 5000) return false;
  ultimaTentativaMqtt = millis();

  String idCliente = String("esp32-rgb-") + String((uint32_t)ESP.getEfuseMac(), HEX);

  bool ok = mqtt.connect(idCliente.c_str(), cfg.mqttUsuario.c_str(), cfg.mqttSenha.c_str(),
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

String chamarRpc(const char* funcao, const String& corpo) {
  if (WiFi.status() != WL_CONNECTED) return "";

  WiFiClientSecure cliente;
  cliente.setInsecure();
  cliente.setTimeout(8);

  HTTPClient http;
  if (!http.begin(cliente, String(SUPABASE_URL) + "/rest/v1/rpc/" + funcao)) return "";

  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", SUPABASE_ANON);
  http.addHeader("Authorization", String("Bearer ") + SUPABASE_ANON);

  String resposta;
  int codigo = http.POST(corpo);
  if (codigo > 0) {
    resposta = http.getString();
    Serial.printf("[supabase] %s -> HTTP %d\n", funcao, codigo);
  } else {
    Serial.printf("[supabase] %s falhou: %s\n", funcao, http.errorToString(codigo).c_str());
  }
  http.end();
  return resposta;
}

/**
 * Rede de segurança da agenda.
 *
 * O comando agendado chega por MQTT, que é rápido mas não garante entrega: uma
 * assinatura caída sem a placa perceber faz a mensagem se perder em silêncio.
 * Aqui a placa pergunta se ficou algo para trás, junto da telemetria.
 */
void buscarPendente() {
  String r = chamarRpc("buscar_comando_pendente",
                       String("{\"p_token\":\"") + DEVICE_TOKEN + "\"}");
  r.trim();
  if (r.length() < 3 || r == "null") return;

  Serial.printf("[agenda] pendente: %s\n", r.c_str());
  // O Postgres formata o JSON com espaços. Tirá-los deixa a comparação
  // independente de como o servidor resolveu imprimir.
  r.replace(" ", "");

  String s;
  int n;
  bool mudou = false;
  if (extrair(r, "cor", s))            { cor = hexParaCor(s); mudou = true; }
  if (extrair(r, "efeito", s))         { efeito = s; mudou = true; }
  if (extrairNumero(r, "brilho", n))   { brilho = constrain(n, 0, 100); mudou = true; }
  if (r.indexOf("\"ligado\":true") >= 0)  { ligada = true;  mudou = true; }
  if (r.indexOf("\"ligado\":false") >= 0) { ligada = false; mudou = true; }

  if (mudou) aplicar("agenda");
}

void enviarTelemetria() {
  if (mqtt.connected()) {
    String carga = "{";
    carga += "\"ligado\":";  carga += ligada ? "true" : "false";
    carga += ",\"rssi\":";   carga += WiFi.RSSI();
    carga += ",\"heap\":";   carga += ESP.getFreeHeap();
    carga += ",\"uptime\":"; carga += millis();
    carga += ",\"ip\":\"";   carga += WiFi.localIP().toString(); carga += "\"";
    carga += ",\"cor\":\"";  carga += corParaHex(cor); carga += "\"";
    carga += ",\"brilho\":"; carga += brilho;
    carga += ",\"efeito\":\""; carga += efeito; carga += "\"";
    carga += "}";
    mqtt.publish(topTelemetria.c_str(), carga.c_str(), true);
  }

  String corpo = "{";
  corpo += "\"p_token\":\"";      corpo += DEVICE_TOKEN; corpo += "\"";
  corpo += ",\"p_ligado\":";      corpo += ligada ? "true" : "false";
  corpo += ",\"p_rssi\":";        corpo += WiFi.RSSI();
  corpo += ",\"p_heap_livre\":";  corpo += ESP.getFreeHeap();
  corpo += ",\"p_uptime_ms\":";   corpo += millis();
  corpo += ",\"p_ip\":\"";        corpo += WiFi.localIP().toString(); corpo += "\"";
  corpo += ",\"p_cor_hex\":\"";   corpo += corParaHex(cor); corpo += "\"";
  corpo += ",\"p_brilho\":";      corpo += brilho;
  corpo += ",\"p_efeito\":\"";    corpo += efeito; corpo += "\"";
  corpo += "}";

  chamarRpc("registrar_telemetria", corpo);
  buscarPendente();
}

void registrarEvento(const char* tipo, const char* mensagem) {
  String corpo = String("{\"p_token\":\"") + DEVICE_TOKEN +
                 "\",\"p_tipo\":\"" + tipo +
                 "\",\"p_mensagem\":\"" + mensagem + "\"}";
  chamarRpc("registrar_evento", corpo);
}

// ------------------------------- Wi-Fi -------------------------------------

/** Uma tentativa de conectar na rede que está valendo agora. */
static bool tentarWifi(uint32_t limiteMs) {
  Serial.printf("Conectando em \"%s\"", cfg.wifiSsid.c_str());
  WiFi.mode(WIFI_STA);
  WiFi.setHostname(HOSTNAME);
  WiFi.setSleep(false);
  WiFi.begin(cfg.wifiSsid.c_str(), cfg.wifiSenha.c_str());

  uint32_t inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < limiteMs) {
    digitalWrite(PINO_LED_STATUS, !digitalRead(PINO_LED_STATUS));
    delay(250);
    Serial.print(".");
  }
  Serial.println();
  return WiFi.status() == WL_CONNECTED;
}

/**
 * Conecta, e se não der, esgota as saídas antes de desistir.
 *
 * São três degraus, do mais barato para o mais caro:
 *
 *  1. tenta a rede que está valendo;
 *  2. se essa rede era nova e não colou, volta à última que funcionou — é o que
 *     impede um SSID digitado errado no painel de transformar a placa em tijolo;
 *  3. se nem isso, abre o portal e deixa a pessoa digitar a rede na mão. É o
 *     único degrau que funciona quando o roteador mudou e a placa não tem mais
 *     como perguntar nada a ninguém.
 *
 * Reiniciar só acontece depois que os três falharam, e aí é para tentar de novo
 * daqui a pouco: roteador demora a subir depois de queda de luz, e desistir
 * para sempre seria pior que insistir.
 */
void conectarWiFi() {
  if (tentarWifi(30000)) {
    // Conectou: esta rede está aprovada e vira o ponto de retorno.
    cfgWifiAprovado();
    cfgGuardarWifiBom(cfg.wifiSsid, cfg.wifiSenha);
    cfgLimparRecusa();
    digitalWrite(PINO_LED_STATUS, HIGH);
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
    return;
  }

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

  Serial.println("Nenhuma rede conhecida. Abrindo o portal.");
  if (portalAbrir(HOSTNAME, SENHA_PORTAL)) {
    delay(500);
    ESP.restart();
  }

  Serial.println("Portal encerrado sem rede nova. Reiniciando para tentar de novo.");
  delay(2000);
  ESP.restart();
}

// ---------------------------------------------------------------------------

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n\n=== Fita endereçável: cor, brilho e efeitos ===");

  pinMode(PINO_LED_STATUS, OUTPUT);
  digitalWrite(PINO_LED_STATUS, LOW);

  cfgIniciar();
  // Esta placa já rodou o firmware do relé, que grava no mesmo espaço da NVS.
  // Sem isto a fita subiria com a configuração dele. Ver config-remota.h.
  cfgGarantirDono("luz-rgb");
  cfg = cfgCarregar(WIFI_SSID, WIFI_PASS,
                    SINRIC_APP_KEY, SINRIC_APP_SECRET, SINRIC_DEVICE_ID,
                    MQTT_HOST, MQTT_PORT, MQTT_USER, MQTT_PASS, MQTT_BASE,
                    PINO_DADOS, false, NUM_LEDS);

  // O pino de dados é parâmetro de template da FastLED, resolvido na
  // compilação: trocá-lo exige regravar, e por isso ele NÃO sai da configuração
  // remota. A contagem de pixels sai, mas presa ao teto que reservou a memória —
  // aceitar um número maior que o array seria escrever fora dele.
  ledsAtivos = constrain(cfg.numLeds, 1, NUM_LEDS);

  FastLED.addLeds<CHIP_FITA, PINO_DADOS, ORDEM_CORES>(leds, NUM_LEDS);

  // Os três LEDs de um pixel não rendem a mesma luz para o mesmo PWM: o verde
  // rende bem mais que o vermelho e o azul. Sem isto, todo branco puxa para o
  // verde e toda cor mista sai deslocada — é a segunda metade do mesmo problema
  // que a gama resolve, e as duas precisam andar juntas.
  FastLED.setCorrection(TypicalLEDStrip);

  FastLED.setMaxPowerInVoltsAndMilliamps(TENSAO_FITA, LIMITE_MILIAMPERES);
  FastLED.clear(true);
  Serial.printf("Fita: %d de %d pixels no GPIO%d, %dV, teto de %d mA\n",
                ledsAtivos, NUM_LEDS, PINO_DADOS, TENSAO_FITA, LIMITE_MILIAMPERES);
  Serial.printf("Config versao %d\n", cfg.versao);

  memoria.begin("luz", false);
  ligada = memoria.getBool("ligada", false);
  brilho = memoria.getUChar("brilho", 80);
  uint32_t salva = memoria.getUInt("cor", 0xFFB74D);
  cor = CRGB((salva >> 16) & 0xFF, (salva >> 8) & 0xFF, salva & 0xFF);
  efeito = memoria.getString("efeito", "solido");
  renderizar();

  topComando    = cfg.mqttBase + "/comando";
  topEstado     = cfg.mqttBase + "/estado";
  topTelemetria = cfg.mqttBase + "/telemetria";
  topPresenca   = cfg.mqttBase + "/online";

  conectarWiFi();

  ArduinoOTA.setHostname(HOSTNAME);
  ArduinoOTA.setPassword(SENHA_OTA);
  ArduinoOTA.begin();

  mqtt.setServer(cfg.mqttHost.c_str(), cfg.mqttPorta);
  mqtt.setCallback(aoReceberMqtt);
  mqtt.setBufferSize(512);
  mqtt.setKeepAlive(30);
  conectarMqtt();

  SinricProLight& luz = SinricPro[SINRIC_DEVICE_ID];
  luz.onPowerState(aoLigarDesligar);
  luz.onBrightness(aoMudarBrilho);
  luz.onAdjustBrightness(aoAjustarBrilho);
  luz.onColor(aoMudarCor);
  luz.onColorTemperature(aoMudarTemperatura);

  SinricPro.onConnected([]() {
    Serial.println("[sinric] conectado a nuvem");
    avisarAlexa();
  });
  SinricPro.onDisconnected([]() { Serial.println("[sinric] desconectado"); });
  SinricPro.begin(cfg.sinricKey.c_str(), cfg.sinricSecret.c_str());

  registrarEvento("conexao", "Firmware WS2812B iniciado.");
  // Diz ao painel qual versão está de fato rodando. Sem isto ele mostraria
  // "salva" para uma configuração que a placa pode ter recusado e desfeito.
  cfgConfirmar(SUPABASE_URL, SUPABASE_ANON, DEVICE_TOKEN, cfg.versao);
  enviarTelemetria();

  Serial.println("Pronto.\n");
}

void loop() {
  SinricPro.handle();
  ArduinoOTA.handle();
  if (conectarMqtt()) mqtt.loop();

  if (WiFi.status() != WL_CONNECTED) {
    digitalWrite(PINO_LED_STATUS, LOW);
    Serial.println("Wi-Fi caiu. Reconectando...");
    WiFi.disconnect();
    conectarWiFi();
  }

  // Animação: só redesenha quando o efeito muda com o tempo. No sólido, a fita
  // já está pintada e ficar chamando show() só gasta CPU.
  static uint32_t ultimoQuadro = 0;
  if (ligada && efeito != "solido" && millis() - ultimoQuadro >= 1000 / FPS) {
    ultimoQuadro = millis();
    passo++;
    renderizar();
  }

  uint32_t agora = millis();

  // Mudou alguma coisa: avisa o banco assim que o espaçamento permitir.
  if (telemetriaPendente && agora - ultimoEnvioForcado >= ESPACO_MINIMO_ENVIO_MS) {
    telemetriaPendente = false;
    ultimoEnvioForcado = agora;
    ultimaTelemetria = agora;
    enviarTelemetria();
  }

  // Fora do callback do MQTT: enviar por HTTPS de dentro dele estoura a pilha.
  cfgVarreduraPronta(SUPABASE_URL, SUPABASE_ANON, DEVICE_TOKEN);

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
  if (agora - ultimoEstado >= INTERVALO_ESTADO_MS) {
    publicarEstado();
  }
}
