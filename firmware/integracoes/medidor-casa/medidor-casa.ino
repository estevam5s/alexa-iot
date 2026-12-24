/**
 * Medidor de consumo da casa inteira — PZEM-004T v3.
 *
 * Placas: ESP32 e ESP8266.
 *
 * Um transformador de corrente abraça o cabo que entra no quadro e o módulo
 * devolve tensão, corrente, potência, energia acumulada, fator de potência e
 * frequência. Sem cortar fio nenhum do lado da medição: a bobina só precisa
 * envolver o condutor.
 *
 * Por que o PZEM e não um SCT-013 no ADC. O SCT é mais barato e mede só
 * corrente — para virar potência é preciso saber a tensão e o defasamento, e
 * sem isso o número que aparece é chute vezes 127. O PZEM já faz a conta certa
 * e fala por Modbus, o que também tira o ruído do ADC do ESP32 da equação.
 *
 * Ligação (ESP32):
 *
 *   PZEM TX -> GPIO 16 (RX2 do ESP32)
 *   PZEM RX -> GPIO 17 (TX2 do ESP32)
 *   PZEM 5V -> VIN     PZEM GND -> GND
 *   a bobina abraça a FASE de entrada do quadro
 *
 * ⚠️ O lado de medição do PZEM fica ligado à rede: ele mede tensão de verdade.
 * A parte de baixa tensão é isolada, mas o módulo em si é um aparelho de 127
 * ou 220 V. Instale com o disjuntor geral desligado e feche numa caixa DIN.
 *
 * ⚠️ A bobina precisa envolver UM condutor só. Abraçando fase e neutro juntos,
 * as correntes se cancelam e a leitura dá zero — é o erro mais comum e parece
 * defeito do módulo.
 *
 * O contador de energia (kWh) vive dentro do módulo, não aqui: ele sobrevive a
 * reinício do ESP32 e a falta de luz. Zerar é um comando explícito, porque
 * zerar sem querer perde o histórico do mês.
 *
 * Na Alexa: não existe tipo "medidor" comandável. O device do Sinric é um
 * "Switch" só para dar nome ao aparelho; o valor de verdade aparece no painel,
 * na rota de análise. Deixar o id em branco é perfeitamente razoável aqui.
 *
 * Bibliotecas: PZEM004Tv30, SinricPro.
 */

#define APARELHO "medidor-casa"

// Consumo muda devagar e o gráfico não melhora com leitura de segundo em
// segundo. Trinta segundos dá resolução boa e não enche o banco.
#define INTERVALO_TELEMETRIA_MS 30000UL

#include "secrets.h"
#include <AlexaIotBase.h>

#include <PZEM004Tv30.h>
#include <SinricPro.h>
#include <SinricProSwitch.h>

// ----------------------------------------------------------------- ajustes

#define PINO_RX 16
#define PINO_TX 17

// Acima disto o firmware avisa. Ajuste para um pouco abaixo do disjuntor
// geral: 40 A em 127 V são uns 5000 W, e passar disso é a corrida para o
// aparelho que ninguém percebeu que ficou ligado.
#define ALERTA_WATTS 4500.0f

#define INTERVALO_LEITURA_MS 5000UL
#define REPETIR_ALERTA_MS 600000UL

// ------------------------------------------------------------------ estado

#if defined(ESP32)
PZEM004Tv30 medidor(Serial2, PINO_RX, PINO_TX);
#else
PZEM004Tv30 medidor(PINO_RX, PINO_TX);
#endif

float tensao = NAN;
float corrente = NAN;
float potencia = NAN;
float energia = NAN;       // kWh acumulados desde o último zeramento
float frequencia = NAN;
float fatorPotencia = NAN;

uint32_t ultimaLeitura = 0;
uint32_t ultimoAlerta = 0;
uint32_t leiturasRuins = 0;

// -------------------------------------------------------------------- ações

void ler() {
  float v = medidor.voltage();

  // NaN aqui significa que o módulo não respondeu. Publicar zero seria pior
  // que não publicar: um gráfico com zeros parece consumo zerado, e não
  // sensor mudo.
  if (isnan(v)) {
    leiturasRuins++;
    if (leiturasRuins == 5) {
      Serial.println("[medidor] sem resposta do PZEM: confira TX/RX e a alimentação");
      basePublicar("alerta", "{\"tipo\":\"medidor-sem-resposta\"}", false);
    }
    return;
  }

  leiturasRuins = 0;
  tensao = v;
  corrente = medidor.current();
  potencia = medidor.power();
  energia = medidor.energy();
  frequencia = medidor.frequency();
  fatorPotencia = medidor.pf();
}

void publicarLeitura() {
  if (isnan(tensao)) return;
  basePublicar("estado", String("{\"tensao\":") + String(tensao, 1) +
                             ",\"corrente\":" + String(corrente, 2) +
                             ",\"potencia\":" + String(potencia, 1) +
                             ",\"energia\":" + String(energia, 3) +
                             ",\"frequencia\":" + String(frequencia, 1) +
                             ",\"fator_potencia\":" + String(fatorPotencia, 2) + "}");
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  if (isnan(tensao)) return ",\"p_medidor\":\"sem-resposta\"";
  return String(",\"p_tensao\":") + String(tensao, 1) +
         ",\"p_corrente\":" + String(corrente, 2) +
         ",\"p_potencia\":" + String(potencia, 1) +
         ",\"p_energia_kwh\":" + String(energia, 3) +
         ",\"p_frequencia\":" + String(frequencia, 1) +
         ",\"p_fator_potencia\":" + String(fatorPotencia, 2);
}

void aoReceberComando(const String &topico, const String &carga) {
  if (carga.indexOf("zerar") >= 0) {
    // O acumulado mora no módulo e sobrevive a tudo. Zerar é destrutivo e não
    // tem desfazer, então só acontece com a palavra exata.
    if (medidor.resetEnergy()) {
      Serial.println("[medidor] acumulado zerado");
      basePublicar("estado", "{\"evento\":\"energia-zerada\"}", false);
    } else {
      Serial.println("[medidor] não consegui zerar");
    }
    return;
  }
  if (carga.indexOf("estado") >= 0) publicarLeitura();
}

// -------------------------------------------------------------------- ciclo

void setup() {
  baseIniciar();

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProSwitch &aparelho = SinricPro[SINRIC_DEVICE_ID];
    // O medidor não chaveia nada; o handler existe só para a Alexa não achar
    // que o aparelho está mudo, e ele devolve o estado sem mexer em nada.
    aparelho.onPowerState([](const String &, bool &e) {
      e = true;
      return true;
    });
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: medidor vive no painel, e tudo bem");
  }
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();

  if (millis() - ultimaLeitura < INTERVALO_LEITURA_MS) return;
  ultimaLeitura = millis();

  ler();
  publicarLeitura();

  if (isnan(potencia) || potencia < ALERTA_WATTS) return;

  if (ultimoAlerta == 0 || millis() - ultimoAlerta >= REPETIR_ALERTA_MS) {
    ultimoAlerta = millis();
    Serial.printf("[medidor] consumo alto: %.0f W\n", potencia);
    basePublicar("alerta", String("{\"tipo\":\"consumo-alto\",\"watts\":") +
                               String(potencia, 0) + "}", false);
  }
}
