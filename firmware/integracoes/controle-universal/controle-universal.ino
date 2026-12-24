/**
 * Controle universal de infravermelho.
 *
 * Placas: ESP32 e ESP8266.
 *
 * Um LED infravermelho e uma tabela de códigos. Cada entrada da tabela é um
 * botão de um controle qualquer — TV, som, ventilador, projetor — e o painel
 * dispara pelo nome. É o irmão mais geral do sketch do ar-condicionado, e a
 * diferença entre os dois é real: ar-condicionado manda o estado inteiro a
 * cada toque e por isso tem um protocolo próprio; o resto do mundo manda uma
 * tecla de cada vez, e uma tabela de códigos brutos dá conta.
 *
 * Como preencher a tabela. Grave `ar-descobrir` numa placa com receptor,
 * aperte os botões do controle original e copie o que aparecer:
 *
 *   Protocol  : NEC
 *   Code      : 0x20DF10EF (32 bits)
 *
 * Vira uma linha aqui embaixo. Protocolo UNKNOWN não serve para esta tabela —
 * ele precisaria do bruto, que ocupa memória demais para caber em dezenas de
 * botões.
 *
 * Ligação (ESP32): idêntica à do ar-condicionado, e as duas podem dividir a
 * mesma placa se você quiser.
 *
 *   GPIO 4 -> resistor 1k -> base do transistor 2N2222
 *   emissor -> GND
 *   coletor -> catodo do LED IR
 *   anodo do LED -> resistor 100 ohm -> 5V
 *
 * ⚠️ O LED direto no GPIO funciona a 20 cm na bancada e falha apontado para a
 * TV. São 12 mA contra os 50 a 100 mA que ele precisa. O transistor não é
 * refinamento.
 *
 * Infravermelho é de mão única: o firmware não sabe se a TV obedeceu, e nem se
 * ela já estava ligada. Por isso os botões daqui são pulsos, não estados — e é
 * também por isso que "ligar a TV" pode desligá-la, se o controle original usa
 * a mesma tecla para as duas coisas. Quando o aparelho tiver teclas separadas,
 * use as separadas.
 *
 * Na Alexa: device do tipo "TV" no Sinric Pro, que já traz ligar, volume,
 * mudo e canal. Botões fora desse conjunto ficam só no painel, por MQTT.
 *
 * Bibliotecas: IRremoteESP8266, SinricPro.
 */

#define APARELHO "controle-universal"

#include "secrets.h"
#include <AlexaIotBase.h>

#include <IRremoteESP8266.h>
#include <IRsend.h>
#include <SinricPro.h>
#include <SinricProTV.h>

// ----------------------------------------------------------------- ajustes

#define PINO_IR 4

/** Um botão: nome que o painel usa, protocolo, código e quantos bits. */
struct Botao {
  const char *nome;
  decode_type_t protocolo;
  uint64_t codigo;
  uint16_t bits;
};

// Os códigos abaixo são de uma LG comum e servem de exemplo do formato — o seu
// aparelho quase certamente usa outros. Troque pelos que o ar-descobrir
// imprimir; deixar estes e reclamar que "não funciona" é o caminho garantido.
const Botao BOTOES[] = {
  {"tv-power",      NEC, 0x20DF10EF, 32},
  {"tv-vol-mais",   NEC, 0x20DF40BF, 32},
  {"tv-vol-menos",  NEC, 0x20DFC03F, 32},
  {"tv-mudo",       NEC, 0x20DF906F, 32},
  {"tv-canal-mais", NEC, 0x20DF00FF, 32},
  {"tv-canal-menos",NEC, 0x20DF807F, 32},
  {"tv-entrada",    NEC, 0x20DFD02F, 32},
  {"tv-ok",         NEC, 0x20DF22DD, 32},
  {"ventilador-power", NEC, 0x1FE48B7, 32},
  {"ventilador-velocidade", NEC, 0x1FE58A7, 32},
};

#define QUANTOS_BOTOES (sizeof(BOTOES) / sizeof(BOTOES[0]))

// Repetir o mesmo botão rápido demais confunde o receptor do aparelho, que
// interpreta como tecla segurada.
#define ESPACO_ENTRE_ENVIOS_MS 250

// ------------------------------------------------------------------ estado

IRsend emissor(PINO_IR);

String ultimoBotao = "";
uint32_t totalDeEnvios = 0;
uint32_t ultimoEnvioEm = 0;

// A Alexa espera um estado, mesmo que o infravermelho não tenha como saber.
// Isto é o que o firmware ACHA, e o painel diz isso com todas as letras.
bool tvLigada = false;
int  volume = 20;
bool mudo = false;
int  canal = 1;

// -------------------------------------------------------------------- ações

bool enviar(const String &nome) {
  for (size_t i = 0; i < QUANTOS_BOTOES; i++) {
    if (nome != BOTOES[i].nome) continue;

    uint32_t espera = millis() - ultimoEnvioEm;
    if (espera < ESPACO_ENTRE_ENVIOS_MS) delay(ESPACO_ENTRE_ENVIOS_MS - espera);

    emissor.send(BOTOES[i].protocolo, BOTOES[i].codigo, BOTOES[i].bits);
    ultimoEnvioEm = millis();
    ultimoBotao = nome;
    totalDeEnvios++;

    Serial.printf("[ir] %s enviado\n", nome.c_str());
    basePublicar("estado", String("{\"botao\":\"") + nome +
                               "\",\"envios\":" + String(totalDeEnvios) + "}", false);
    return true;
  }

  Serial.printf("[ir] botão desconhecido: %s\n", nome.c_str());
  return false;
}

/** A lista de botões, para o painel montar a tela sem ter a tabela duplicada. */
void publicarCatalogo() {
  String carga = "{\"botoes\":[";
  for (size_t i = 0; i < QUANTOS_BOTOES; i++) {
    if (i > 0) carga += ",";
    carga += "\"";
    carga += BOTOES[i].nome;
    carga += "\"";
  }
  carga += "]}";
  basePublicar("catalogo", carga);
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_envios\":") + String(totalDeEnvios) +
         ",\"p_ultimo_botao\":\"" + ultimoBotao + "\"" +
         ",\"p_tv_ligada\":" + (tvLigada ? "true" : "false") +
         ",\"p_volume\":" + String(volume);
}

void aoReceberComando(const String &topico, const String &carga) {
  if (carga.indexOf("catalogo") >= 0) {
    publicarCatalogo();
    return;
  }

  int pos = carga.indexOf("\"botao\":\"");
  if (pos >= 0) {
    int fim = carga.indexOf("\"", pos + 9);
    enviar(carga.substring(pos + 9, fim));
    return;
  }

  // Aceita o nome cru também: mandar `tv-power` no tópico de comando é o jeito
  // mais curto de testar pelo mosquitto_pub.
  String limpo = carga;
  limpo.trim();
  if (limpo.length() > 0 && limpo[0] != '{') enviar(limpo);
}

// ------------------------------------------------------------- pela Alexa

bool aoLigarTv(const String &id, bool &estado) {
  // A tecla é a mesma para ligar e desligar na maioria dos controles, então o
  // firmware manda o pulso e acredita no que a Alexa pediu. Se a TV já estava
  // no estado pedido, o pulso a inverte — limitação do meio, não do código.
  if (estado != tvLigada) enviar("tv-power");
  tvLigada = estado;
  return true;
}

bool aoAjustarVolume(const String &id, int &delta) {
  int passos = abs(delta);
  for (int i = 0; i < passos && i < 30; i++) enviar(delta > 0 ? "tv-vol-mais" : "tv-vol-menos");
  volume = constrain(volume + delta, 0, 100);
  delta = volume;
  return true;
}

bool aoDefinirVolume(const String &id, int &novo) {
  int delta = novo - volume;
  return aoAjustarVolume(id, delta);
}

bool aoMudo(const String &id, bool &estado) {
  enviar("tv-mudo");
  mudo = estado;
  return true;
}

bool aoTrocarCanal(const String &id, const String &nome, String &nomeDeVolta) {
  enviar("tv-canal-mais");
  nomeDeVolta = nome;
  return true;
}

bool aoPularCanal(const String &id, const int delta, String &nomeDeVolta) {
  int passos = abs(delta);
  for (int i = 0; i < passos && i < 20; i++) enviar(delta > 0 ? "tv-canal-mais" : "tv-canal-menos");
  canal = max(1, canal + delta);
  nomeDeVolta = String(canal);
  return true;
}

// -------------------------------------------------------------------- ciclo

void setup() {
  emissor.begin();

  baseIniciar();
  publicarCatalogo();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProTV &aparelho = SinricPro[SINRIC_DEVICE_ID];
    aparelho.onPowerState(aoLigarTv);
    aparelho.onAdjustVolume(aoAjustarVolume);
    aparelho.onSetVolume(aoDefinirVolume);
    aparelho.onMute(aoMudo);
    aparelho.onChangeChannel(aoTrocarCanal);
    aparelho.onSkipChannels(aoPularCanal);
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
