# Integrações

Firmware pronto para as placas que ainda vão chegar. Cada pasta é um aparelho
independente: placa própria, device próprio no Sinric, namespace MQTT próprio.

**Nada aqui altera as placas que já estão gravadas.** A fita (`firmware/luz-rgb`)
e a cafeteira (`firmware/cafeteira`) continuam com o código delas, em outras
pastas, sem uma linha modificada.

## O que tem

| Pasta | Aparelho | Placa | Componente principal | Alexa |
|---|---|---|---|---|
| `sensor-temperatura` | temperatura e umidade | ESP32 ou ESP8266 | DHT22 | Temperature Sensor |
| `sensor-presenca` | presença | ESP32 ou ESP8266 | HC-SR501 ou RCWL-0516 | Motion Sensor |
| `fechadura` | fechadura elétrica | ESP32 ou ESP8266 | solenoide 12V por relé | Lock |
| `tomada-medida` | tomada medindo consumo | ESP32 (ou ESP8266) | relé + PZEM-004T v3 | Switch + Power Sensor |
| `ar-condicionado` | ar-condicionado | ESP32 ou ESP8266 | LED infravermelho | Window AC Unit |
| `ar-descobrir` | bancada: descobre o protocolo do controle | ESP32 ou ESP8266 | receptor TSOP4838 | — |
| `camera` | câmera | ESP32-CAM | OV2640 embutido | Camera |

## A parte que não se repete

`biblioteca/AlexaIotBase` carrega o que é igual em todo aparelho do projeto:
Wi-Fi com reconexão, MQTT com *last will*, telemetria no Supabase e gravação
pela rede. Cada sketch implementa só duas funções — o que fazer com um comando
que chegou e o que acrescentar à telemetria — e fica com umas quarenta linhas
próprias.

É header-only de propósito: assim ela enxerga o `secrets.h` do sketch, que é
justamente o arquivo que não vai para o repositório.

## Antes de gravar

Cada pasta tem um `secrets.h.example`. Copie para `secrets.h` na mesma pasta e
preencha; o `.gitignore` já cobre `firmware/**/secrets.h`.

```bash
cp firmware/integracoes/sensor-temperatura/secrets.h{.example,}
```

## Gravar

```bash
./scripts/gravar.sh temperatura     # sensor-temperatura
./scripts/gravar.sh presenca        # sensor-presenca
./scripts/gravar.sh fechadura
./scripts/gravar.sh tomada          # tomada-medida
./scripts/gravar.sh ar              # ar-condicionado
./scripts/gravar.sh ar-descobrir    # bancada, sem rede
./scripts/gravar.sh camera          # ESP32-CAM, outro perfil de placa
```

Depois da primeira gravação por cabo, o resto vai pela rede:

```bash
./scripts/gravar.sh temperatura ota 192.168.0.55
```

## O que foi verificado e o que não foi

Compilam sem aviso para `esp32:esp32:esp32` com o core 2.0.17, C++17 e
`min_spiffs` — a mesma receita do resto do projeto. Tamanhos medidos:

| Sketch | Flash | RAM global |
|---|---|---|
| `sensor-temperatura` | 964.961 B (49%) | 51.936 B |
| `sensor-presenca` | 962.621 B (48%) | 51.904 B |
| `fechadura` | 962.965 B (48%) | 51.920 B |
| `tomada-medida` | 966.877 B (49%) | 51.984 B |
| `ar-condicionado` | 1.090.329 B (55%) | 52.032 B |
| `ar-descobrir` | 453.293 B (23%) | 22.048 B |
| `camera` | 1.080.833 B (34% do perfil esp32cam) | 56.900 B |

**Não foram testados em hardware**, porque as placas e os sensores ainda não
foram comprados. Compilar prova que o código está correto para o compilador, não
que o fio está no pino certo — o primeiro teste de cada um vai apontar alguma
coisa, e é normal.

**Não foram compilados para ESP8266.** O core do ESP8266 não está instalado
nesta máquina (o disco está em 93%). A base foi escrita com as diferenças
tratadas (`ESP8266WiFi.h`, `WiFi.hostname`, `SoftwareSerial` no PZEM), mas isso
é cuidado de escrita, não verificação. Antes de confiar num ESP8266, rode:

```bash
arduino-cli core install esp8266:esp8266
arduino-cli compile --fqbn esp8266:esp8266:nodemcuv2 \
  --libraries firmware/integracoes/biblioteca \
  firmware/integracoes/sensor-temperatura
```

## Arduino Uno, Nano e Mega

Não servem para estes sketches: não têm rede, e a base inteira depende disso. O
`#error` no topo da biblioteca avisa em vez de deixar o erro aparecer mais
tarde e confuso.

O caminho para um Arduino é ele virar só o sensor e mandar a leitura por serial
para um ESP, que fala com a rede. Faz sentido quando o Arduino já está no lugar
com um *shield* que o ESP não tem.

## Bibliotecas necessárias

```bash
arduino-cli lib install "DHT sensor library" "Adafruit Unified Sensor" \
  "PZEM004Tv30" "IRremoteESP8266"
```

`SinricPro`, `PubSubClient` e `ArduinoJson` já estão instaladas pelo
`scripts/setup.sh`. A câmera não precisa de biblioteca extra: `esp_camera` vem
no core do ESP32.

## Conta do Sinric Pro

A conta gratuita aceita três aparelhos. Com a fita e a cafeteira já ocupando
dois, sobra um. Acima disso é assinar ou controlar os extras só pelo painel e
pelo app, sem voz — os sketches funcionam com `SINRIC_DEVICE_ID` vazio
exatamente para esse caso.
