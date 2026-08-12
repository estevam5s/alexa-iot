#!/usr/bin/env bash
# Abre o monitor serial. O IP do ESP32 aparece logo depois do boot.
# Saia com Ctrl+C.
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

porta="$(detectar_porta)"
echo "==> monitor em $porta a ${VELOCIDADE_MONITOR} baud (Ctrl+C para sair)"
arduino-cli monitor --port "$porta" --config "baudrate=$VELOCIDADE_MONITOR"
