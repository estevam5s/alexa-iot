#!/usr/bin/env bash
# Configuração compartilhada pelos demais scripts.
set -euo pipefail

export PATH="/opt/homebrew/bin:$PATH"

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Freenove ESP32-WROOM: compatível com o perfil "ESP32 Dev Module".
FQBN="esp32:esp32:esp32"

# Ver o comentário em setup.sh sobre por que não usamos o core 3.x.
VERSAO_CORE="2.0.17"

# O CH340 costuma falhar em 921600 com cabos longos. 460800 é rápido e estável.
VELOCIDADE_UPLOAD="${VELOCIDADE_UPLOAD:-460800}"
VELOCIDADE_MONITOR="115200"

# Pasta com a AlexaIotBase, a biblioteca que os sketches de integração usam.
BIBLIOTECAS_LOCAIS="$RAIZ/firmware/integracoes/biblioteca"

# As integrações compartilham exatamente a mesma receita: C++17 por causa da
# SinricPro, min_spiffs porque TLS mais WebSocket não cabem na partição padrão,
# e a biblioteca local no caminho de busca.
flags_de_integracao() {
  EXTRA_FLAGS=(
    --build-property "compiler.cpp.extra_flags=-std=gnu++17"
    --board-options "PartitionScheme=min_spiffs"
    --libraries "$BIBLIOTECAS_LOCAIS"
  )
}

# Escolhe qual firmware montar. Sem argumento, usa o local (Espalexa).
#   ./scripts/gravar.sh           -> luz-alexa
#   ./scripts/gravar.sh sinric    -> luz-sinric
#   ./scripts/gravar.sh temperatura -> firmware/integracoes/sensor-temperatura
escolher_sketch() {
  local alvo="${1:-alexa}"
  EXTRA_FLAGS=()
  # As placas atuais são todas ESP32 Dev Module; só a ESP32-CAM foge disso.
  FQBN="esp32:esp32:esp32"

  case "$alvo" in
    alexa|luz-alexa|local)
      SKETCH="$RAIZ/firmware/luz-alexa"
      BUILD="$RAIZ/.build"
      ARQ_SECRETS="$SKETCH/secrets.h"
      ;;
    sinric|luz-sinric|remoto)
      SKETCH="$RAIZ/firmware/luz-sinric"
      BUILD="$RAIZ/.build-sinric"
      ARQ_SECRETS="$SKETCH/secrets-sinric.h"
      # A SinricPro 4.x usa std::variant, que é C++17. O core 2.0.17 compila em
      # C++11 por padrão, então o padrão precisa ser forçado aqui.
      EXTRA_FLAGS=(--build-property "compiler.cpp.extra_flags=-std=gnu++17")
      ;;
    completo|luz-completo|tudo)
      SKETCH="$RAIZ/firmware/luz-completo"
      BUILD="$RAIZ/.build-completo"
      ARQ_SECRETS="$SKETCH/secrets-completo.h"
      EXTRA_FLAGS=(--build-property "compiler.cpp.extra_flags=-std=gnu++17")
      ;;
    rgb|luz-rgb|ws2812)
      SKETCH="$RAIZ/firmware/luz-rgb"
      BUILD="$RAIZ/.build-rgb"
      ARQ_SECRETS="$SKETCH/secrets-rgb.h"
      # FastLED somada a SinricPro e TLS passa de 1,3 MB e não cabe na partição
      # padrão. O esquema min_spiffs dá 1,9 MB para a aplicação e mantém OTA.
      #
      # As duas macros da FastLED são o que faz a fita acender; o cabeçalho do
      # luz-rgb.ino conta a história inteira. Resumo: a FastLED 3.10 pergunta por
      # SOC_RMT_SUPPORTED, que só existe do ESP-IDF 5 em diante, conclui que a
      # placa não tem RMT e cai num driver que bate o pino na unha — timing que o
      # Wi-Fi atrapalha e a fita não entende. Precisa ser -D na linha de comando,
      # e não #define no sketch, porque os .cpp da própria FastLED são compilados
      # à parte e também precisam enxergar.
      EXTRA_FLAGS=(
        --build-property "compiler.cpp.extra_flags=-std=gnu++17"
        --board-options "PartitionScheme=min_spiffs"
      )
      ;;
    diagnostico-fita|diag-fita)
      SKETCH="$RAIZ/firmware/diagnostico-fita"
      BUILD="$RAIZ/.build-diag-fita"
      # Sem rede e sem credencial: é só varredura de pino com a FastLED.
      ARQ_SECRETS=""
      EXTRA_FLAGS=()
      ;;
    diagnostico|diag)
      SKETCH="$RAIZ/firmware/diagnostico-rele"
      BUILD="$RAIZ/.build-diag"
      # Não usa rede nem credenciais: é só varredura de pino.
      ARQ_SECRETS=""
      EXTRA_FLAGS=()
      ;;
    cafeteira|cafe)
      SKETCH="$RAIZ/firmware/cafeteira"
      BUILD="$RAIZ/.build-cafeteira"
      ARQ_SECRETS="$SKETCH/secrets-cafeteira.h"
      EXTRA_FLAGS=(--build-property "compiler.cpp.extra_flags=-std=gnu++17")
      ;;
    # --------------------------------------------------------- integrações
    # Aparelhos para as placas que ainda vão chegar. Cada um é uma pasta em
    # firmware/integracoes com o secrets.h próprio; nada aqui toca nos
    # firmwares que já estão gravados.
    temperatura|dht|sensor-temperatura)
      SKETCH="$RAIZ/firmware/integracoes/sensor-temperatura"
      BUILD="$RAIZ/.build-temperatura"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    presenca|pir|sensor-presenca)
      SKETCH="$RAIZ/firmware/integracoes/sensor-presenca"
      BUILD="$RAIZ/.build-presenca"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    fechadura|trava)
      SKETCH="$RAIZ/firmware/integracoes/fechadura"
      BUILD="$RAIZ/.build-fechadura"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    tomada|consumo|tomada-medida)
      SKETCH="$RAIZ/firmware/integracoes/tomada-medida"
      BUILD="$RAIZ/.build-tomada"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    ar|ar-condicionado)
      SKETCH="$RAIZ/firmware/integracoes/ar-condicionado"
      BUILD="$RAIZ/.build-ar"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    ar-descobrir|descobrir-ir)
      SKETCH="$RAIZ/firmware/integracoes/ar-descobrir"
      BUILD="$RAIZ/.build-ar-descobrir"
      # Sketch de bancada: lê o controle remoto e imprime. Não usa rede.
      ARQ_SECRETS=""
      EXTRA_FLAGS=()
      ;;
    camera|cam)
      SKETCH="$RAIZ/firmware/integracoes/camera"
      BUILD="$RAIZ/.build-camera"
      ARQ_SECRETS="$SKETCH/secrets.h"
      # A ESP32-CAM é outra placa: 4 MB de flash com PSRAM, e o perfil padrão
      # dela já deixa 3 MB para a aplicação — min_spiffs aqui só atrapalharia.
      FQBN="esp32:esp32:esp32cam"
      EXTRA_FLAGS=(
        --build-property "compiler.cpp.extra_flags=-std=gnu++17"
        --libraries "$BIBLIOTECAS_LOCAIS"
      )
      ;;
    *)
      echo "Firmware desconhecido: $alvo" >&2
      echo "Placas em uso: alexa, sinric, completo, rgb, cafeteira, diagnostico, diagnostico-fita" >&2
      echo "Integrações:   temperatura, presenca, fechadura, tomada, ar, ar-descobrir, camera" >&2
      exit 1
      ;;
  esac
}

# Descobre a porta do ESP32. Pode ser forçada com:  PORTA=/dev/cu.xxx ./script.sh
detectar_porta() {
  if [[ -n "${PORTA:-}" ]]; then
    echo "$PORTA"
    return
  fi

  local achadas=()
  for p in /dev/cu.usbserial-* /dev/cu.wchusbserial* /dev/cu.SLAB_USBtoUART* /dev/cu.usbmodem*; do
    [[ -e "$p" ]] && achadas+=("$p")
  done

  if [[ ${#achadas[@]} -eq 0 ]]; then
    echo "Nenhuma porta serial encontrada. O ESP32 esta conectado?" >&2
    echo "Dica: use um cabo USB de dados, nao um cabo so de carga." >&2
    exit 1
  fi

  if [[ ${#achadas[@]} -gt 1 ]]; then
    echo "Mais de uma porta encontrada: ${achadas[*]}" >&2
    echo "Escolha uma com:  PORTA=${achadas[0]} $0" >&2
    exit 1
  fi

  echo "${achadas[0]}"
}

# Senha e hostname do OTA saem do próprio .ino, que já é onde estão definidos.
# Ler daqui evita uma segunda cópia que envelhece sem ninguém perceber.
ler_ota() {
  local arquivo
  arquivo="$(ls "$SKETCH"/*.ino | head -1)"
  SENHA_OTA="$(sed -n 's/^#define SENHA_OTA "\(.*\)"$/\1/p' "$arquivo" | head -1)"
  HOSTNAME_OTA="$(sed -n 's/^#define HOSTNAME "\(.*\)"$/\1/p' "$arquivo" | head -1)"

  if [[ -z "$SENHA_OTA" ]]; then
    echo "Este firmware nao tem OTA: $(basename "$SKETCH")" >&2
    exit 1
  fi
}

# Caminho do espota.py do core instalado. A versao vem de VERSAO_CORE para os
# dois nunca saírem de sincronia.
caminho_espota() {
  local p="$HOME/Library/Arduino15/packages/esp32/hardware/esp32/$VERSAO_CORE/tools/espota.py"
  if [[ ! -f "$p" ]]; then
    echo "espota.py nao encontrado em $p" >&2
    echo "Rode ./scripts/setup.sh para instalar o core do ESP32." >&2
    exit 1
  fi
  echo "$p"
}

conferir_secrets() {
  # Firmware de diagnóstico não tem credenciais para conferir.
  [[ -z "${ARQ_SECRETS:-}" ]] && return 0

  if [[ ! -f "$ARQ_SECRETS" ]]; then
    echo "Falta o arquivo $ARQ_SECRETS" >&2
    echo "Crie a partir do exemplo ao lado e preencha." >&2
    exit 1
  fi

  if grep -q "NOME_DA_SUA_REDE" "$ARQ_SECRETS"; then
    echo "O Wi-Fi ainda nao foi configurado em $ARQ_SECRETS" >&2
    if [[ "$SKETCH" == *"/integracoes/"* ]]; then
      echo "Preencha WIFI_SSID e WIFI_PASS nesse arquivo." >&2
    else
      echo "Rode:  ./scripts/wifi.sh" >&2
    fi
    exit 1
  fi
}
