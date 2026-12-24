#!/usr/bin/env bash
# Abre o monitor serial. O IP da placa aparece logo depois do boot.
# Saia com Ctrl+C.
#
#   ./scripts/monitor.sh              a única placa ligada
#   PLACA=r4 ./scripts/monitor.sh     a placa Renesas, quando há duas no cabo
#   PORTA=/dev/cu.xxx ./scripts/monitor.sh
#
# O `PLACA=` existe porque com um ESP32 e um UNO R4 ligados ao mesmo tempo a
# detecção não tem como adivinhar qual você quer ver — e escolher sozinha seria
# pior que perguntar: o log da placa errada parece o da certa, calada.
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

traduzir_placa

porta="$(detectar_porta)"
echo "==> monitor em $porta a ${VELOCIDADE_MONITOR} baud (Ctrl+C para sair)"
arduino-cli monitor --port "$porta" --config "baudrate=$VELOCIDADE_MONITOR"
