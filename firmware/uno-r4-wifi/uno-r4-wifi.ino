/**
 * Arduino UNO R4 WiFi — o mesmo aparelho, em outra placa.
 *
 * Este sketch existe para provar uma coisa: o projeto deixou de ser um projeto
 * de ESP32. A cadeia inteira — painel, broker, banco, aplicativo — nunca
 * dependeu do chip; quem dependia era a `AlexaIotBase`, que chamava
 * `ESP.restart()` e `HTTPClient` no meio da lógica. Isso mudou de lugar para o
 * `placas.h`, e o que sobrou aqui é o que muda de verdade de uma placa para
 * outra: o pino, e o que a placa tem de diferente.
 *
 * ---------------------------------------------------------------------------
 * O que esta placa é
 * ---------------------------------------------------------------------------
 *
 * Ela é dois chips numa plaquinha só. O sketch roda num Renesas RA4M1
 * (Cortex-M0+, 48 MHz, 32 KB de RAM) e o Wi-Fi é um ESP32-S3 ao lado, rodando
 * um firmware fechado da Arduino e falando com o RA4M1 por serial. Na prática:
 *
 *  - A rede é boa (o rádio é um ESP32-S3 de verdade, com TLS validado por uma
 *    raiz de confiança que já vem no firmware dele).
 *  - A RAM é pouca. 32 KB contra os 320 KB do ESP32. É por isso que a base usa
 *    `placaLog` com buffer de pilha em vez de montar String a cada mensagem —
 *    este sketch ocupa 7,8 KB dos 32, e o resto é para o TLS e o MQTT.
 *  - Os pinos são de Arduino, não GPIO do Espressif: D7 é D7, e 5 V é 5 V.
 *    Módulo de relé de 5 V liga direto, sem o conversor de nível que o ESP32 de
 *    3,3 V às vezes pede.
 *  - Tem uma matriz de 12x8 LEDs na própria placa, que aqui vira o estado do
 *    aparelho sem custar componente nenhum.
 *
 * ---------------------------------------------------------------------------
 * O que ela NÃO faz, e por quê
 * ---------------------------------------------------------------------------
 *
 *  - **Sem "Alexa, ligue" direto na placa.** A SinricPro declara
 *    `architectures=esp8266,esp32,rp2040` no library.properties dela. Não é
 *    limitação da placa, é a biblioteca não compilar para ARM Renesas. O
 *    aparelho continua inteiro pelo painel e pelo aplicativo, que mandam MQTT.
 *  - **Sem gravação pela rede.** O `ArduinoOTA` é do core do ESP. O R4 tem a
 *    biblioteca `OTAUpdate`, que é outro desenho — a placa baixa o binário de
 *    uma URL em vez de receber do `espota.py`. Aqui a gravação é por cabo, e o
 *    `PLACA_TEM_OTA` do `placas.h` já avisa disso em tempo de compilação.
 *
 * Nenhuma das duas é contornável escrevendo mais código neste arquivo, e é por
 * isso que estão escritas aqui em vez de viraram um TODO.
 *
 * ---------------------------------------------------------------------------
 * Ligação
 * ---------------------------------------------------------------------------
 *
 *   Módulo de relé 5 V:
 *     VCC  -> 5V do R4
 *     GND  -> GND do R4
 *     IN   -> D7
 *
 *   A maioria dos módulos de relé é ativa em nível baixo: eles ligam quando o
 *   pino vai a 0 V. `RELE_ATIVO_BAIXO` cuida disso. Se o seu clicar ao
 *   contrário do que o painel diz, é essa constante.
 *
 *   Para só ver funcionar antes de encostar em rede elétrica, um LED com
 *   resistor de 330 ohm em D7 faz o mesmo papel — e `RELE_ATIVO_BAIXO` vira 0.
 *
 * ⚠️ Se o relé for chavear 127 V ou 220 V, vale tudo o que o `/hardware` diz da
 *    cafeteira: só a fase passa pelo relé, e a montagem fecha numa caixa antes
 *    de energizar.
 *
 * ---------------------------------------------------------------------------
 * Gravar
 * ---------------------------------------------------------------------------
 *
 *   ./scripts/gravar.sh r4          (por cabo — é o único caminho nesta placa)
 *   ./scripts/monitor.sh            para ver o boot
 *
 * Bibliotecas: PubSubClient. WiFiS3, Preferences e Arduino_LED_Matrix já vêm no
 * core `arduino:renesas_uno`.
 */

#define APARELHO "uno-r4-wifi"

#include "secrets.h"
#include <AlexaIotBase.h>

#if PLACA_TEM_SINRIC
  #error "Este sketch é o do UNO R4 WiFi. Numa placa com SinricPro, use firmware/luz-completo."
#endif

#include <Arduino_LED_Matrix.h>
#include <Preferences.h>

// ------------------------------------------------------------------ ajustes

#define PINO_SAIDA        7
#define RELE_ATIVO_BAIXO  1

// ------------------------------------------------------------------- estado

ArduinoLEDMatrix matriz;
Preferences memoria;

bool ligado = false;

// ------------------------------------------------------------------- matriz
//
// A matriz é 12 colunas por 8 linhas, e a biblioteca aceita um pixel por byte.
// Escrever assim custa 96 bytes de flash por desenho e se lê de relance, que é
// o ponto: quem estiver depurando com a placa na mão precisa reconhecer o
// símbolo sem abrir o código.

const uint8_t DESENHO_LIGADO[96] = {
  0,0,0,0,0,1,1,0,0,0,0,0,
  0,0,0,0,1,1,1,1,0,0,0,0,
  0,0,0,1,1,0,0,1,1,0,0,0,
  0,0,1,1,0,0,0,0,1,1,0,0,
  0,0,1,1,0,0,0,0,1,1,0,0,
  0,0,0,1,1,0,0,1,1,0,0,0,
  0,0,0,0,1,1,1,1,0,0,0,0,
  0,0,0,0,0,1,1,0,0,0,0,0,
};

const uint8_t DESENHO_DESLIGADO[96] = {
  0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,0,1,1,1,1,1,1,0,0,0,
  0,0,0,1,1,1,1,1,1,0,0,0,
  0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,0,0,0,0,0,0,0,0,0,0,
};

const uint8_t DESENHO_SEM_REDE[96] = {
  0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,1,0,0,0,0,0,0,1,0,0,
  0,0,0,1,0,0,0,0,1,0,0,0,
  0,0,0,0,1,0,0,1,0,0,0,0,
  0,0,0,0,0,1,1,0,0,0,0,0,
  0,0,0,0,1,0,0,1,0,0,0,0,
  0,0,0,1,0,0,0,0,1,0,0,0,
  0,0,1,0,0,0,0,0,0,1,0,0,
};

void mostrar(const uint8_t desenho[96]) {
  matriz.loadPixels(const_cast<uint8_t *>(desenho), 96);
}

// -------------------------------------------------------------------- saída

void aplicarNaSaida() {
  digitalWrite(PINO_SAIDA, RELE_ATIVO_BAIXO ? !ligado : ligado);
  digitalWrite(LED_BUILTIN, ligado);
  mostrar(ligado ? DESENHO_LIGADO : DESENHO_DESLIGADO);
}

void publicarEstado() {
  // Retido, como nos outros firmwares: o painel abre já sabendo como as coisas
  // estão em vez de esperar a próxima mensagem.
  basePublicar("estado", String("{\"ligado\":") + (ligado ? "true" : "false") + "}");
}

void definirEstado(bool novo, const char *origem) {
  ligado = novo;
  aplicarNaSaida();

  // A queda de energia é o caso comum aqui: o aparelho vive numa tomada, e
  // voltar sempre desligado obrigaria alguém a reabrir o painel toda vez.
  memoria.putBool("ligado", ligado);

  placaLog("[%s] saida %s\n", origem, ligado ? "LIGADA" : "DESLIGADA");
  publicarEstado();
}

// --------------------------------------------------------------- o contrato

void aoReceberComando(const String &topico, const String &carga) {
  (void)topico;

  String texto = carga;
  texto.trim();
  texto.toLowerCase();

  if (texto == "ligar" || texto == "on" || texto == "1") {
    definirEstado(true, "mqtt");
  } else if (texto == "desligar" || texto == "off" || texto == "0") {
    definirEstado(false, "mqtt");
  } else if (texto == "alternar" || texto == "toggle") {
    definirEstado(!ligado, "mqtt");
  } else if (texto == "estado") {
    publicarEstado();
  } else if (texto.startsWith("{")) {
    // A agenda e as cenas mandam JSON, porque no firmware da fita a mesma
    // mensagem carrega cor e brilho. Aqui só "ligado" importa, mas ignorar o
    // formato faria o agendamento não acontecer.
    texto.replace(" ", "");
    if (texto.indexOf("\"ligado\":true") >= 0)       definirEstado(true, "mqtt");
    else if (texto.indexOf("\"ligado\":false") >= 0) definirEstado(false, "mqtt");
  }
}

String camposDeTelemetria() {
  // `firmwareVersion()` é a versão do firmware do ESP32-S3 que faz o rádio, e
  // não a deste sketch. Vale subir: quando a rede desta placa se comporta
  // diferente de outra igual, é quase sempre esse número que difere.
  return String(",\"p_ligado\":") + (ligado ? "true" : "false") +
         ",\"p_radio\":\"" + WiFi.firmwareVersion() + "\"";
}

// -------------------------------------------------------------------- ciclo

void setup() {
  pinMode(PINO_SAIDA, OUTPUT);
  pinMode(LED_BUILTIN, OUTPUT);

  // A saída precisa estar num estado conhecido antes do Wi-Fi: conectar leva
  // até trinta segundos, e um relé oscilando esse tempo todo é o que faz uma
  // cafeteira ligar sozinha ao amanhecer quando o roteador demora a subir.
  memoria.begin("aparelho", false);
  ligado = memoria.getBool("ligado", false);
  digitalWrite(PINO_SAIDA, RELE_ATIVO_BAIXO ? !ligado : ligado);

  matriz.begin();
  mostrar(DESENHO_SEM_REDE);

  baseIniciar();

  aplicarNaSaida();
  publicarEstado();
}

void loop() {
  baseAtualizar();

  // O desenho de "sem rede" tem que voltar quando a rede cai, e não só no boot:
  // é o único aviso que esta placa dá sem ninguém abrir o monitor serial.
  static bool tinhaRede = true;
  bool temRede = (WiFi.status() == WL_CONNECTED);
  if (temRede != tinhaRede) {
    tinhaRede = temRede;
    if (temRede) aplicarNaSaida();
    else         mostrar(DESENHO_SEM_REDE);
  }
}
