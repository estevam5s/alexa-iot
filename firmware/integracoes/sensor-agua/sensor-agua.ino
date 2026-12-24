/**
 * Sensor de vazamento de água, com corte opcional.
 *
 * Placas: ESP32 e ESP8266.
 *
 * Duas trilhas de metal no chão. Água encostando nas duas fecha o circuito, e
 * o firmware avisa — e, se houver uma válvula solenoide instalada, fecha a
 * água antes de a casa alagar.
 *
 * Por que o sensor não fica energizado o tempo todo. Duas trilhas com tensão
 * constante dentro de água viram uma célula eletrolítica: o metal do lado
 * positivo se dissolve, e em algumas semanas o sensor some. O firmware
 * energiza a trilha só no instante da leitura, algumas vezes por minuto — o
 * mesmo sensor passa a durar anos.
 *
 * Ligação (ESP32):
 *
 *   sensor VCC -> GPIO 25   (alimentado pelo firmware, não pelo 3V3 fixo)
 *   sensor A0  -> GPIO 34   (entrada analógica; GPIO 34 é só entrada)
 *   sensor GND -> GND
 *
 *   válvula (opcional): relé IN -> GPIO 26, VCC -> VIN, GND -> GND
 *
 * ⚠️ A válvula solenoide normalmente fechada (NF) precisa de energia para ficar
 * ABERTA. Numa queda de luz ela fecha e você fica sem água. Para casa, use a
 * normalmente aberta (NA): falta de energia deixa a água passar, e o corte só
 * acontece quando o firmware manda.
 *
 * ⚠️ Isto não substitui registro de gaveta. É um aviso e um corte de
 * conveniência, não um dispositivo de segurança homologado.
 *
 * Na Alexa: device do tipo "Contact Sensor" no Sinric Pro — "aberto" quando
 * há água. Não existe tipo "sensor de vazamento" no Sinric, e usar o contato é
 * o que permite montar a rotina ("quando abrir, me avise").
 *
 * Bibliotecas: SinricPro.
 */

#define APARELHO "sensor-agua"

// Vazamento é urgente: um minuto de atraso é um minuto de água no chão.
#define INTERVALO_TELEMETRIA_MS 60000UL

#include "secrets.h"
#include <AlexaIotBase.h>

#include <SinricPro.h>
#include <SinricProContactsensor.h>

// ----------------------------------------------------------------- ajustes

#define PINO_ALIMENTA 25
#define PINO_LEITURA  34
#define PINO_VALVULA  26

// Deixe em false se não houver válvula. Assim o relé nunca é acionado e o
// sketch vira só um alarme.
#define TEM_VALVULA false

#define NIVEL_VALVULA_FECHA LOW

// Acima disto conta como água. O valor bruto do ADC vai de 0 (seco) a ~4095
// (curto). Água de torneira costuma ficar entre 1200 e 2500; poeira úmida fica
// abaixo de 500. Calibre com o próprio sensor: molhe e leia o serial.
#define LIMIAR_MOLHADO 1200

#define INTERVALO_LEITURA_MS 5000UL

// O tempo que a trilha fica energizada antes de ler. Precisa só do necessário
// para o valor estabilizar.
#define TEMPO_ENERGIZADO_MS 30

// Duas leituras molhadas seguidas para acionar. Uma só pode ser respingo, e
// fechar a água da casa por um respingo é pior que o respingo.
#define LEITURAS_PARA_ALARME 2

#define REPETIR_ALERTA_MS 300000UL

// ------------------------------------------------------------------ estado

bool molhado = false;
bool aguaCortada = false;
int  leiturasMolhadas = 0;
int  ultimoValor = 0;
uint32_t ultimaLeitura = 0;
uint32_t ultimoAlerta = 0;
uint32_t totalDeEventos = 0;

// -------------------------------------------------------------------- ações

int lerSonda() {
  digitalWrite(PINO_ALIMENTA, HIGH);
  delay(TEMPO_ENERGIZADO_MS);
  int valor = analogRead(PINO_LEITURA);
  digitalWrite(PINO_ALIMENTA, LOW);
  return valor;
}

void mexerNaValvula(bool fechar, const char *motivo) {
  if (!TEM_VALVULA) return;
  if (fechar == aguaCortada) return;
  aguaCortada = fechar;
  digitalWrite(PINO_VALVULA, fechar ? NIVEL_VALVULA_FECHA : !NIVEL_VALVULA_FECHA);
  Serial.printf("[agua] válvula %s (%s)\n", fechar ? "FECHADA" : "aberta", motivo);
}

void anunciar() {
  basePublicar("estado", String("{\"molhado\":") + (molhado ? "true" : "false") +
                             ",\"valor\":" + String(ultimoValor) +
                             ",\"agua_cortada\":" + (aguaCortada ? "true" : "false") + "}");

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProContactsensor &aparelho = SinricPro[SINRIC_DEVICE_ID];
    // "closed": true = seco. Água molhando é o evento, então é o "aberto".
    aparelho.sendContactEvent(!molhado);
  }
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_molhado\":") + (molhado ? "true" : "false") +
         ",\"p_leitura\":" + String(ultimoValor) +
         ",\"p_agua_cortada\":" + (aguaCortada ? "true" : "false") +
         ",\"p_eventos\":" + String(totalDeEventos);
}

void aoReceberComando(const String &topico, const String &carga) {
  // Reabrir depois de um vazamento é decisão de gente: o firmware corta
  // sozinho, mas não devolve a água sozinho. Ele não tem como saber se o cano
  // foi consertado.
  if (carga.indexOf("abrir") >= 0) mexerNaValvula(false, "painel");
  if (carga.indexOf("fechar") >= 0) mexerNaValvula(true, "painel");
  if (carga.indexOf("estado") >= 0) anunciar();
}

// -------------------------------------------------------------------- ciclo

void setup() {
  pinMode(PINO_ALIMENTA, OUTPUT);
  digitalWrite(PINO_ALIMENTA, LOW);
  pinMode(PINO_LEITURA, INPUT);

  if (TEM_VALVULA) {
    digitalWrite(PINO_VALVULA, !NIVEL_VALVULA_FECHA);
    pinMode(PINO_VALVULA, OUTPUT);
    digitalWrite(PINO_VALVULA, !NIVEL_VALVULA_FECHA);
  }

  baseIniciar();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    // Basta pegar a referência com o tipo certo: é isso que registra o
    // aparelho na biblioteca. Ela não tem um `as<T>()`.
    SinricProContactsensor &sonda = SinricPro[SINRIC_DEVICE_ID];
    (void)sonda;
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();

  if (millis() - ultimaLeitura < INTERVALO_LEITURA_MS) return;
  ultimaLeitura = millis();

  ultimoValor = lerSonda();
  bool agora = ultimoValor >= LIMIAR_MOLHADO;

  if (agora) leiturasMolhadas++;
  else leiturasMolhadas = 0;

  bool novoEstado = leiturasMolhadas >= LEITURAS_PARA_ALARME;

  if (novoEstado != molhado) {
    molhado = novoEstado;
    Serial.printf("[agua] %s (leitura %d)\n", molhado ? "MOLHADO" : "seco", ultimoValor);
    if (molhado) {
      totalDeEventos++;
      ultimoAlerta = 0;
      mexerNaValvula(true, "vazamento detectado");
    }
    anunciar();
  }

  if (!molhado) return;

  bool primeiraVez = ultimoAlerta == 0;
  if (primeiraVez || millis() - ultimoAlerta >= REPETIR_ALERTA_MS) {
    ultimoAlerta = millis();
    // Sem reter: alerta é evento. Retido, o painel mostraria um vazamento
    // antigo como se fosse agora toda vez que alguém abrisse a página.
    basePublicar("alerta", String("{\"tipo\":\"vazamento\",\"leitura\":") +
                               String(ultimoValor) + "}", false);
  }
}
