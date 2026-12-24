#pragma once
// ---------------------------------------------------------------------------
// A camada que faz a AlexaIotBase não depender de qual placa está embaixo.
//
// Até aqui a base só existia para ESP32 e ESP8266, e isso não era desenho: era
// o que estava na gaveta. Quando chegou um Arduino UNO R4 WiFi ficou claro que
// metade da base não é sobre a placa — Wi-Fi com reconexão, MQTT com last will,
// telemetria no Supabase — e a outra metade é chamada direta de API da
// Espressif espalhada no meio: `ESP.restart()`, `ESP.getFreeHeap()`,
// `WiFi.macAddress()` devolvendo String, `Serial.printf`, `HTTPClient`.
//
// Este arquivo é a lista dessas chamadas, e só delas. Cada placa nova é um
// bloco aqui; a base e os sketches não mudam. O teste de que a separação está
// certa é este: se você precisar abrir a AlexaIotBase.h para acrescentar uma
// placa, a separação está errada.
//
// O que uma placa precisa ter para entrar:
//
//   PLACA_NOME          texto que aparece no banner do boot
//   PLACA_ARQUITETURA   o que o arduino-cli chama de arquitetura
//   placaLog            printf, exista ou não printf no Serial dela
//   placaReiniciar      reset por software
//   placaMemoriaLivre   RAM livre em bytes
//   placaMac            MAC sem os dois-pontos, para montar o id do MQTT
//   placaDefinirNome    hostname no DHCP
//   placaPostJson       POST HTTPS devolvendo o código, e só o código
//   PLACA_TEM_OTA       se dá para gravar pela rede com o espota.py
//   PLACA_TEM_SINRIC    se a SinricPro compila para ela (voz direta na placa)
//   PLACA_TEM_HTTPCLIENT  se o core traz HTTPClient, ou se o POST é na mão
//
// Sobre as duas últimas: elas não são opinião, são o que a biblioteca de
// terceiros suporta. A SinricPro declara `architectures=esp8266,esp32,rp2040`
// no library.properties dela, e o ArduinoOTA acompanha o core do ESP. Numa
// placa sem elas o aparelho continua inteiro pelo painel e pelo aplicativo,
// porque o caminho de comando é o MQTT — o que se perde é o "Alexa, ligue" sem
// ponte, e a gravação sem cabo. O sketch precisa saber disso em tempo de
// compilação para não tentar.
// ---------------------------------------------------------------------------

#include <Arduino.h>
#include <stdarg.h>

// ===========================================================================
// ESP8266
// ===========================================================================
#if defined(ESP8266)

  #include <ESP8266WiFi.h>
  #include <ESP8266HTTPClient.h>
  #include <WiFiClientSecure.h>
  #include <ArduinoOTA.h>

  #define PLACA_NOME        "ESP8266"
  #define PLACA_ARQUITETURA "esp8266"
  #define PLACA_TEM_OTA        1
  #define PLACA_TEM_SINRIC     1
  #define PLACA_TEM_HTTPCLIENT 1

  inline void     placaReiniciar()                  { ESP.restart(); }
  inline uint32_t placaMemoriaLivre()               { return ESP.getFreeHeap(); }
  inline void     placaDefinirNome(const char *n)   { WiFi.hostname(n); }
  inline String   placaMac()                        { String m = WiFi.macAddress(); m.replace(":", ""); return m; }

// ===========================================================================
// ESP32 — inclui S2, S3, C3 e a ESP32-CAM
// ===========================================================================
#elif defined(ESP32)

  #include <WiFi.h>
  #include <HTTPClient.h>
  #include <WiFiClientSecure.h>
  #include <ArduinoOTA.h>

  #define PLACA_NOME        "ESP32"
  #define PLACA_ARQUITETURA "esp32"
  #define PLACA_TEM_OTA        1
  #define PLACA_TEM_SINRIC     1
  #define PLACA_TEM_HTTPCLIENT 1

  inline void     placaReiniciar()                  { ESP.restart(); }
  inline uint32_t placaMemoriaLivre()               { return ESP.getFreeHeap(); }
  inline void     placaDefinirNome(const char *n)   { WiFi.setHostname(n); }
  inline String   placaMac()                        { String m = WiFi.macAddress(); m.replace(":", ""); return m; }

// ===========================================================================
// Arduino UNO R4 WiFi — Renesas RA4M1 com um ESP32-S3 fazendo o rádio
// ===========================================================================
//
// A placa é dois chips. O sketch roda no RA4M1 (Cortex-M0+, 32 KB de RAM), e
// tudo que é rede vai por comando serial para o ESP32-S3 ao lado, que roda um
// firmware fechado da Arduino. Daí as diferenças que importam aqui:
//
//  - `Serial.printf` não existe. O Print do ArduinoCore-API não tem printf, e
//    isso não é esquecimento: em 32 KB de RAM, arrastar o printf do newlib para
//    dentro do binário custa caro. A base usa `placaLog`, que monta a linha num
//    buffer de pilha e imprime.
//  - Não há `ESP.getFreeHeap()`. O que dá para medir com honestidade é a folga
//    entre o topo do heap e a pilha, que é o número que interessa mesmo.
//  - O TLS é do ESP32-S3, com a raiz de confiança dentro do firmware dele.
//    Não há `setInsecure()` nem cadeia para carregar — e não faz falta.
//  - O ArduinoOTA do Espressif não existe. A placa tem a biblioteca OTAUpdate,
//    que é outro desenho (a placa baixa o binário de uma URL, não recebe do
//    espota.py). Gravar o R4 é por cabo, e `PLACA_TEM_OTA` diz isso ao sketch.
//
#elif defined(ARDUINO_UNOWIFIR4) || defined(ARDUINO_ARCH_RENESAS_UNO) || defined(ARDUINO_ARCH_RENESAS)

  #include <WiFiS3.h>

  #define PLACA_NOME        "Arduino UNO R4 WiFi"
  #define PLACA_ARQUITETURA "renesas_uno"
  #define PLACA_TEM_OTA        0
  #define PLACA_TEM_SINRIC     0
  #define PLACA_TEM_HTTPCLIENT 0

  inline void placaReiniciar() { NVIC_SystemReset(); }

  // `sbrk(0)` devolve onde o heap termina agora; o endereço de uma variável
  // local fica na pilha, que cresce de cima para baixo. A distância entre os
  // dois é o que ainda dá para alocar antes de as duas se encontrarem — que é
  // a falha que derruba placa pequena, e ela não avisa antes de acontecer.
  extern "C" char *sbrk(int incr);
  inline uint32_t placaMemoriaLivre() {
    char topoDaPilha;
    return (uint32_t)(&topoDaPilha - (char *)sbrk(0));
  }

  inline void placaDefinirNome(const char *n) { WiFi.setHostname(n); }

  inline String placaMac() {
    uint8_t mac[6] = {0};
    WiFi.macAddress(mac);
    char texto[13];
    snprintf(texto, sizeof(texto), "%02X%02X%02X%02X%02X%02X",
             mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
    return String(texto);
  }

#else
  #error "Placa sem suporte na AlexaIotBase. Acrescente um bloco em placas.h — ela precisa de Wi-Fi."
#endif

// ===========================================================================
// Log
// ===========================================================================
//
// Uma função só, em vez de `Serial.printf` direto, porque nem toda placa tem
// printf no Serial. O buffer é de pilha e tem tamanho fixo: linha de log que
// não couber sai cortada, e isso é melhor que uma alocação por mensagem numa
// placa de 32 KB.

inline void placaLog(const char *formato, ...) {
  char linha[192];
  va_list argumentos;
  va_start(argumentos, formato);
  vsnprintf(linha, sizeof(linha), formato, argumentos);
  va_end(argumentos);
  Serial.print(linha);
}

// ===========================================================================
// POST em HTTPS
// ===========================================================================
//
// Devolve o código HTTP, ou um negativo se nem chegou a haver resposta. Só o
// código: a telemetria não lê o corpo, e guardar a resposta inteira numa placa
// de 32 KB seria pedir para faltar RAM justamente quando a rede está ruim.

#if PLACA_TEM_HTTPCLIENT

inline int placaPostJson(const String &url, const char *chaveApi, const String &corpo) {
  WiFiClientSecure cliente;
  // Sem cadeia de certificados na flash: quem autentica aqui é o token do
  // aparelho, e guardar a raiz da Let's Encrypt significaria voltar de carro na
  // placa toda vez que ela rodar. O dado que sobe é temperatura e RSSI.
  cliente.setInsecure();

  HTTPClient http;
  if (!http.begin(cliente, url)) return -1;

  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", chaveApi);
  http.addHeader("Authorization", String("Bearer ") + chaveApi);

  int codigo = http.POST(corpo);
  http.end();
  return codigo;
}

#else  // sem HTTPClient: o pedido é escrito à mão sobre o cliente TLS da placa

inline int placaPostJson(const String &url, const char *chaveApi, const String &corpo) {
  // "https://projeto.supabase.co/rest/v1/rpc/x" -> host e caminho.
  int inicio = url.indexOf("://");
  if (inicio < 0) return -1;
  inicio += 3;
  int barra = url.indexOf('/', inicio);
  String host = barra < 0 ? url.substring(inicio) : url.substring(inicio, barra);
  String caminho = barra < 0 ? "/" : url.substring(barra);

  WiFiSSLClient cliente;
  cliente.setTimeout(8000);
  // A raiz de confiança mora no firmware do ESP32-S3 da própria placa, e é ele
  // quem valida. Não há o que carregar aqui, nem como desligar a validação.
  if (!cliente.connect(host.c_str(), 443)) return -2;

  cliente.print(F("POST "));      cliente.print(caminho);  cliente.println(F(" HTTP/1.1"));
  cliente.print(F("Host: "));     cliente.println(host);
  cliente.println(F("Content-Type: application/json"));
  cliente.print(F("apikey: "));   cliente.println(chaveApi);
  cliente.print(F("Authorization: Bearer ")); cliente.println(chaveApi);
  cliente.print(F("Content-Length: ")); cliente.println(corpo.length());
  // Sem keep-alive: uma conexão por telemetria, fechada no fim. Manter aberta
  // economizaria o aperto de mão TLS, mas o modem da placa tem poucos sockets e
  // um deles fica com o MQTT.
  cliente.println(F("Connection: close"));
  cliente.println();
  cliente.print(corpo);

  // "HTTP/1.1 200 OK" — o que interessa está entre o primeiro e o segundo
  // espaço, e vem antes de qualquer cabeçalho.
  uint32_t limite = millis() + 10000;
  String primeiraLinha;
  while (cliente.connected() && millis() < limite) {
    if (cliente.available()) {
      primeiraLinha = cliente.readStringUntil('\n');
      break;
    }
    delay(10);
  }
  cliente.stop();

  int espaco = primeiraLinha.indexOf(' ');
  if (espaco < 0) return -3;
  return primeiraLinha.substring(espaco + 1, espaco + 4).toInt();
}

#endif

// ===========================================================================
// OTA
// ===========================================================================
//
// Nas placas que não têm, as duas funções existem e não fazem nada — assim o
// ciclo da base é o mesmo em todas, sem `#if` espalhado pelo meio dela.

#if PLACA_TEM_OTA

inline void placaIniciarOta(const char *nome, const char *senha) {
  ArduinoOTA.setHostname(nome);
  ArduinoOTA.setPassword(senha);
  ArduinoOTA.onStart([]() { Serial.println("[ota] recebendo firmware"); });
  ArduinoOTA.onEnd([]()   { Serial.println("[ota] gravado, reiniciando"); });
  ArduinoOTA.onError([](ota_error_t e) { placaLog("[ota] erro %u\n", e); });
  ArduinoOTA.begin();
}

inline void placaAtenderOta() { ArduinoOTA.handle(); }

#else

inline void placaIniciarOta(const char *, const char *) {
  Serial.println("[ota] esta placa grava por cabo (sem ArduinoOTA)");
}

inline void placaAtenderOta() {}

#endif
