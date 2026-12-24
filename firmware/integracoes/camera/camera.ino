/**
 * Câmera de segurança — ESP32-CAM (AI Thinker) com vídeo na rede local.
 *
 * Placa: ESP32-CAM. Não serve para ESP8266 nem Arduino: só o ESP32 com PSRAM
 * dá conta de capturar e mandar JPEG.
 *
 * O vídeo fica na rede local, e isso é decisão, não limitação. Mandar imagem de
 * dentro de casa para uma nuvem de terceiro é uma escolha com consequência: o
 * resto do projeto sobe temperatura e estado de relé, coisas que não valem nada
 * se vazarem. Aqui o fluxo é MJPEG direto do ESP para quem estiver na mesma
 * rede — de fora, o caminho é VPN, não abrir porta no roteador.
 *
 *   http://<ip-da-placa>/         página com a imagem
 *   http://<ip-da-placa>/foto     um JPEG
 *   http://<ip-da-placa>/stream   fluxo MJPEG (é o que a página usa)
 *
 * O ESP32-CAM não tem USB. Para gravar:
 *
 *   1. Adaptador FTDI: 5V no 5V, GND no GND, TX do FTDI no U0R, RX no U0T.
 *   2. Ligue IO0 no GND para entrar em modo de gravação.
 *   3. Aperte o botão de reset da plaquinha.
 *   4. Grave, tire o fio de IO0 e aperte reset de novo.
 *
 * O FTDI precisa estar em 5V. Em 3,3V a câmera reinicia sozinha na hora de
 * capturar, porque o sensor puxa corrente demais na inicialização.
 *
 * Grave com  ./scripts/gravar.sh camera  — o script já usa o perfil esp32cam,
 * que é outro do resto do projeto: 3 MB para a aplicação, sem min_spiffs.
 * Compilado assim, o firmware ocupa 1,03 MB (34%).
 *
 * Na Alexa: device do tipo "Camera" no Sinric Pro, que aceita "mostrar a câmera
 * da sala" num Echo Show. O fluxo continua saindo da placa; o Sinric só faz a
 * ponte de sinalização.
 *
 * Bibliotecas: nenhuma extra — esp_camera vem no core do ESP32. SinricPro é
 * opcional e só entra se houver device id.
 */

#define APARELHO "camera"

#include "secrets.h"
#include <AlexaIotBase.h>

#include <WebServer.h>
#include "esp_camera.h"

#include <SinricPro.h>
#include <SinricProCamera.h>

// -------------------------------------------------- pinagem do AI Thinker

// Esta é a pinagem do módulo mais comum. Outros modelos (Wrover, M5, TTGO) têm
// pinagem diferente e não funcionam com estes números.
#define PWDN_GPIO_NUM   32
#define RESET_GPIO_NUM  -1
#define XCLK_GPIO_NUM    0
#define SIOD_GPIO_NUM   26
#define SIOC_GPIO_NUM   27
#define Y9_GPIO_NUM     35
#define Y8_GPIO_NUM     34
#define Y7_GPIO_NUM     39
#define Y6_GPIO_NUM     36
#define Y5_GPIO_NUM     21
#define Y4_GPIO_NUM     19
#define Y3_GPIO_NUM     18
#define Y2_GPIO_NUM      5
#define VSYNC_GPIO_NUM  25
#define HREF_GPIO_NUM   23
#define PCLK_GPIO_NUM   22

#define PINO_LED_FLASH   4   // o LED branco forte da plaquinha

// ------------------------------------------------------------------ estado

WebServer servidor(80);

bool ligada = true;
bool flashAceso = false;
uint32_t quadrosEnviados = 0;

static const char *LIMITE = "quadro-alexaiot";

// ------------------------------------------------------------------ câmera

bool iniciarCamera() {
  camera_config_t cfg = {};
  cfg.ledc_channel = LEDC_CHANNEL_0;
  cfg.ledc_timer = LEDC_TIMER_0;
  cfg.pin_d0 = Y2_GPIO_NUM;
  cfg.pin_d1 = Y3_GPIO_NUM;
  cfg.pin_d2 = Y4_GPIO_NUM;
  cfg.pin_d3 = Y5_GPIO_NUM;
  cfg.pin_d4 = Y6_GPIO_NUM;
  cfg.pin_d5 = Y7_GPIO_NUM;
  cfg.pin_d6 = Y8_GPIO_NUM;
  cfg.pin_d7 = Y9_GPIO_NUM;
  cfg.pin_xclk = XCLK_GPIO_NUM;
  cfg.pin_pclk = PCLK_GPIO_NUM;
  cfg.pin_vsync = VSYNC_GPIO_NUM;
  cfg.pin_href = HREF_GPIO_NUM;
  cfg.pin_sccb_sda = SIOD_GPIO_NUM;
  cfg.pin_sccb_scl = SIOC_GPIO_NUM;
  cfg.pin_pwdn = PWDN_GPIO_NUM;
  cfg.pin_reset = RESET_GPIO_NUM;
  cfg.xclk_freq_hz = 20000000;
  cfg.pixel_format = PIXFORMAT_JPEG;

  // Com PSRAM dá para segurar dois quadros e mandar em SVGA; sem ela, o quadro
  // grande não cabe na RAM e a placa reinicia no primeiro acesso.
  if (psramFound()) {
    cfg.frame_size = FRAMESIZE_SVGA;   // 800x600
    cfg.jpeg_quality = 12;             // menor = melhor, e maior o arquivo
    cfg.fb_count = 2;
    cfg.grab_mode = CAMERA_GRAB_LATEST;
  } else {
    Serial.println("[camera] sem PSRAM: caindo para resolução menor");
    cfg.frame_size = FRAMESIZE_VGA;    // 640x480
    cfg.jpeg_quality = 15;
    cfg.fb_count = 1;
    cfg.grab_mode = CAMERA_GRAB_WHEN_EMPTY;
  }
  cfg.fb_location = CAMERA_FB_IN_PSRAM;

  esp_err_t erro = esp_camera_init(&cfg);
  if (erro != ESP_OK) {
    Serial.printf("[camera] não iniciou (0x%x) — confira a fita flex e o 5V\n", erro);
    return false;
  }

  sensor_t *s = esp_camera_sensor_get();
  if (s) {
    // O OV2640 do AI Thinker sai de fábrica espelhado e um pouco escuro.
    s->set_vflip(s, 1);
    s->set_brightness(s, 1);
    s->set_saturation(s, 0);
  }

  Serial.println("[camera] pronta");
  return true;
}

// ---------------------------------------------------------------- rotas web

void rotaFoto() {
  if (!ligada) {
    servidor.send(503, "text/plain", "camera desligada");
    return;
  }

  camera_fb_t *quadro = esp_camera_fb_get();
  if (!quadro) {
    servidor.send(500, "text/plain", "falha na captura");
    return;
  }

  servidor.setContentLength(quadro->len);
  servidor.send(200, "image/jpeg", "");
  servidor.sendContent(reinterpret_cast<const char *>(quadro->buf), quadro->len);
  esp_camera_fb_return(quadro);
}

void rotaStream() {
  WiFiClient cliente = servidor.client();

  String cabecalho = "HTTP/1.1 200 OK\r\n";
  cabecalho += "Content-Type: multipart/x-mixed-replace; boundary=";
  cabecalho += LIMITE;
  cabecalho += "\r\nCache-Control: no-cache\r\n\r\n";
  cliente.print(cabecalho);

  // Fica aqui enquanto o navegador estiver ouvindo. É um laço bloqueante de
  // propósito: uma câmera com dois espectadores simultâneos num ESP32 entrega
  // dois fluxos ruins em vez de um bom.
  while (cliente.connected() && ligada) {
    camera_fb_t *quadro = esp_camera_fb_get();
    if (!quadro) break;

    cliente.printf("--%s\r\nContent-Type: image/jpeg\r\nContent-Length: %u\r\n\r\n",
                   LIMITE, quadro->len);
    cliente.write(quadro->buf, quadro->len);
    cliente.print("\r\n");
    esp_camera_fb_return(quadro);

    quadrosEnviados++;
    delay(30);  // segura em torno de 20 quadros por segundo e deixa o Wi-Fi respirar
  }

  cliente.stop();
}

void rotaRaiz() {
  // Página mínima de propósito: quem quiser interface bonita usa o painel, que
  // embute este mesmo endereço. Aqui é só para conferir que a câmera funciona.
  String html =
      "<!doctype html><meta charset=utf-8><meta name=viewport "
      "content='width=device-width,initial-scale=1'>"
      "<title>" APARELHO "</title>"
      "<style>body{margin:0;background:#111;color:#eee;font:14px system-ui;"
      "display:grid;place-items:center;min-height:100vh;gap:12px}"
      "img{max-width:100%;border-radius:8px}</style>"
      "<img src='/stream' alt='camera'>"
      "<p>" APARELHO " — <a style='color:#8ab4ff' href='/foto'>foto</a></p>";
  servidor.send(200, "text/html", html);
}

void rotaFlash() {
  flashAceso = !flashAceso;
  digitalWrite(PINO_LED_FLASH, flashAceso ? HIGH : LOW);
  servidor.send(200, "text/plain", flashAceso ? "aceso" : "apagado");
}

// -------------------------------------------------------------- o contrato

String camposDeTelemetria() {
  return String(",\"p_ligada\":") + (ligada ? "true" : "false") +
         ",\"p_quadros\":" + String(quadrosEnviados);
}

void aoReceberComando(const String &topico, const String &carga) {
  if (carga.indexOf("ligar") >= 0) ligada = true;
  else if (carga.indexOf("desligar") >= 0) ligada = false;
  else if (carga.indexOf("flash") >= 0) {
    flashAceso = !flashAceso;
    digitalWrite(PINO_LED_FLASH, flashAceso ? HIGH : LOW);
  }
  basePublicar("estado", String("{\"ligada\":") + (ligada ? "true" : "false") + "}");
}

bool aoLigarDesligar(const String &id, bool &estado) {
  ligada = estado;
  Serial.printf("[camera] %s pela Alexa\n", estado ? "ligada" : "desligada");
  return true;
}

bool aoPedirFoto(const String &id) {
  camera_fb_t *quadro = esp_camera_fb_get();
  if (!quadro) return false;

  SinricProCamera &camera = SinricPro[SINRIC_DEVICE_ID];
  int resposta = camera.sendSnapshot(quadro->buf, quadro->len);
  esp_camera_fb_return(quadro);

  Serial.printf("[sinric] foto enviada (%d)\n", resposta);
  return resposta == 200;
}

// -------------------------------------------------------------------- ciclo

void setup() {
  // O flash é forte o bastante para cegar quem estiver na frente. Começa
  // apagado, e explicitamente: o GPIO 4 flutua na energização.
  pinMode(PINO_LED_FLASH, OUTPUT);
  digitalWrite(PINO_LED_FLASH, LOW);

  baseIniciar();

  if (!iniciarCamera()) {
    Serial.println("[camera] seguindo sem vídeo; a telemetria continua");
  }

  servidor.on("/", rotaRaiz);
  servidor.on("/foto", rotaFoto);
  servidor.on("/stream", rotaStream);
  servidor.on("/flash", rotaFlash);
  servidor.begin();
  Serial.printf("[web] http://%s/\n", WiFi.localIP().toString().c_str());

  basePublicar("endereco", String("{\"stream\":\"http://") +
                               WiFi.localIP().toString() + "/stream\"}");

  if (strlen(SINRIC_DEVICE_ID) > 0) {
    SinricProCamera &camera = SinricPro[SINRIC_DEVICE_ID];
    camera.onPowerState(aoLigarDesligar);
    camera.onSnapshot(aoPedirFoto);
    SinricPro.onConnected([]() { Serial.println("[sinric] conectado"); });
    SinricPro.begin(SINRIC_APP_KEY, SINRIC_APP_SECRET);
  } else {
    Serial.println("[sinric] sem device id: vídeo só na rede local");
  }
}

void loop() {
  baseAtualizar();
  servidor.handleClient();
  if (strlen(SINRIC_DEVICE_ID) > 0) SinricPro.handle();
}
