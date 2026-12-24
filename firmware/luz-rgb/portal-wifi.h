#pragma once

// ---------------------------------------------------------------------------
// Portal de emergência: quando não existe rede, a placa vira a rede.
//
// A configuração remota (config-remota.h) resolve a troca planejada: você
// cadastra a rede nova no painel enquanto a placa ainda alcança o banco, ela
// pega e migra. O que ela não resolve é o caso oposto, que é o comum na vida
// real — o roteador foi trocado, ou a casa mudou, e a placa acordou num lugar
// onde nenhuma rede conhecida existe.
//
// Aí não há saída pela nuvem: sem Wi-Fi ela não fala com o banco, e sem o banco
// não descobre a rede nova. É a mordida da cobra no próprio rabo, e até aqui só
// o cabo resolvia.
//
// Este arquivo abre um Wi-Fi próprio na placa. Você conecta pelo celular,
// escolhe a rede numa lista que ela mesma varreu e digita a senha. O que for
// digitado vai para o MESMO lugar da NVS que a configuração remota escreve, com
// a MESMA marca de "em teste" — então o retorno automático ao último Wi-Fi bom
// continua valendo se a senha estiver errada.
//
// Depende de cfgNvs, declarado em config-remota.h. Inclua aquele antes deste.
// ---------------------------------------------------------------------------

#include <WiFi.h>
#include <WebServer.h>
#include <DNSServer.h>

/** Quanto o portal fica de pé antes de desistir e tentar a rede de novo. */
#define PORTAL_TIMEOUT_MS 300000UL

static WebServer portalHttp(80);
static DNSServer portalDns;
static bool portalGravou = false;

/**
 * Nome do Wi-Fi que a placa abre.
 *
 * O sufixo vem do MAC porque duas placas do projeto podem estar na mesma
 * bancada, e duas redes com nome idêntico deixariam você configurando a errada
 * sem perceber.
 */
static String portalNome(const char* prefixo) {
  uint8_t mac[6];
  WiFi.macAddress(mac);
  char sufixo[8];
  snprintf(sufixo, sizeof(sufixo), "%02X%02X", mac[4], mac[5]);
  return String(prefixo) + "-" + sufixo;
}

/** Escapa o que vai para dentro do HTML. SSID alheio é texto de terceiro. */
static String portalEscapar(const String& bruto) {
  String s;
  s.reserve(bruto.length() + 8);
  for (size_t i = 0; i < bruto.length(); i++) {
    char c = bruto[i];
    if (c == '&') s += "&amp;";
    else if (c == '<') s += "&lt;";
    else if (c == '>') s += "&gt;";
    else if (c == '"') s += "&quot;";
    else s += c;
  }
  return s;
}

static String portalBarraSinal(int rssi) {
  if (rssi >= -55) return "forte";
  if (rssi >= -67) return "bom";
  if (rssi >= -78) return "fraco";
  return "muito fraco";
}

/**
 * A página é escrita em pedaços e enviada em bloco.
 *
 * Montar tudo numa String só chegou a estourar a heap com muitas redes na
 * varredura, e a placa reiniciava no meio do portal — justo o momento em que
 * ela não pode falhar.
 */
static void portalPaginaInicial() {
  int achadas = WiFi.scanNetworks();

  String p;
  p.reserve(2048);
  p += F("<!doctype html><meta charset=utf-8>"
         "<meta name=viewport content='width=device-width,initial-scale=1'>"
         "<title>Configurar Wi-Fi</title><style>"
         "body{font-family:system-ui,sans-serif;background:#14140f;color:#f2efe6;"
         "margin:0;padding:24px;line-height:1.5}"
         ".c{max-width:420px;margin:0 auto}"
         "h1{font-size:20px;margin:0 0 4px}"
         "p.s{color:#a8a396;font-size:14px;margin:0 0 20px}"
         "label{display:block;font-size:13px;color:#a8a396;margin:16px 0 6px}"
         "select,input{width:100%;box-sizing:border-box;padding:11px;border-radius:8px;"
         "border:1px solid #3a382f;background:#1d1d16;color:#f2efe6;font-size:16px}"
         "button{width:100%;margin-top:22px;padding:13px;border:0;border-radius:8px;"
         "background:#e8a33d;color:#14140f;font-size:16px;font-weight:600}"
         "</style><div class=c><h1>Configurar Wi-Fi</h1>"
         "<p class=s>A placa nao encontrou nenhuma rede conhecida. Escolha a rede "
         "e digite a senha; ela reinicia e entra nela.</p>"
         "<form method=POST action=/salvar><label>Rede</label><select name=ssid>");

  if (achadas <= 0) {
    p += F("<option value=''>nenhuma rede encontrada</option>");
  } else {
    for (int i = 0; i < achadas && i < 20; i++) {
      String nome = portalEscapar(WiFi.SSID(i));
      if (nome.length() == 0) continue;
      p += "<option value=\"" + nome + "\">" + nome + " (" +
           portalBarraSinal(WiFi.RSSI(i)) + ")</option>";
    }
  }

  p += F("</select><label>Senha</label>"
         "<input name=senha type=password autocomplete=off placeholder='senha da rede'>"
         "<button type=submit>Salvar e reiniciar</button></form></div>");

  portalHttp.send(200, "text/html; charset=utf-8", p);
  WiFi.scanDelete();
}

/**
 * Grava e reinicia.
 *
 * Escreve nas mesmas chaves que cfgBuscar usa, e liga "wtestando": se a senha
 * estiver errada, o arranque devolve a placa ao último Wi-Fi que funcionou em
 * vez de deixá-la presa aqui de novo.
 */
static void portalSalvar() {
  String ssid = portalHttp.arg("ssid");
  String senha = portalHttp.arg("senha");

  if (ssid.length() == 0) {
    portalHttp.send(400, "text/html; charset=utf-8",
                    F("<meta charset=utf-8><p>Escolha uma rede. "
                      "<a href=/>Voltar</a></p>"));
    return;
  }

  cfgNvs.putString("wssid", ssid);
  cfgNvs.putString("wpass", senha);
  cfgNvs.putBool("wtestando", true);
  // Portal é decisão humana e recente: vale mais que a recusa antiga, senão a
  // placa ignoraria justamente a correção que a pessoa acabou de digitar.
  cfgNvs.putBool("recusada", false);

  Serial.printf("[portal] rede \"%s\" gravada, reiniciando\n", ssid.c_str());

  String p = F("<!doctype html><meta charset=utf-8>"
               "<meta name=viewport content='width=device-width,initial-scale=1'>"
               "<style>body{font-family:system-ui,sans-serif;background:#14140f;"
               "color:#f2efe6;padding:24px;line-height:1.5}</style>"
               "<h1>Gravado</h1><p>A placa esta reiniciando para entrar em <b>");
  p += portalEscapar(ssid);
  p += F("</b>.</p><p>Se ela nao aparecer no painel em um minuto, a senha pode "
         "estar errada: ela volta sozinha para a rede anterior e este portal "
         "abre de novo.</p>");

  portalHttp.send(200, "text/html; charset=utf-8", p);
  portalGravou = true;
}

/**
 * Abre o portal e fica nele.
 *
 * Devolve o controle quando alguém salvou uma rede (e aí a placa reinicia) ou
 * quando o tempo acabou — nesse caso quem chamou tenta a rede de novo, porque o
 * roteador pode simplesmente ter demorado a subir depois de uma queda de luz.
 */
static bool portalAbrir(const char* prefixoNome, const char* senhaPortal) {
  portalGravou = false;

  String nome = portalNome(prefixoNome);
  WiFi.mode(WIFI_AP_STA);  // STA junto: sem ele a varredura de redes vem vazia.
  WiFi.softAP(nome.c_str(), senhaPortal);

  IPAddress ip = WiFi.softAPIP();
  portalDns.start(53, "*", ip);

  portalHttp.on("/", HTTP_GET, portalPaginaInicial);
  portalHttp.on("/salvar", HTTP_POST, portalSalvar);
  // Qualquer outro endereço cai na página: é o que faz o celular abrir o portal
  // sozinho ao conectar, em vez de esperar você digitar um IP.
  portalHttp.onNotFound(portalPaginaInicial);
  portalHttp.begin();

  Serial.printf("\n[portal] rede \"%s\" no ar, senha \"%s\"\n", nome.c_str(), senhaPortal);
  Serial.printf("[portal] abra http://%s no celular\n", ip.toString().c_str());

  uint32_t inicio = millis();
  while (!portalGravou && millis() - inicio < PORTAL_TIMEOUT_MS) {
    portalDns.processNextRequest();
    portalHttp.handleClient();
    delay(5);
  }

  if (portalGravou) delay(800);  // tempo de a resposta chegar antes do reinício

  portalHttp.stop();
  portalDns.stop();
  WiFi.softAPdisconnect(true);
  WiFi.mode(WIFI_STA);

  return portalGravou;
}
