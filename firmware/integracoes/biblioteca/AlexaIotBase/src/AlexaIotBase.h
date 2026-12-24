#pragma once
// ---------------------------------------------------------------------------
// Base comum dos aparelhos do AlexaIoT.
//
// Wi-Fi, MQTT, telemetria e gravação pela rede são iguais em todo aparelho do
// projeto. O que muda de um para o outro é o que se liga no GPIO e qual
// capacidade ele anuncia para a Alexa. Esta biblioteca carrega a parte
// repetida, e cada sketch fica só com a sua diferença — normalmente umas
// quarenta linhas.
//
// É header-only de propósito: assim ela enxerga o secrets.h do sketch, que é
// justamente o arquivo que não pode ser versionado.
//
// Qual placa está embaixo não é assunto deste arquivo: quem sabe disso é o
// `placas.h` ao lado, e acrescentar uma placa é acrescentar um bloco lá. Hoje
// entram ESP32 (com S2, S3, C3 e a CAM), ESP8266 e Arduino UNO R4 WiFi.
//
// O que a placa precisa ter é rede própria. Arduino Uno, Nano e Mega continuam
// de fora, e não por falta de camada de compatibilidade: eles não têm rádio.
// Para esses o caminho é ligar num ESP por serial, e cada sketch que faz
// sentido nessa forma explica como no próprio cabeçalho.
//
// Nem toda placa faz tudo. `PLACA_TEM_SINRIC` e `PLACA_TEM_OTA` dizem, em
// tempo de compilação, se a voz direta e a gravação pela rede existem ali — e
// o sketch consulta em vez de supor. O comando pelo painel e pelo aplicativo é
// MQTT, e esse funciona em todas.
//
// Uso:
//
//   #define APARELHO "sensor-temperatura"
//   #include "secrets.h"
//   #include <AlexaIotBase.h>
//
//   void aoReceberComando(const String &t, const String &c) { }
//   String camposDeTelemetria() { return ""; }
//
//   void setup() { baseIniciar(); }
//   void loop()  { baseAtualizar(); }
//
// Nada aqui altera o firmware das placas que já estão gravadas: a fita e a
// cafeteira continuam com o código delas, em outras pastas.
// ---------------------------------------------------------------------------

#include "placas.h"
#include <PubSubClient.h>

#ifndef APARELHO
  #error "Defina APARELHO antes de incluir a AlexaIotBase."
#endif

// De quanto em quanto tempo a leitura sobe para o banco. Um sketch pode
// diminuir isso antes do include — sensor de presença, por exemplo, não espera
// um minuto para contar que alguém entrou.
#ifndef INTERVALO_TELEMETRIA_MS
  #define INTERVALO_TELEMETRIA_MS 60000UL
#endif

// Numa placa sem gravação pela rede o `secrets.h` não define senha de OTA, e
// não deve mesmo: pedir um segredo que a placa não usa é como ele acaba
// preenchido com o de outro aparelho. A chamada continua existindo porque o
// ciclo da base é o mesmo em todas — só que lá ela não faz nada.
#ifndef SENHA_OTA
  #define SENHA_OTA ""
#endif

// --------------------------------------------------------------- o contrato

/** O sketch decide o que fazer com o comando que chegou pelo MQTT. */
void aoReceberComando(const String &topico, const String &carga);

/**
 * O sketch acrescenta os campos dele à telemetria.
 * Devolva algo como `,"p_temperatura":23.4` — com a vírgula na frente, ou
 * string vazia se não houver nada a dizer.
 */
String camposDeTelemetria();

// ------------------------------------------------------------------- estado

static WiFiClient   baseRedeMqtt;
static PubSubClient baseMqtt(baseRedeMqtt);
static uint32_t     baseUltimaTelemetria = 0;
static uint32_t     baseUltimaTentativaMqtt = 0;
static uint32_t     baseQuedasDeWifi = 0;

// -------------------------------------------------------------------- Wi-Fi

inline bool baseConectarWifi() {
  // `WiFi.mode(WIFI_STA)` é da API do ESP e não existe no R4, onde o rádio já
  // sobe como estação. `WiFi.begin` é o que as três têm em comum.
#if defined(ESP32) || defined(ESP8266)
  WiFi.mode(WIFI_STA);
#endif
  placaDefinirNome(APARELHO);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  placaLog("[wifi] conectando em \"%s\"", WIFI_SSID);
  uint32_t inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < 30000) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    // `WL_CONNECTED` quer dizer "associado ao ponto de acesso", e não "tenho
    // endereço": o DHCP ainda está acontecendo. No ESP32 a diferença some no
    // ruído; no UNO R4 WiFi, onde o pedido atravessa a serial até o ESP32-S3, a
    // placa anunciava `IP 0.0.0.0`, tentava o MQTT e falhava com estado -2 —
    // um erro que parece do broker e é de pressa.
    //
    // Cinco segundos, e não um laço sem fim: se o DHCP não responder, seguir em
    // frente e deixar a reconexão do MQTT insistir é melhor que travar o boot.
    uint32_t limite = millis() + 5000;
    while (WiFi.localIP() == INADDR_NONE && millis() < limite) delay(100);

    placaLog("[wifi] IP %s, sinal %ld dBm\n",
             WiFi.localIP().toString().c_str(), (long)WiFi.RSSI());
    return true;
  }

  // Reiniciar é melhor que ficar num laço mudo. O aparelho vai estar atrás de
  // um móvel, e quem reinicia lá é a tomada: uma placa que se reinicia sozinha
  // volta quando o roteador voltar, sem ninguém precisar levantar.
  Serial.println("[wifi] nao conectou, reiniciando");
  delay(3000);
  placaReiniciar();
  return false;
}

// ---------------------------------------------------------------------- MQTT

inline String baseTopico(const char *sufixo) {
  return String(MQTT_BASE) + "/" + sufixo;
}

inline void baseCallbackMqtt(char *topico, byte *dados, unsigned int tamanho) {
  String carga;
  carga.reserve(tamanho + 1);
  for (unsigned int i = 0; i < tamanho; i++) carga += (char)dados[i];
  placaLog("[mqtt] %s <- %s\n", topico, carga.c_str());
  aoReceberComando(String(topico), carga);
}

inline void baseConectarMqtt() {
  if (baseMqtt.connected()) return;
  if (baseUltimaTentativaMqtt && millis() - baseUltimaTentativaMqtt < 5000) return;
  baseUltimaTentativaMqtt = millis();

  // O MAC vem do `placas.h`: no ESP ele já sai como String, no R4 é um vetor
  // de seis bytes. O id do MQTT precisa ser único e estável, e o MAC é as duas
  // coisas sem depender de ninguém cadastrar nada.
  String id = String(APARELHO) + "-" + placaMac();
  String presenca = baseTopico("online");

  // Last will retido: se a placa cair sem se despedir, quem publica "offline" é
  // o próprio broker. Sem isso o painel mostraria o aparelho ligado até alguém
  // reparar que a última telemetria é de meia hora atrás.
  if (baseMqtt.connect(id.c_str(), MQTT_USER, MQTT_PASS,
                       presenca.c_str(), 1, true, "offline")) {
    baseMqtt.publish(presenca.c_str(), "online", true);
    baseMqtt.subscribe(baseTopico("comando").c_str());
    placaLog("[mqtt] conectado como %s\n", id.c_str());
  } else {
    placaLog("[mqtt] falhou (estado %d)\n", baseMqtt.state());
  }
}

inline void basePublicar(const char *sufixo, const String &carga, bool reter = true) {
  if (baseMqtt.connected()) {
    baseMqtt.publish(baseTopico(sufixo).c_str(), carga.c_str(), reter);
  }
}

// ---------------------------------------------------------------- telemetria

/**
 * Manda a leitura para o Supabase.
 *
 * Vai com o token do aparelho, não com a chave de serviço. Se este firmware for
 * lido da flash por alguém, o que se perde é um aparelho, não a base inteira.
 */
inline void baseEnviarTelemetria() {
  if (WiFi.status() != WL_CONNECTED) return;

  // `registrar_telemetria_extra`, e não `registrar_telemetria`. A da fita tem
  // parâmetros de cor, brilho e efeito, e o PostgREST resolve função pelo
  // conjunto exato de nomes: qualquer campo a mais e ele devolve 404 sem
  // explicar. Como cada aparelho daqui mede uma coisa diferente, o que varia
  // vai num único jsonb — assim aparelho novo não muda assinatura nenhuma.
  String url = String(SUPABASE_URL) + "/rest/v1/rpc/registrar_telemetria_extra";

  // O sketch continua devolvendo `,"p_algo":valor` como sempre — o contrato
  // dele não mudou. Quem embrulha em objeto é aqui, para não haver catorze
  // sketches para editar toda vez que o formato do banco mudar.
  String extras = camposDeTelemetria();
  String comoObjeto = extras.length() > 1
                          ? String(",\"p_extra\":{") + extras.substring(1) + "}"
                          : "";

  // `p_heap_livre` mede coisas diferentes conforme a placa, e o nome do campo
  // não muda porque a coluna do banco não pode mudar: no ESP é o heap livre, no
  // R4 é a folga entre o topo do heap e a pilha. Nos dois casos é "quanta RAM
  // ainda dá para pedir", que é o que o gráfico do painel quer dizer.
  String corpo = String("{\"p_token\":\"") + DEVICE_TOKEN + "\"" +
                 ",\"p_rssi\":" + String((long)WiFi.RSSI()) +
                 ",\"p_heap_livre\":" + String(placaMemoriaLivre()) +
                 ",\"p_uptime_ms\":" + String(millis()) +
                 ",\"p_ip\":\"" + WiFi.localIP().toString() + "\"" +
                 comoObjeto + "}";

  int codigo = placaPostJson(url, SUPABASE_ANON, corpo);
  if (codigo >= 200 && codigo < 300) placaLog("[supabase] ok %d\n", codigo);
  else placaLog("[supabase] recusou %d\n", codigo);
}

// ----------------------------------------------------------------------- OTA

// --------------------------------------------------------------------- ciclo

inline void baseIniciar() {
  Serial.begin(115200);
  delay(300);
  // O banner é o que o `projeto-da-placa.sh` lê para saber o que está gravado,
  // e agora ele diz também em que placa — a mesma pasta de sketch compila para
  // três arquiteturas, e o nome do aparelho sozinho deixou de bastar.
  placaLog("\n\n=== %s em %s ===\n", APARELHO, PLACA_NOME);

  baseConectarWifi();
  placaIniciarOta(APARELHO, SENHA_OTA);

  baseMqtt.setServer(MQTT_HOST, MQTT_PORT);
  baseMqtt.setCallback(baseCallbackMqtt);
  baseMqtt.setBufferSize(768);
  baseConectarMqtt();

  baseEnviarTelemetria();
  baseUltimaTelemetria = millis();
}

inline void baseAtualizar() {
  placaAtenderOta();

  if (WiFi.status() != WL_CONNECTED) {
    baseQuedasDeWifi++;
    placaLog("[wifi] caiu (%u vez)\n", (unsigned)baseQuedasDeWifi);
    baseConectarWifi();
  }

  baseConectarMqtt();
  baseMqtt.loop();

  if (millis() - baseUltimaTelemetria >= INTERVALO_TELEMETRIA_MS) {
    baseUltimaTelemetria = millis();
    baseEnviarTelemetria();
  }
}
