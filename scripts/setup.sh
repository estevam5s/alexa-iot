#!/usr/bin/env bash
# Instala tudo que é preciso para compilar e gravar o firmware.
# Pode rodar mais de uma vez sem problema.
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

if ! command -v arduino-cli >/dev/null 2>&1; then
  echo "==> instalando arduino-cli"
  brew install arduino-cli
fi

echo "==> registrando o indice de placas da Espressif"
arduino-cli config init --overwrite >/dev/null 2>&1 || true
arduino-cli config add board_manager.additional_urls \
  https://espressif.github.io/arduino-esp32/package_esp32_index.json >/dev/null 2>&1 || true
arduino-cli core update-index

# Versão fixa de propósito. O core 3.x baixa toolchain de todas as variantes
# (C3, C5, C6, H2, P4, S2, S3 e Matter) e passa de 8 GB. O 2.0.17 ocupa cerca
# de 2 GB, cobre o ESP32-WROOM e é o mais rodado com a Espalexa.
echo "==> instalando o core esp32 $VERSAO_CORE (cerca de 2 GB na primeira vez)"
arduino-cli core install "esp32:esp32@$VERSAO_CORE"

# O core do Arduino UNO R4 WiFi. São cerca de 500 MB, quase tudo compilador de
# ARM — bem menos que o do ESP, mas o disco desta máquina vive perto de 100% e
# quinhentos megabytes já travaram gravação no meio.
#
# Fica opcional de propósito: quem só tem ESP32 na gaveta não deve pagar por um
# toolchain que não vai usar. `SEM_RENESAS=1 ./scripts/setup.sh` pula.
if [[ -z "${SEM_RENESAS:-}" ]]; then
  livre_gb="$(df -g / | awk 'NR==2 {print $4}')"
  if [[ "${livre_gb:-0}" -lt 3 ]]; then
    echo "==> pulando o core do UNO R4: só ${livre_gb} GB livres no disco"
    echo "    libere espaço e rode de novo, ou use SEM_RENESAS=1 para não ver este aviso"
  else
    echo "==> instalando o core arduino:renesas_uno (UNO R4 WiFi, cerca de 500 MB)"
    arduino-cli core install "arduino:renesas_uno"
  fi
fi

# O staging guarda os .tar.gz já extraídos. Sem serventia depois da instalação.
rm -rf "$HOME/Library/Arduino15/staging"

echo "==> instalando bibliotecas"
arduino-cli lib install "Espalexa"

echo "==> instalando SinricPro (firmware da fase remota)"
arduino-cli lib install "SinricPro"

# A FastLED fica presa na 3.7.8, e a versão importa: a 3.10 pergunta por
# SOC_RMT_SUPPORTED, que só existe do ESP-IDF 5 em diante. No core 2.0.17 essa
# macro não existe, a FastLED conclui que a placa não tem RMT e cai num driver
# que bate o pino na unha -- timing que o Wi-Fi atrapalha e a fita não entende,
# sem erro em lugar nenhum. E o driver RMT4 da 3.10, que seria a saída, nem
# compila. O cabeçalho do firmware/luz-rgb/luz-rgb.ino conta a história inteira.
echo "==> instalando FastLED 3.7.8 (fita endereçável; a versão é proposital)"
arduino-cli lib install "FastLED@3.7.8"

# Usada pelos aparelhos novos em firmware/integracoes.
echo "==> instalando PubSubClient e ArduinoJson"
arduino-cli lib install "PubSubClient" "ArduinoJson"

# Usado pelo scripts/boot.py, que reseta a placa e mostra o log desde o inicio.
echo "==> instalando pyserial"
python3 -m pip install --quiet pyserial || \
  echo "aviso: pyserial nao instalou. O boot.py nao vai funcionar, o resto sim."

if [[ ! -f "$SKETCH/secrets.h" ]]; then
  cp "$SKETCH/secrets.h.example" "$SKETCH/secrets.h"
  echo
  echo "Criei firmware/luz-alexa/secrets.h a partir do exemplo."
  echo "Abra o arquivo e preencha WIFI_SSID, WIFI_PASS e API_TOKEN antes de gravar."
fi

echo
echo "Pronto. Proximo passo:  ./scripts/gravar.sh"
