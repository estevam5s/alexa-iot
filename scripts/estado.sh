#!/usr/bin/env bash
# O que é verdade agora: placa, aparelhos, banco, publicação.
#
#   ./scripts/estado.sh
#
# Existe porque quase toda sessão começa deduzindo isto do código, e o código
# não sabe. Ele não sabe qual firmware está gravado na placa, se ela está
# online, qual rede ela pegou, nem qual commit está em produção. Perguntar leva
# vinte segundos; supor já custou horas mais de uma vez.
#
# Nada aqui escreve. Pode rodar sempre.
set -uo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$RAIZ"

CINZA=$'\033[90m'; FIM=$'\033[0m'; NEGRITO=$'\033[1m'
titulo() { printf "\n%s%s%s\n" "$NEGRITO" "$1" "$FIM"; }

# ------------------------------------------------------------------- placa
titulo "Placa no cabo"
# O glob era `/dev/cu.usbserial-*`, que é o CH340 dos ESP32 de kit. Placa com
# USB nativo — o UNO R4 WiFi, e também um ESP32-S3 — aparece como `usbmodem` e
# não aparecia aqui: o script dizia "nenhuma" com a placa na mesa.
PORTAS=()
for p in /dev/cu.usbserial-* /dev/cu.wchusbserial* /dev/cu.SLAB_USBtoUART* /dev/cu.usbmodem*; do
  [[ -e "$p" ]] && PORTAS+=("$p")
done
if [[ ${#PORTAS[@]} -eq 0 ]]; then
  echo "  nenhuma"
else
  # O arduino-cli reconhece o que o VID identifica (as placas da Arduino
  # sempre). Num ESP32 de kit ele não tem como saber: o que o sistema enxerga é
  # o conversor CH340, que também é de mouse e de balança.
  # Pela saída em JSON, e não pela tabela: a coluna "Type" tem três palavras
  # ("Serial Port (USB)") e cortar por posição deixava "(USB)" colado no nome.
  CONHECIDAS="$(arduino-cli board list --format json 2>/dev/null | python3 -c '
import json, sys
try:
    portas = json.load(sys.stdin).get("detected_ports", [])
except Exception:
    sys.exit(0)
for e in portas:
    for placa in e.get("matching_boards") or []:
        print(e["port"]["address"], "\t", placa.get("name", ""), placa.get("fqbn", ""))
' || true)"
  for p in "${PORTAS[@]}"; do
    NOME="$(echo "$CONHECIDAS" | awk -F'\t' -v porta="$p" '$1 ~ porta { sub(/^ +/, "", $2); print $2 }')"
    if [[ -n "$NOME" ]]; then
      echo "  $p  ${CINZA}${NOME}${FIM}"
    else
      echo "  $p"
    fi
  done
  echo "  ${CINZA}o banner do boot diz o que está gravado — a porta renumera e não serve:${FIM}"
  echo "  ${CINZA}  python3 scripts/boot.py${FIM}"
  echo "  ${CINZA}  ./scripts/projeto-da-placa.sh${FIM}"
fi

# ------------------------------------------------------------------ banco
ENVL="web/.env.local"
if [[ -f "$ENVL" ]]; then
  URL="$(grep -m1 '^NEXT_PUBLIC_SUPABASE_URL=' "$ENVL" | cut -d= -f2-)"
  SRV="$(grep -m1 '^SUPABASE_SERVICE_ROLE_KEY=' "$ENVL" | cut -d= -f2-)"

  titulo "Aparelhos"
  curl -s "$URL/rest/v1/devices?select=nome,slug,status,ligado,wifi_ssid,ip_local,ultimo_contato&order=criado_em" \
    -H "apikey: $SRV" -H "Authorization: Bearer $SRV" | python3 "$RAIZ/scripts/_estado.py" aparelhos

  titulo "Contas"
  curl -s "$URL/rest/v1/profiles?select=email,admin&order=criado_em" \
    -H "apikey: $SRV" -H "Authorization: Bearer $SRV" | python3 "$RAIZ/scripts/_estado.py" contas
fi

# --------------------------------------------------------------- firmware
titulo "Firmware"
SKETCHES=$(find firmware -name '*.ino' | wc -l | tr -d ' ')
echo "  $SKETCHES sketches"
echo "  ${CINZA}core esp32 preso em 2.0.17, FastLED em 3.7.8 — ver AGENTS.md §2${FIM}"

titulo "Banco: migrações no repositório"
ls supabase/*.sql | wc -l | sed 's/^/  /'
ls supabase/*.sql | tail -3 | sed 's|supabase/|  última: |'
echo "  ${CINZA}o repositório não sabe quais foram aplicadas; confira com:${FIM}"
echo "  ${CINZA}  ./scripts/supabase.sh sql \"select proname from pg_proc ...\"${FIM}"

# ------------------------------------------------------------------- git
titulo "Git"
echo "  branch      $(git rev-parse --abbrev-ref HEAD)"
echo "  HEAD        $(git rev-parse --short HEAD)  $(git log -1 --pretty=%s | cut -c1-52)"
ADIANTE=$(git rev-list --count '@{u}..' 2>/dev/null || echo '?')
echo "  não enviado $ADIANTE commit(s)"
SUJO=$(git status --porcelain | wc -l | tr -d ' ')
echo "  sem commit  $SUJO arquivo(s)"

# --------------------------------------------------------------- produção
titulo "Produção"
CODIGO=$(curl -s -o /dev/null -w '%{http_code}' --max-time 12 https://iot-fita-led.vercel.app/ || echo "sem resposta")
echo "  https://iot-fita-led.vercel.app/  ->  $CODIGO"
echo "  ${CINZA}o painel exige sessão; para conferir as rotas de dentro:${FIM}"
echo "  ${CINZA}  ./scripts/sessao-de-teste.sh${FIM}"

# ------------------------------------------------------------------ disco
titulo "Disco"
df -h / | tail -1 | awk '{print "  " $4 " livres de " $2 " (" $5 " usado)"}'
echo "  ${CINZA}abaixo de 2 GB, apague: ~/Library/Caches/arduino e desktop/src-tauri/target${FIM}"
echo
