/**
 * Roteador que reinicia sozinho.
 *
 * Placas: ESP32 e ESP8266.
 *
 * Um relé no cabo de força do roteador e um teste de internet rodando o tempo
 * todo. Se a internet cair e não voltar, o firmware tira a energia por alguns
 * segundos e devolve. É o que a pessoa faria à mão, sem a pessoa.
 *
 * O detalhe que faz isto funcionar de verdade: o ESP32 fica ligado ao Wi-Fi do
 * próprio roteador que ele reinicia. Ao cortar a energia, ele perde a rede,
 * perde o MQTT e perde o Supabase — e não pode reiniciar a si mesmo por causa
 * disso. Por isso o corte é feito com tudo em memória, sem depender de nada
 * externo, e o `baseAtualizar` só é chamado de novo depois que a rede volta.
 *
 * Como ele decide que caiu. Ping ICMP não existe direto no core do ESP32 sem
 * biblioteca extra, então o teste é uma conexão TCP na porta 53 de um DNS
 * público. Se abrir, tem internet; se não abrir, não tem. Isso também
 * distingue os dois casos que importam: Wi-Fi de pé com internet fora (o
 * roteador travou) é diferente de Wi-Fi fora (pode ser o ESP32).
 *
 * Ligação (ESP32):
 *
 *   relé IN  -> GPIO 26      relé VCC -> VIN (5V)      GND comum
 *   COM e NO no cabo de força do roteador, só na fase
 *
 * ⚠️ Use o contato NO. Com NC, uma falha do ESP32 deixaria o roteador sem
 * energia — e aí não há internet para ninguém consertar nada remotamente.
 *
 * ⚠️ Não vale para modem de fibra da operadora que precisa de sincronismo
 * longo, nem para quem depende de telefone fixo VoIP no mesmo aparelho.
 *
 * Na Alexa: device do tipo "Switch". Serve para o corte manual — "Alexa,
 * desligar o roteador" — enquanto a vigilância continua automática.
 *
 * Bibliotecas: SinricPro.
 */

#define APARELHO "roteador-watchdog"

#include "secrets.h"
#include <AlexaIotBase.h>

#include <SinricPro.h>
#include <SinricProSwitch.h>

// ----------------------------------------------------------------- ajustes

#define PINO_RELE 26
#define NIVEL_LIGADO LOW

// Dois destinos diferentes: um DNS fora e outro fora. Se os dois falharem, o
// problema não é do servidor.
const char *ALVOS[] = {"1.1.1.1", "8.8.8.8"};
#define PORTA_ALVO 53

#define INTERVALO_TESTE_MS 30000UL

// Quantas falhas seguidas até cortar. Cinco testes a cada 30s são dois minutos
// e meio de internet fora — tempo suficiente para descartar oscilação, e curto
// para não deixar a casa off-line a tarde inteira.
#define FALHAS_PARA_REINICIAR 5

// Quanto tempo sem energia. Menos que 15s não descarrega os capacitores de
// muitos roteadores, e eles voltam com o mesmo travamento.
#define TEMPO_DESLIGADO_MS 20000UL

// Depois de religar, dá esse tempo antes de voltar a julgar. Roteador demora
// para negociar a linha, e cobrar internet aos 30 segundos geraria um laço de
// reinícios sem fim.
#define CARENCIA_APOS_REINICIO_MS 240000UL

// Mais que isto em um dia e o problema não é travamento: é a operadora, o
// cabo ou o próprio aparelho. Continuar cortando só piora.
#define MAXIMO_POR_DIA 4

// ------------------------------------------------------------------ estado

bool energia = true;
int  falhasSeguidas = 0;
uint32_t ultimoTeste = 0;
uint32_t liberadoEm = 0;
uint32_t reiniciosHoje = 0;
uint32_t janelaComecouEm = 0;
uint32_t totalDeReinicios = 0;

// -------------------------------------------------------------------- ações

void aplicarEnergia(bool nova, const char *motivo) {
  energia = nova;
  digitalWrite(PINO_RELE, energia ? NIVEL_LIGADO : !NIVEL_LIGADO);
  Serial.printf("[watchdog] energia %s (%s)\n", energia ? "ligada" : "cortada", motivo);
}

bool temInternet() {
  for (const char *alvo : ALVOS) {
    WiFiClient teste;
    teste.setTimeout(5000);
    if (teste.connect(alvo, PORTA_ALVO)) {
      teste.stop();
      return true;
    }
  }
  return false;
}

/**
 * O corte em si.
 *
 * Publica ANTES de cortar: depois de tirar a energia não há mais rede para
 * contar o que aconteceu, e o painel ficaria sem registro justamente do evento
 * que interessa.
 */
void reiniciarRoteador() {
  totalDeReinicios++;
  reiniciosHoje++;

  basePublicar("estado", String("{\"evento\":\"reiniciando-roteador\"") +
                             ",\"falhas\":" + String(falhasSeguidas) +
                             ",\"hoje\":" + String(reiniciosHoje) + "}");
  // Um instante para o pacote sair antes de a rede desaparecer.
  baseMqtt.loop();
  delay(500);

  aplicarEnergia(false, "internet fora");
  delay(TEMPO_DESLIGADO_MS);
  aplicarEnergia(true, "religando");

  falhasSeguidas = 0;
  liberadoEm = millis() + CARENCIA_APOS_REINICIO_MS;
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_energia\":") + (energia ? "true" : "false") +
         ",\"p_falhas_seguidas\":" + String(falhasSeguidas) +
         ",\"p_reinicios\":" + String(totalDeReinicios) +
         ",\"p_reinicios_hoje\":" + String(reiniciosHoje);
}

void aoReceberComando(const String &topico, const String &carga) {
  if (carga.indexOf("reiniciar") >= 0) {
    Serial.println("[watchdog] reinício pedido pelo painel");
    reiniciarRoteador();
    return;
  }
  if (carga.indexOf("desligar") >= 0) aplicarEnergia(false, "painel");
  else if (carga.indexOf("ligar") >= 0) aplicarEnergia(true, "painel");
}

// ------------------------------------------------------------- pela Alexa

bool aoLigarDesligar(const String &id, bool &estado) {
  aplicarEnergia(estado, "alexa");
  return true;
}

// -------------------------------------------------------------------- ciclo

void setup() {
  // Energia ligada é o estado seguro aqui, ao contrário de quase todo o resto
  // do projeto: um roteador desligado deixa a casa sem rede e o ESP32 sem
  // caminho de volta.
  digitalWrite(PINO_RELE, NIVEL_LIGADO);
  pinMode(PINO_RELE, OUTPUT);
  digitalWrite(PINO_RELE, NIVEL_LIGADO);

  baseIniciar();

  janelaComecouEm = millis();
  liberadoEm = millis() + CARENCIA_APOS_REINICIO_MS;

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProSwitch &aparelho = SinricPro[SINRIC_DEVICE_ID];
    aparelho.onPowerState(aoLigarDesligar);
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, não na Alexa");
  }
}

void loop() {
  baseAtualizar();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();

  // A janela de contagem anda de 24 em 24 horas.
  if (millis() - janelaComecouEm > 86400000UL) {
    janelaComecouEm = millis();
    reiniciosHoje = 0;
  }

  if ((int32_t)(millis() - liberadoEm) < 0) return;
  if (!energia) return;
  if (millis() - ultimoTeste < INTERVALO_TESTE_MS) return;
  ultimoTeste = millis();

  if (temInternet()) {
    if (falhasSeguidas > 0) Serial.println("[watchdog] internet voltou");
    falhasSeguidas = 0;
    return;
  }

  falhasSeguidas++;
  Serial.printf("[watchdog] sem internet (%d de %d)\n", falhasSeguidas, FALHAS_PARA_REINICIAR);

  if (falhasSeguidas < FALHAS_PARA_REINICIAR) return;

  if (reiniciosHoje >= MAXIMO_POR_DIA) {
    Serial.println("[watchdog] limite diário atingido: o problema não é travamento");
    basePublicar("alerta", "{\"tipo\":\"limite-diario\"}");
    falhasSeguidas = 0;
    liberadoEm = millis() + CARENCIA_APOS_REINICIO_MS;
    return;
  }

  reiniciarRoteador();
}
