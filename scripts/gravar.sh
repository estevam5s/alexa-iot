#!/usr/bin/env bash
# Compila e grava no ESP32.
#
#   ./scripts/gravar.sh              firmware local (Espalexa), por cabo
#   ./scripts/gravar.sh sinric       firmware remoto (Sinric Pro), por cabo
#   ./scripts/gravar.sh completo     relé com Alexa, MQTT e Supabase
#   ./scripts/gravar.sh rgb          fita WS2812B endereçável
#   ./scripts/gravar.sh cafeteira    a segunda placa
#
# Pela rede, sem cabo (o IP aparece no painel, em Dispositivos):
#
#   ./scripts/gravar.sh completo ota 192.168.0.50
#
# Com duas placas ligadas ao mesmo computador, diga qual porta usar:
#
#   PORTA=/dev/cu.usbserial-10 ./scripts/gravar.sh cafeteira
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

escolher_sketch "${1:-alexa}"
conferir_secrets

modo="${2:-usb}"

if [[ "$modo" == "ota" || "$modo" == "rede" ]]; then
  ip="${3:-${IP:-}}"
  if [[ -z "$ip" ]]; then
    echo "Informe o IP da placa:  ./scripts/gravar.sh ${1:-alexa} ota 192.168.0.50" >&2
    echo "O IP aparece no painel, no cartao do dispositivo." >&2
    exit 1
  fi

  ler_ota
  espota="$(caminho_espota)"

  echo "==> compilando $(basename "$SKETCH")"
  arduino-cli compile \
    --fqbn "$FQBN" \
    --build-path "$BUILD" \
    ${EXTRA_FLAGS[@]+"${EXTRA_FLAGS[@]}"} \
    "$SKETCH"

  binario="$BUILD/$(basename "$SKETCH").ino.bin"
  [[ -f "$binario" ]] || { echo "Binario nao encontrado em $binario" >&2; exit 1; }

  echo "==> enviando para $ip pela rede (host $HOSTNAME_OTA)"
  # A placa precisa estar na mesma rede e com o firmware atual rodando: o OTA é
  # servido pelo próprio firmware. Se ela estiver travada, só resta o cabo.
  python3 "$espota" -i "$ip" -p 3232 -a "$SENHA_OTA" -f "$binario" -r

  echo
  echo "Enviado. A placa reinicia sozinha em alguns segundos."
  exit 0
fi

porta="$(detectar_porta)"
echo "==> gravando $(basename "$SKETCH") em $porta"

# Se travar em "Connecting....", segure o botao BOOT da placa ate comecar a subir.
arduino-cli compile \
  --fqbn "$FQBN" \
  --build-path "$BUILD" \
  --upload \
  --port "$porta" \
  --board-options UploadSpeed="$VELOCIDADE_UPLOAD" \
  ${EXTRA_FLAGS[@]+"${EXTRA_FLAGS[@]}"} \
  "$SKETCH"

echo
echo "Gravado. Veja o log com:  ./scripts/monitor.sh"
