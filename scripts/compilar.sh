#!/usr/bin/env bash
# Compila sem gravar. Útil para conferir erros rápido.
#   ./scripts/compilar.sh          firmware local (Espalexa)
#   ./scripts/compilar.sh sinric   firmware remoto (Sinric Pro)
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

escolher_sketch "${1:-alexa}"
conferir_secrets

arduino-cli compile \
  --fqbn "$FQBN" \
  --build-path "$BUILD" \
  ${EXTRA_FLAGS[@]+"${EXTRA_FLAGS[@]}"} \
  "$SKETCH"
