#!/usr/bin/env bash
# Controla e diagnostica a fita pela nuvem do Sinric Pro, sem passar pela Alexa.
# É o jeito rápido de saber se o problema está no ESP32 ou na integração de voz.
#
#   ./scripts/sinric.sh status     estado, online/offline e ultima conexao
#   ./scripts/sinric.sh ligar
#   ./scripts/sinric.sh desligar
#   ./scripts/sinric.sh log        ultimos eventos do dispositivo
#
# Precisa de um .env na raiz com SINRIC_API_KEY e SINRIC_DEVICE_ID.
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

if [[ ! -f "$RAIZ/.env" ]]; then
  echo "Falta o arquivo .env na raiz do projeto." >&2
  echo "Crie com:  cp .env.example .env   e preencha a SINRIC_API_KEY." >&2
  exit 1
fi

set -a; source "$RAIZ/.env"; set +a

if [[ -z "${SINRIC_API_KEY:-}" || "$SINRIC_API_KEY" == "cole-sua-api-key-aqui" ]]; then
  echo "SINRIC_API_KEY nao preenchida no .env" >&2
  exit 1
fi

BASE="https://api.sinric.pro/api/v1"
AUTH=(-H "X-SINRIC-API-KEY: $SINRIC_API_KEY")

# A lista de parametros da doc esta incompleta: "type" e "createdAt" tambem sao
# obrigatorios, como mostra o exemplo em NodeJS da propria documentacao.
acao() {
  curl -s "${AUTH[@]}" -G "$BASE/devices/$SINRIC_DEVICE_ID/action" \
    --data-urlencode "clientId=cli-projeto-estagio" \
    --data-urlencode "type=request" \
    --data-urlencode "createdAt=$(( $(date +%s) * 1000 ))" \
    --data-urlencode "action=setPowerState" \
    --data-urlencode "value={\"state\":\"$1\"}"
  echo
}

case "${1:-status}" in
  status)
    curl -s "${AUTH[@]}" "$BASE/devices/$SINRIC_DEVICE_ID" | python3 -c "
import json,sys
r = json.load(sys.stdin)
d = r.get('device') or r.get('devices', [{}])[0] if r.get('success') else {}
if not d:
    print('resposta inesperada:', json.dumps(r)[:300]); raise SystemExit(1)
print('nome      :', d.get('name'))
print('estado    :', d.get('powerState'))
print('online    :', d.get('isOnline'))
print('ip        :', d.get('lastIpAddress'), '/ publico', d.get('lastPublicIpAddress'))
print('conectou  :', d.get('lastConnectedOn'))
print('caiu em   :', d.get('lastDisconnectedOn'), d.get('lastDisconnectedReason') or '')
sdk = d.get('sdkInfo') or {}
print('sdk       :', sdk.get('platform'), sdk.get('version'))
"
    ;;
  ligar)     acao "On" ;;
  desligar)  acao "Off" ;;
  log)
    curl -s "${AUTH[@]}" "$BASE/activitylogs/device/$SINRIC_DEVICE_ID" \
      | python3 -m json.tool | head -60
    ;;
  *)
    echo "uso: $0 [status|ligar|desligar|log]" >&2
    exit 1
    ;;
esac
