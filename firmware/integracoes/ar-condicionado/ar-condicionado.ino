/**
 * Ar-condicionado por infravermelho.
 *
 * Placas: ESP32 e ESP8266 (a biblioteca chama IRremoteESP8266, mas atende as
 * duas). Arduino Uno não: falta rede.
 *
 * Por que infravermelho e não relé. Relé no cabo de força só liga e desliga, e
 * ainda faz o aparelho voltar na configuração de fábrica a cada corte. Com IR o
 * ESP32 imita o controle remoto: chega a temperatura, modo e velocidade, e o
 * controle original continua funcionando — ninguém fica sem opção quando o
 * Wi-Fi cai.
 *
 * O preço é que IR é mão única: o aparelho não responde. O firmware guarda o que
 * mandou e trata isso como o estado atual. Se alguém usar o controle físico, os
 * dois ficam fora de sincronia até o próximo comando pelo painel. É a mesma
 * limitação de qualquer controle universal de mercado.
 *
 * Ligação (ESP32):
 *
 *   GPIO 4 -> base do transistor por um resistor de 1k
 *   LED IR: anodo no 5V através de resistor de 47 ohm, catodo no coletor
 *   emissor do transistor -> GND
 *
 * O LED direto no GPIO acende, mas o alcance fica em meio metro e o pino sai
 * fora da faixa segura de corrente. Com um 2N2222 ou BC337 dá para atravessar a
 * sala. Aponte para o receptor do aparelho, ou rebata na parede em frente.
 *
 * Descobrir o protocolo do seu aparelho: grave firmware/integracoes/ar-descobrir
 * numa placa com um receptor TSOP e aperte os botões do controle original. Ele
 * imprime o nome do protocolo para colocar em PROTOCOLO_DO_AR aqui embaixo.
 *
 * Na Alexa: device do tipo "Window AC Unit" no Sinric Pro. Aceita "ligar",
 * "colocar em 22 graus" e "modo frio".
 *
 * Bibliotecas: IRremoteESP8266, SinricPro.
 */

#define APARELHO "ar-condicionado"

#include "secrets.h"
#include <AlexaIotBase.h>

#include <IRremoteESP8266.h>
#include <IRsend.h>
#include <IRac.h>
#include <SinricPro.h>
#include <SinricProWindowAC.h>

// ----------------------------------------------------------------- ajustes

#define PINO_IR 4

// Troque pelo protocolo do seu aparelho. A lista completa está em
// IRremoteESP8266.h; no Brasil, COOLIX cobre boa parte dos Midea, Consul,
// Springer e Carrier, e GREE cobre os Gree e Electrolux mais novos.
#define PROTOCOLO_DO_AR decode_type_t::COOLIX

// Alguns protocolos têm variações de modelo. 1 é o padrão e serve na maioria.
#define MODELO_DO_AR 1

#define TEMP_MINIMA 16
#define TEMP_MAXIMA 30

// ------------------------------------------------------------------ estado

IRac ar(PINO_IR);

bool ligado = false;
float temperaturaAlvo = 24.0f;
String modo = "COOL";       // COOL, HEAT, AUTO
int velocidade = 0;         // 0 = automática, 1 a 4

// ------------------------------------------------------------------- ações

stdAc::opmode_t modoDoTexto(const String &m) {
  if (m == "HEAT") return stdAc::opmode_t::kHeat;
  if (m == "AUTO") return stdAc::opmode_t::kAuto;
  return stdAc::opmode_t::kCool;
}

stdAc::fanspeed_t velocidadeDoNumero(int v) {
  switch (v) {
    case 1: return stdAc::fanspeed_t::kMin;
    case 2: return stdAc::fanspeed_t::kMedium;
    case 3: return stdAc::fanspeed_t::kHigh;
    case 4: return stdAc::fanspeed_t::kMax;
    default: return stdAc::fanspeed_t::kAuto;
  }
}

/**
 * Manda o estado inteiro por infravermelho.
 *
 * Controle de ar não envia "aumente um grau": ele transmite a configuração
 * completa a cada toque, e o aparelho aceita o pacote todo. Por isso qualquer
 * mudança aqui reenvia tudo.
 */
void transmitir(const char *origem) {
  ar.next.protocol = PROTOCOLO_DO_AR;
  ar.next.model = MODELO_DO_AR;
  ar.next.power = ligado;
  ar.next.mode = modoDoTexto(modo);
  ar.next.degrees = temperaturaAlvo;
  ar.next.celsius = true;
  ar.next.fanspeed = velocidadeDoNumero(velocidade);
  ar.next.swingv = stdAc::swingv_t::kOff;
  ar.next.swingh = stdAc::swingh_t::kOff;
  ar.next.light = true;
  ar.next.beep = false;
  ar.next.econo = false;
  ar.next.filter = false;
  ar.next.turbo = false;
  ar.next.quiet = false;
  ar.next.clean = false;
  ar.next.sleep = -1;
  ar.next.clock = -1;

  ar.sendAc();

  Serial.printf("[ar] %s %.0f C modo %s vel %d (por %s)\n",
                ligado ? "ligado" : "desligado", temperaturaAlvo,
                modo.c_str(), velocidade, origem);

  basePublicar("estado", String("{\"ligado\":") + (ligado ? "true" : "false") +
                             ",\"temperatura\":" + String(temperaturaAlvo, 0) +
                             ",\"modo\":\"" + modo + "\"" +
                             ",\"velocidade\":" + String(velocidade) +
                             ",\"origem\":\"" + origem + "\"}");
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_ligado\":") + (ligado ? "true" : "false") +
         ",\"p_temperatura_alvo\":" + String(temperaturaAlvo, 0) +
         ",\"p_modo\":\"" + modo + "\"" +
         ",\"p_velocidade\":" + String(velocidade);
}

void aoReceberComando(const String &topico, const String &carga) {
  bool mudou = false;

  if (carga.indexOf("ligar") >= 0) { ligado = true; mudou = true; }
  if (carga.indexOf("desligar") >= 0) { ligado = false; mudou = true; }

  int posTemp = carga.indexOf("\"temperatura\":");
  if (posTemp >= 0) {
    float t = carga.substring(posTemp + 14).toFloat();
    if (t >= TEMP_MINIMA && t <= TEMP_MAXIMA) { temperaturaAlvo = t; mudou = true; }
  }

  int posModo = carga.indexOf("\"modo\":\"");
  if (posModo >= 0) {
    modo = carga.substring(posModo + 8, carga.indexOf("\"", posModo + 8));
    mudou = true;
  }

  int posVel = carga.indexOf("\"velocidade\":");
  if (posVel >= 0) {
    int v = carga.substring(posVel + 13).toInt();
    if (v >= 0 && v <= 4) { velocidade = v; mudou = true; }
  }

  if (mudou) transmitir("painel");
}

// ------------------------------------------------------------ pela Alexa

bool aoLigarDesligar(const String &id, bool &estado) {
  ligado = estado;
  transmitir("alexa");
  return true;
}

bool aoDefinirTemperatura(const String &id, float &alvo) {
  if (alvo < TEMP_MINIMA) alvo = TEMP_MINIMA;
  if (alvo > TEMP_MAXIMA) alvo = TEMP_MAXIMA;
  temperaturaAlvo = alvo;
  // "Alexa, coloque o ar em 22" com o aparelho desligado só faz sentido se ele
  // ligar junto — é o que qualquer pessoa espera ao dizer isso.
  if (!ligado) ligado = true;
  transmitir("alexa");
  return true;
}

bool aoAjustarTemperatura(const String &id, float &delta) {
  temperaturaAlvo += delta;
  if (temperaturaAlvo < TEMP_MINIMA) temperaturaAlvo = TEMP_MINIMA;
  if (temperaturaAlvo > TEMP_MAXIMA) temperaturaAlvo = TEMP_MAXIMA;
  delta = temperaturaAlvo;
  transmitir("alexa");
  return true;
}

bool aoDefinirModo(const String &id, String &novoModo) {
  modo = novoModo;
  transmitir("alexa");
  return true;
}

// A capacidade de faixa usa ponteiro de função, e não std::function: por isso
// esta fica solta em vez de lambda com captura.
bool aoDefinirVelocidade(const String &id, int &valor) {
  if (valor < 0) valor = 0;
  if (valor > 4) valor = 4;
  velocidade = valor;
  transmitir("alexa");
  return true;
}

// -------------------------------------------------------------------- ciclo

void setup() {
  // O IRac monta o objeto do protocolo certo a cada envio e chama o begin dele
  // lá dentro — aqui só cabe deixar o estado inicial coerente.
  IRac::initState(&ar.next);
  ar.next.protocol = PROTOCOLO_DO_AR;

  baseIniciar();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProWindowAC &aparelho = SinricPro[SINRIC_DEVICE_ID];
    aparelho.onPowerState(aoLigarDesligar);
    aparelho.onTargetTemperature(aoDefinirTemperatura);
    aparelho.onAdjustTargetTemperature(aoAjustarTemperatura);
    aparelho.onThermostatMode(aoDefinirModo);
    aparelho.onRangeValue(aoDefinirVelocidade);
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();
}
