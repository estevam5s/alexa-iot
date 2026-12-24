/**
 * Régua de tomadas de quatro canais.
 *
 * Placas: ESP32 e ESP8266.
 *
 * Quatro relés numa placa só, cada um virando uma tomada independente na
 * Alexa. É o jeito mais barato de automatizar quatro aparelhos que já ficam
 * juntos — uma bancada, um rack, um móvel de TV — sem quatro ESP32.
 *
 * O preço é que os quatro canais compartilham um cabo de força e um disjuntor.
 * Some a corrente de tudo antes de montar: quatro relés de 10 A não significam
 * 40 A, significa que o cabo de entrada precisa aguentar a soma, e ele
 * normalmente não aguenta. Régua para eletrônica leve; não para chuveiro,
 * ferro de passar ou forno.
 *
 * Ligação (ESP32):
 *
 *   IN1 -> GPIO 26      VCC -> VIN (5V)
 *   IN2 -> GPIO 25      GND -> GND
 *   IN3 -> GPIO 33
 *   IN4 -> GPIO 32
 *
 * Módulo de 4 canais puxa cerca de 280 mA com tudo ligado. O regulador de 3,3V
 * do ESP32 não dá conta: alimente o módulo pelo 5V, e nunca pelo 3V3.
 *
 * Lado de potência: só a fase de cada tomada passa pelo respectivo relé. O
 * neutro e o terra vão direto. Isso não é preferência de estilo — chavear o
 * neutro deixa o aparelho energizado por dentro enquanto aparenta estar
 * desligado.
 *
 * Na Alexa: QUATRO devices do tipo "Switch" no Sinric Pro, um por canal, com
 * ids diferentes no secrets.h. A conta gratuita permite três devices no total,
 * então uma régua completa já exige plano pago — ou deixe ids em branco e use
 * só o painel.
 *
 * Bibliotecas: SinricPro.
 */

#define APARELHO "regua-tomadas"

#include "secrets.h"
#include <AlexaIotBase.h>

#include <SinricPro.h>
#include <SinricProSwitch.h>

// ----------------------------------------------------------------- ajustes

#define CANAIS 4

const int PINOS[CANAIS] = {26, 25, 33, 32};

// Nomes só para o log e para o payload; quem batiza de verdade é a Alexa.
const char *NOMES[CANAIS] = {"tomada1", "tomada2", "tomada3", "tomada4"};

// Módulo com optoacoplador aciona em nível BAIXO. Se o seu clicar invertido
// (liga sozinho no boot), troque para HIGH — é a diferença entre os dois
// modelos que se acham por aí, e não tem como adivinhar pela foto.
#define NIVEL_LIGADO LOW

// Ligar quatro cargas no mesmo instante soma quatro correntes de partida em
// cima do mesmo cabo. Espaçar em alguns décimos evita o tranco que faz o
// disjuntor cair sem nenhum aparelho estar em falha.
#define ESPACO_ENTRE_CANAIS_MS 300

// ------------------------------------------------------------------ estado

bool ligado[CANAIS] = {false, false, false, false};

const char *IDS_SINRIC[CANAIS] = {
  SINRIC_DEVICE_ID_1,
  SINRIC_DEVICE_ID_2,
  SINRIC_DEVICE_ID_3,
  SINRIC_DEVICE_ID_4,
};

// -------------------------------------------------------------------- ações

void aplicar(int canal) {
  digitalWrite(PINOS[canal], ligado[canal] ? NIVEL_LIGADO : !NIVEL_LIGADO);
}

void publicarEstado(const char *origem) {
  String carga = "{";
  for (int i = 0; i < CANAIS; i++) {
    carga += "\"";
    carga += NOMES[i];
    carga += "\":";
    carga += ligado[i] ? "true" : "false";
    carga += ",";
  }
  carga += "\"origem\":\"";
  carga += origem;
  carga += "\"}";
  basePublicar("estado", carga);
}

void definir(int canal, bool novo, const char *origem) {
  if (canal < 0 || canal >= CANAIS) return;
  ligado[canal] = novo;
  aplicar(canal);
  Serial.printf("[regua] %s %s (por %s)\n", NOMES[canal],
                novo ? "ligada" : "desligada", origem);
  publicarEstado(origem);

  // Avisa a Alexa quando quem mandou foi o painel, senão o app dela mostra o
  // estado antigo até alguém perguntar.
  if (strcmp(origem, "alexa") != 0 && strlen(IDS_SINRIC[canal]) > 0) {
    SinricProSwitch &d = SinricPro[IDS_SINRIC[canal]];
    d.sendPowerStateEvent(novo);
  }
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  String s;
  for (int i = 0; i < CANAIS; i++) {
    s += ",\"p_";
    s += NOMES[i];
    s += "\":";
    s += ligado[i] ? "true" : "false";
  }
  return s;
}

/**
 * Aceita tanto o comando por canal quanto o geral.
 *
 * `{"canal":2,"ligar":true}` mexe num; `ligar` sozinho mexe em todos, que é o
 * que a régua inteira precisa quando alguém sai de casa.
 */
void aoReceberComando(const String &topico, const String &carga) {
  int pos = carga.indexOf("\"canal\":");
  bool querLigar = carga.indexOf("ligar") >= 0 && carga.indexOf("desligar") < 0;
  bool querDesligar = carga.indexOf("desligar") >= 0;

  if (pos >= 0) {
    int canal = carga.substring(pos + 8).toInt() - 1;
    if (querLigar) definir(canal, true, "painel");
    if (querDesligar) definir(canal, false, "painel");
    return;
  }

  if (querLigar || querDesligar) {
    for (int i = 0; i < CANAIS; i++) {
      definir(i, querLigar, "painel");
      delay(ESPACO_ENTRE_CANAIS_MS);
    }
  }
}

// ------------------------------------------------------------- pela Alexa

bool aoLigarCanal(int canal, bool &estado) {
  definir(canal, estado, "alexa");
  return true;
}

// -------------------------------------------------------------------- ciclo

void setup() {
  for (int i = 0; i < CANAIS; i++) {
    // A ordem importa: escrever o nível de desligado ANTES de virar saída
    // evita o clique de todos os relés no boot, que com carga de verdade
    // significa quatro aparelhos piscando a cada reinício.
    digitalWrite(PINOS[i], !NIVEL_LIGADO);
    pinMode(PINOS[i], OUTPUT);
    digitalWrite(PINOS[i], !NIVEL_LIGADO);
  }

  baseIniciar();

  for (int i = 0; i < CANAIS; i++) {
    if (strlen(IDS_SINRIC[i]) == 0) continue;
    SinricProSwitch &d = SinricPro[IDS_SINRIC[i]];
    // Lambda com captura não cabe no ponteiro de função que a biblioteca
    // espera, então cada canal ganha o próprio adaptador.
    switch (i) {
      case 0: d.onPowerState([](const String &, bool &e) { return aoLigarCanal(0, e); }); break;
      case 1: d.onPowerState([](const String &, bool &e) { return aoLigarCanal(1, e); }); break;
      case 2: d.onPowerState([](const String &, bool &e) { return aoLigarCanal(2, e); }); break;
      case 3: d.onPowerState([](const String &, bool &e) { return aoLigarCanal(3, e); }); break;
    }
  }

  if (strlen(IDS_SINRIC[0]) > 0) {
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }
}

void loop() {
  baseAtualizar();
  if (strlen(IDS_SINRIC[0]) > 0) SinricPro.handle();
}
