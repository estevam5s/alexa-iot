#!/usr/bin/env bash
# Grava a rede Wi-Fi nos dois arquivos de secrets de uma vez.
# A senha é digitada sem aparecer na tela e não entra no histórico do shell.
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

ALVOS=(
  "$RAIZ/firmware/luz-alexa/secrets.h"
  "$RAIZ/firmware/luz-sinric/secrets-sinric.h"
  "$RAIZ/firmware/luz-completo/secrets-completo.h"
  "$RAIZ/firmware/luz-rgb/secrets-rgb.h"
)

echo "Lembre: o ESP32 so enxerga redes de 2.4 GHz."
echo

read -r -p "Nome da rede (SSID): " ssid
if [[ -z "$ssid" ]]; then
  echo "SSID vazio. Nada foi alterado." >&2
  exit 1
fi

read -r -s -p "Senha da rede: " senha
echo
if [[ -z "$senha" ]]; then
  echo "Senha vazia. Nada foi alterado." >&2
  exit 1
fi

# Escapa o que atrapalharia o sed e o literal de string em C.
escapar() { printf '%s' "$1" | sed -e 's/[\/&|]/\\&/g' -e 's/"/\\"/g'; }
ssid_e="$(escapar "$ssid")"
senha_e="$(escapar "$senha")"

for arq in "${ALVOS[@]}"; do
  if [[ ! -f "$arq" ]]; then
    echo "pulando (nao existe): $arq"
    continue
  fi
  sed -i '' \
    -e "s|^#define WIFI_SSID .*|#define WIFI_SSID \"$ssid_e\"|" \
    -e "s|^#define WIFI_PASS .*|#define WIFI_PASS \"$senha_e\"|" \
    "$arq"
  echo "atualizado: ${arq#$RAIZ/}"
done

echo
echo "Pronto. Agora grave o firmware:"
echo "  ./scripts/gravar.sh           firmware local, Alexa pela rede de casa"
echo "  ./scripts/gravar.sh sinric    firmware remoto, Alexa de qualquer lugar"
