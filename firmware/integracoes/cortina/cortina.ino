/**
 * Cortina motorizada, com posição.
 *
 * Placas: ESP32, ESP8266 e Arduino UNO R4 WiFi.
 *
 * Foi o primeiro sketch de integração a rodar fora do ESP32, e o que ele
 * precisou é a lista inteira do que muda entre placas neste projeto: os pinos,
 * porque GPIO26 não existe num Arduino; a SinricPro, que não compila para ARM
 * Renesas; e o `Serial.printf`, que o Print do ArduinoCore-API não tem. Nada
 * disso toca a lógica do motor, que é a mesma nas três.
 *
 * Um motor DC com caixa de redução puxa a cortina pelos dois sentidos, através
 * de uma ponte H. O firmware guarda quanto tempo leva do fechado ao aberto e
 * usa isso para posicionar em qualquer porcentagem: "abrir 40%" é ligar o
 * motor por 40% do curso.
 *
 * Por que tempo e não encoder. Encoder daria posição absoluta, mas exige
 * hardware a mais e um zero conhecido. Com tempo, o zero se recupera sozinho:
 * mandar fechar sempre roda o curso inteiro mais uma folga, e a cortina bate
 * no fim de curso mecânico. Perde-se precisão de alguns por cento e ganha-se
 * uma montagem que qualquer pessoa consegue fazer.
 *
 * Ligação (ESP32, ponte H L298N ou DRV8871):
 *
 *   IN1 -> GPIO 26      motor OUT1 e OUT2 -> motor
 *   IN2 -> GPIO 27      12V da ponte -> fonte do motor
 *   fim de curso aberto  -> GPIO 34 (opcional, INPUT_PULLUP externo)
 *   fim de curso fechado -> GPIO 35 (opcional)
 *   GND comum entre a fonte do motor, a ponte e o ESP32
 *
 * Ligação (Arduino UNO R4 WiFi, módulo relé de 2 canais):
 *
 *   IN1 -> D7          IN2 -> D8
 *   fim de curso aberto  -> D10 (opcional)
 *   fim de curso fechado -> D11 (opcional)
 *   GND comum entre a fonte, o módulo e o R4
 *
 *   ⚠️ O diagrama em `/setup-cortina.png` desenha UM relé, e um relé anda o
 *   motor para um lado só — não existe fechar com um contato. O segundo canal
 *   é o que devolve o outro sentido. Para montar mesmo assim, compile com
 *   `-DCORTINA_UM_CANAL=1`: aí o firmware abre, para, e recusa fechar em vez
 *   de fingir.
 *
 *   Os pinos são outros porque GPIO26 e GPIO27 são numeração do Espressif e
 *   não existem num Arduino. E os fins de curso do ESP32 estão no 34 e 35, que
 *   são pinos só de entrada — no R4 qualquer digital serve.
 *
 * ⚠️ Nunca ligue IN1 e IN2 em nível alto ao mesmo tempo: nas pontes antigas
 * isso é curto nos dois braços. O firmware sempre passa por parado antes de
 * inverter, e o `PAUSA_ANTES_DE_INVERTER_MS` existe só para isso.
 *
 * ⚠️ O motor precisa da própria fonte. O regulador do ESP32 não move nem
 * cortina de renda.
 *
 * Os fins de curso são opcionais, mas mudam o comportamento: com eles a
 * cortina para no batente de verdade e recalibra o tempo a cada curso
 * completo. Sem eles, o motor força o batente por um instante no fim.
 *
 * Na Alexa: device do tipo "Blinds" no Sinric Pro. Aceita "abrir a cortina",
 * "fechar a cortina" e "colocar a cortina em 50%".
 *
 * ⚠️ **No UNO R4 WiFi não há voz direta.** A SinricPro declara
 * `architectures=esp8266,esp32,rp2040`, e ARM Renesas não está na lista. A
 * cortina continua inteira pelo painel e pelo aplicativo — abrir, fechar,
 * posição e telemetria vão por MQTT, que é igual em toda placa com rede. O que
 * some é o "Alexa, abra a cortina" saindo do próprio firmware.
 *
 * Bibliotecas: SinricPro, nas placas que a suportam.
 */

#define APARELHO "cortina"

// O secrets é por PLACA, e não por sketch, e a escolha precisa estar aqui —
// visível — porque quem inclui é o pré-processador, não o script de gravação.
//
// Custou uma gravação para aprender: o `PLACA=r4` do gravar.sh conferia o
// `secrets-r4.h` e o sketch continuava incluindo o `secrets.h`. Compilou,
// gravou, subiu, e a placa passou dois minutos tentando entrar numa rede que
// não existe mais — com o arquivo certo preenchido, ao lado, sem ser lido.
//
// Por que dois arquivos e não um: o DEVICE_TOKEN e o MQTT_BASE são de UM
// dispositivo. A mesma cortina em duas placas são dois aparelhos no painel,
// com telemetria e histórico próprios.
#if defined(ARDUINO_UNOWIFIR4)
  #include "secrets-r4.h"
#else
  #include "secrets.h"
#endif

#include <AlexaIotBase.h>

// A `AlexaIotBase` já disse, pelo `placas.h`, se esta placa tem SinricPro.
// Incluir os cabeçalhos onde não tem não daria um aviso: daria um erro de
// compilação a cem linhas de distância da causa.
#if PLACA_TEM_SINRIC
  #include <SinricPro.h>
  #include <SinricProBlinds.h>
#endif

// ----------------------------------------------------------------- ajustes

// ---------------------------------------------------------------------------
// Quantos canais movem o motor
// ---------------------------------------------------------------------------
//
// **Dois**, e o diagrama de montagem (`/setup-cortina.png`) desenha um só. A
// diferença não é detalhe de desenho: com um relé você energiza o motor ou não
// energiza, e ele anda para um lado só. Não existe "fechar" — existe "parar".
//
// Motor de cortina AC tem três fios: comum, sobe e desce. Quem escolhe o
// sentido é para qual dos dois a fase vai, e isso são dois contatos. Um módulo
// de 2 canais custa praticamente o mesmo que o de 1 e resolve; a ligação é a do
// diagrama repetida, com o segundo canal em D8 e o segundo fio do motor no NO
// dele.
//
// `CORTINA_UM_CANAL` existe para quem já montou com um relé só e quer ver
// funcionar antes de comprar o outro. Nesse modo o firmware é honesto sobre o
// que consegue: abre, para, e recusa fechar em vez de fingir que fechou.
#ifndef CORTINA_UM_CANAL
  #define CORTINA_UM_CANAL 0
#endif

#if defined(ARDUINO_UNOWIFIR4)
  // D7 é o pino do diagrama. O segundo canal fica no vizinho, para os dois
  // fios saírem lado a lado do conector.
  #define PINO_ABRE  7
  #define PINO_FECHA 8
  #define PINO_FIM_ABERTO  10
  #define PINO_FIM_FECHADO 11
#else
  #define PINO_ABRE  26
  #define PINO_FECHA 27
  // 34 e 35 são só de entrada no ESP32 — o que aqui não atrapalha, porque fim
  // de curso é entrada mesmo.
  #define PINO_FIM_ABERTO  34
  #define PINO_FIM_FECHADO 35
#endif

#define TEM_FIM_DE_CURSO false

// Quanto tempo o motor leva do totalmente fechado ao totalmente aberto. É o
// único número que precisa ser medido: cronometre uma vez e ajuste aqui.
#define CURSO_COMPLETO_MS 14000UL

// Folga ao mandar para as pontas. Garante que chega ao batente mesmo com o
// tempo um pouco fora, e é o que devolve a referência quando ela se perde.
#define FOLGA_NAS_PONTAS_MS 1500UL

// Trocar de sentido sem passar por parado é curto na ponte H.
#define PAUSA_ANTES_DE_INVERTER_MS 250

// Diferença abaixo da qual não vale a pena mover. Sem isto, cada ajuste de 1%
// vira um solavanco no motor.
#define TOLERANCIA_PORCENTO 3

// ------------------------------------------------------------------ estado

int  posicao = 0;          // 0 = fechada, 100 = aberta
int  destino = 0;
bool movendo = false;
bool abrindo = false;
uint32_t comecouEm = 0;
uint32_t duracaoDoMovimento = 0;
int  posicaoAoComecar = 0;
uint32_t totalDeMovimentos = 0;

// -------------------------------------------------------------------- ações

void pararMotor() {
  digitalWrite(PINO_ABRE, LOW);
#if !CORTINA_UM_CANAL
  digitalWrite(PINO_FECHA, LOW);
#endif
}

void anunciar(const char *origem) {
  basePublicar("estado", String("{\"posicao\":") + String(posicao) +
                             ",\"movendo\":" + (movendo ? "true" : "false") +
                             ",\"origem\":\"" + origem + "\"}");
}

void concluir(const char *motivo) {
  pararMotor();
  movendo = false;
  posicao = destino;
  placaLog("[cortina] parou em %d%% (%s)\n", posicao, motivo);
  anunciar("fim");

#if PLACA_TEM_SINRIC
  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProBlinds &aparelho = SinricPro[SINRIC_DEVICE_ID];
    aparelho.sendRangeValueEvent(posicao);
  }
#endif
}

/**
 * Começa a ir para uma posição.
 *
 * Ir para 0 ou 100 anda o curso inteiro mais a folga, não a diferença
 * calculada: é assim que a referência se conserta sozinha depois de qualquer
 * movimento interrompido.
 */
void irPara(int novo, const char *origem) {
  novo = constrain(novo, 0, 100);

#if CORTINA_UM_CANAL
  // Recusar é melhor que fingir. Um "fechando..." que não fecha faria alguém
  // procurar defeito na fiação por uma limitação que está no número de relés.
  if (novo < posicao) {
    placaLog("[cortina] montada com um canal so: nao ha sentido de fechar\n");
    return;
  }
#endif

  if (movendo) {
    pararMotor();
    // A posição atual é a que já foi percorrida até aqui.
    uint32_t andado = millis() - comecouEm;
    int delta = (int)((andado * 100UL) / CURSO_COMPLETO_MS);
    posicao = constrain(posicaoAoComecar + (abrindo ? delta : -delta), 0, 100);
    movendo = false;
    delay(PAUSA_ANTES_DE_INVERTER_MS);
  }

  if (abs(novo - posicao) < TOLERANCIA_PORCENTO && novo != 0 && novo != 100) {
    placaLog("[cortina] ja esta em %d%%, ignorando\n", posicao);
    return;
  }

  destino = novo;
  abrindo = novo > posicao;
  posicaoAoComecar = posicao;
  totalDeMovimentos++;

  uint32_t percurso = (uint32_t)abs(novo - posicao) * CURSO_COMPLETO_MS / 100UL;
  if (novo == 0 || novo == 100) percurso = CURSO_COMPLETO_MS + FOLGA_NAS_PONTAS_MS;
  duracaoDoMovimento = percurso;

  placaLog("[cortina] %d%% -> %d%% (%s, %lu ms, por %s)\n",
           posicao, novo, abrindo ? "abrindo" : "fechando",
           (unsigned long)percurso, origem);

#if CORTINA_UM_CANAL
  // Um contato só: energizar move o motor no único sentido que ele tem.
  digitalWrite(PINO_ABRE, HIGH);
#else
  digitalWrite(PINO_ABRE, abrindo ? HIGH : LOW);
  digitalWrite(PINO_FECHA, abrindo ? LOW : HIGH);
#endif
  comecouEm = millis();
  movendo = true;
  anunciar(origem);
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_posicao\":") + String(posicao) +
         ",\"p_movendo\":" + (movendo ? "true" : "false") +
         ",\"p_movimentos\":" + String(totalDeMovimentos);
}

void aoReceberComando(const String &topico, const String &carga) {
  if (carga.indexOf("parar") >= 0) {
    if (movendo) {
      uint32_t andado = millis() - comecouEm;
      int delta = (int)((andado * 100UL) / CURSO_COMPLETO_MS);
      destino = constrain(posicaoAoComecar + (abrindo ? delta : -delta), 0, 100);
      concluir("parada pedida");
    }
    return;
  }

  int pos = carga.indexOf("\"posicao\":");
  if (pos >= 0) {
    irPara(carga.substring(pos + 10).toInt(), "painel");
    return;
  }

  if (carga.indexOf("abrir") >= 0 || carga.indexOf("ligar") >= 0) irPara(100, "painel");
  else if (carga.indexOf("fechar") >= 0 || carga.indexOf("desligar") >= 0) irPara(0, "painel");
}

// ------------------------------------------------------------- pela Alexa

#if PLACA_TEM_SINRIC

bool aoAbrirFechar(const String &id, bool &estado) {
  irPara(estado ? 100 : 0, "alexa");
  return true;
}

bool aoDefinirPosicao(const String &id, int &valor) {
  irPara(valor, "alexa");
  return true;
}

bool aoAjustarPosicao(const String &id, int &delta) {
  int novo = constrain(posicao + delta, 0, 100);
  irPara(novo, "alexa");
  delta = novo;
  return true;
}

#endif  // PLACA_TEM_SINRIC

// -------------------------------------------------------------------- ciclo

void setup() {
  pinMode(PINO_ABRE, OUTPUT);
#if !CORTINA_UM_CANAL
  pinMode(PINO_FECHA, OUTPUT);
#endif
  pararMotor();

  if (TEM_FIM_DE_CURSO) {
    pinMode(PINO_FIM_ABERTO, INPUT);
    pinMode(PINO_FIM_FECHADO, INPUT);
  }

  baseIniciar();

#if PLACA_TEM_SINRIC
  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProBlinds &aparelho = SinricPro[SINRIC_DEVICE_ID];
    aparelho.onPowerState(aoAbrirFechar);
    aparelho.onRangeValue(aoDefinirPosicao);
    aparelho.onAdjustRangeValue(aoAjustarPosicao);
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: funciona no painel, nao na Alexa");
  }
#else
  Serial.println("[sinric] esta placa nao roda a SinricPro: comando pelo painel");
#endif

  // Sem referência ao ligar: fecha tudo para saber onde está. É o único jeito
  // honesto, já que o motor não guarda posição nenhuma quando falta luz.
#if CORTINA_UM_CANAL
  Serial.println("[cortina] um canal: sem sentido de fechar, assumindo fechada");
  posicao = 0;
  destino = 0;
#else
  Serial.println("[cortina] procurando o zero: fechando");
  irPara(0, "boot");
#endif
}

void loop() {
  baseAtualizar();
#if PLACA_TEM_SINRIC
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();
#endif

  if (!movendo) return;

  if (TEM_FIM_DE_CURSO) {
    bool bateu = abrindo ? digitalRead(PINO_FIM_ABERTO) == LOW
                         : digitalRead(PINO_FIM_FECHADO) == LOW;
    if (bateu) {
      destino = abrindo ? 100 : 0;
      concluir("fim de curso");
      return;
    }
  }

  if (millis() - comecouEm >= duracaoDoMovimento) concluir("tempo");
}
