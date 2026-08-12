#!/usr/bin/env bash
# Compila e grava no ESP32 conectado por USB.
#   ./scripts/gravar.sh          firmware local (Espalexa)
#   ./scripts/gravar.sh sinric   firmware remoto (Sinric Pro)
#
# Os dois usam o mesmo pino de relé. Grave um de cada vez: o último gravado é
# o que vale.
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

escolher_sketch "${1:-alexa}"
conferir_secrets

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
