#!/usr/bin/env bash
# Registra e diagnostica o webhook do bot do Telegram.
#
#   ./scripts/telegram.sh registrar https://iot-fita-led.vercel.app
#   ./scripts/telegram.sh estado
#   ./scripts/telegram.sh remover
#
# Webhook e não polling porque o painel roda em serverless: não existe processo
# vivo para ficar perguntando ao Telegram se chegou mensagem.
#
# Precisa de TELEGRAM_BOT_TOKEN no .env da raiz. Se você também definir
# TELEGRAM_WEBHOOK_SECRET, ele é enviado junto e o Telegram passa a mandá-lo no
# cabeçalho de cada update — é o que impede alguém que descubra a URL de mandar
# comandos fingindo ser o Telegram. A mesma variável precisa estar na Vercel.
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[[ -f "$RAIZ/.env" ]] && { set -a; source "$RAIZ/.env"; set +a; }

: "${TELEGRAM_BOT_TOKEN:?falta TELEGRAM_BOT_TOKEN no .env da raiz}"
API="https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN"

case "${1:-estado}" in
  registrar)
    BASE="${2:-}"
    [[ -n "$BASE" ]] || { echo "uso: $0 registrar https://seu-painel.vercel.app" >&2; exit 1; }

    echo "==> apontando o bot para $BASE/api/telegram"
    curl -s -X POST "$API/setWebhook" \
      -H "Content-Type: application/json" \
      -d "$(python3 - "$BASE" <<'PY'
import json, os, sys
corpo = {
    "url": f"{sys.argv[1]}/api/telegram",
    # Só mensagens: sem isto o Telegram manda edições de canal, entradas em
    # grupo e outros eventos que o handler ignoraria de qualquer jeito.
    "allowed_updates": ["message", "edited_message"],
    # Descarta o que ficou na fila enquanto o webhook estava errado, senão o
    # bot executa de uma vez tudo que foi pedido no período.
    "drop_pending_updates": True,
}
segredo = os.environ.get("TELEGRAM_WEBHOOK_SECRET")
if segredo:
    corpo["secret_token"] = segredo
print(json.dumps(corpo))
PY
)" | python3 -m json.tool

    if [[ -z "${TELEGRAM_WEBHOOK_SECRET:-}" ]]; then
      echo
      echo "AVISO: sem TELEGRAM_WEBHOOK_SECRET, qualquer um que descubra a URL do"
      echo "webhook manda comandos para a sua casa. Gere um e ponha no .env e na Vercel:"
      echo "  openssl rand -hex 32"
    fi
    ;;

  estado)
    echo "==> quem é o bot"
    curl -s "$API/getMe" | python3 -m json.tool
    echo
    echo "==> webhook"
    # pending_update_count alto e last_error_message preenchido é o par que
    # denuncia webhook apontando para lugar que responde erro.
    curl -s "$API/getWebhookInfo" | python3 -m json.tool
    ;;

  remover)
    echo "==> desligando o webhook"
    curl -s -X POST "$API/deleteWebhook" -d "drop_pending_updates=true" | python3 -m json.tool
    ;;

  *)
    echo "uso: $0 {registrar <url>|estado|remover}" >&2
    exit 1
    ;;
esac
