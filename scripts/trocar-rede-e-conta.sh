#!/usr/bin/env bash
# Troca a rede Wi-Fi e/ou as credenciais do Sinric Pro, sem cabo.
#
#   ./scripts/trocar-rede-e-conta.sh
#
# O que ele faz: grava no banco o que você digitar, e fica olhando até a placa
# confirmar que aplicou. A placa consulta a configuração a cada minuto, grava na
# memória interna e reinicia sozinha — foi para isso que o config-remota.h
# existe, e ele passou a valer no luz-rgb em 17/08/2026.
#
# ┌─────────────────────────────────────────────────────────────────────────┐
# │ A ORDEM IMPORTA, E É CONTRAINTUITIVA                                    │
# │                                                                         │
# │ Cadastre a rede nova ENQUANTO A PLACA AINDA ESTÁ NA REDE ANTIGA.        │
# │                                                                         │
# │ A placa só descobre a rede nova falando com o banco, e ela só fala com  │
# │ o banco se tiver rede. Trocar o roteador primeiro deixa a placa sem      │
# │ caminho de volta — e aí a saída é o portal (ver o fim deste arquivo).   │
# └─────────────────────────────────────────────────────────────────────────┘
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENVL="$RAIZ/web/.env.local"
[[ -f "$ENVL" ]] || { echo "falta web/.env.local" >&2; exit 1; }

URL="$(grep -m1 '^NEXT_PUBLIC_SUPABASE_URL=' "$ENVL" | cut -d= -f2-)"
KEY="$(grep -m1 '^SUPABASE_SERVICE_ROLE_KEY=' "$ENVL" | cut -d= -f2-)"
[[ -n "$URL" && -n "$KEY" ]] || { echo "faltam as chaves do Supabase no web/.env.local" >&2; exit 1; }

api() { # api <metodo> <caminho> [corpo]
  local corpo=("${3:+--data-binary}" ${3:+"$3"})
  curl -s -X "$1" "$URL/rest/v1/$2" \
    -H "apikey: $KEY" -H "Authorization: Bearer $KEY" \
    -H "Content-Type: application/json" -H "Prefer: return=representation" \
    "${corpo[@]}"
}

mascara() { # não imprime segredo inteiro na tela nem no histórico do terminal
  local v="$1"
  [[ -z "$v" || "$v" == "null" ]] && { echo "(vazio)"; return; }
  (( ${#v} <= 8 )) && { echo "****"; return; }
  echo "${v:0:4}…${v: -4} (${#v})"
}

echo "== Aparelhos cadastrados =="
api GET "devices?select=id,nome,status,wifi_ssid,sinric_device_id,config_versao,config_aplicada&order=criado_em" \
 | python3 -c "
import json,sys
ds=json.load(sys.stdin)
if not ds: print('  nenhum'); raise SystemExit(1)
for i,d in enumerate(ds,1):
    ok = (d.get('config_aplicada') or -1) >= d['config_versao']
    print(f\"  [{i}] {d['nome']:<16} {d['status']:<8} rede={d.get('wifi_ssid') or '—'}  \"
          f\"config v{d.get('config_aplicada')}/{d['config_versao']} {'em dia' if ok else 'PENDENTE'}\")
"
echo

read -rp "O que trocar?  [1] Wi-Fi  [2] Sinric Pro  [3] os dois : " ESCOLHA
[[ "$ESCOLHA" =~ ^[123]$ ]] || { echo "escolha inválida" >&2; exit 1; }

CAMPOS=()

if [[ "$ESCOLHA" == "1" || "$ESCOLHA" == "3" ]]; then
  echo
  echo "-- Wi-Fi --"
  echo "   Cadastre a rede NOVA agora, com a placa ainda na rede ANTIGA."
  read -rp "   SSID novo: " SSID
  # -s: a senha não aparece na tela nem fica no histórico.
  read -rsp "   Senha:     " SENHA; echo
  [[ -n "$SSID" ]] || { echo "SSID vazio" >&2; exit 1; }
  CAMPOS+=("\"wifi_ssid\":$(python3 -c 'import json,sys;print(json.dumps(sys.argv[1]))' "$SSID")")
  CAMPOS+=("\"wifi_senha\":$(python3 -c 'import json,sys;print(json.dumps(sys.argv[1]))' "$SENHA")")
fi

if [[ "$ESCOLHA" == "2" || "$ESCOLHA" == "3" ]]; then
  echo
  echo "-- Sinric Pro --"
  echo "   App Key e App Secret são DA CONTA: iguais para todos os aparelhos."
  echo "   O Device ID é DO APARELHO: um por placa, e todos diferentes."
  read -rp "   App Key:    " SK
  read -rsp "   App Secret: " SS; echo
  [[ -n "$SK" && -n "$SS" ]] || { echo "App Key ou Secret vazio" >&2; exit 1; }
  CAMPOS+=("\"sinric_app_key\":$(python3 -c 'import json,sys;print(json.dumps(sys.argv[1]))' "$SK")")
  CAMPOS+=("\"sinric_app_secret\":$(python3 -c 'import json,sys;print(json.dumps(sys.argv[1]))' "$SS")")
fi

CORPO="{$(IFS=,; echo "${CAMPOS[*]}")}"

echo
echo "== Vai gravar em TODOS os aparelhos =="
python3 -c "
import json,sys
d=json.loads(sys.argv[1])
for k,v in d.items():
    escondido = any(x in k for x in ('senha','secret'))
    print(f'  {k:<20} {\"****\" if escondido else v}')
" "$CORPO"
echo
read -rp "Confirma? [s/N] " OK
[[ "$OK" == "s" || "$OK" == "S" ]] || { echo "cancelado."; exit 0; }

# O gatilho marcar_config_mudou sobe o config_versao sozinho a cada alteração
# nesses campos, e é ele que faz a placa perceber que há coisa nova.
api PATCH "devices?id=not.is.null" "$CORPO" > /dev/null
echo "gravado."
echo

# O Device ID é por aparelho, então não entra no update em massa acima.
if [[ "$ESCOLHA" == "2" || "$ESCOLHA" == "3" ]]; then
  echo "-- Device ID, um por aparelho --"
  echo "   Deixe em branco para manter o atual."
  api GET "devices?select=id,nome,sinric_device_id&order=criado_em" \
   | python3 -c "
import json,sys
for d in json.load(sys.stdin):
    print(f\"{d['id']}\t{d['nome']}\t{d.get('sinric_device_id') or ''}\")
" | while IFS=$'\t' read -r ID NOME ATUAL; do
      read -rp "   $NOME (atual ${ATUAL:0:8}…): " NOVO </dev/tty
      [[ -z "$NOVO" ]] && continue
      api PATCH "devices?id=eq.$ID" "{\"sinric_device_id\":\"$NOVO\"}" > /dev/null
      echo "     gravado."
    done
  echo
fi

echo "== Esperando a placa confirmar (até 3 minutos) =="
echo "   Ela consulta a cada minuto, grava e reinicia. Reiniciar leva ~20s."
FIM=$(( $(date +%s) + 180 ))
while (( $(date +%s) < FIM )); do
  PENDENTES=$(api GET "devices?select=nome,status,config_versao,config_aplicada" | python3 -c "
import json,sys
ds=json.load(sys.stdin)
faltam=[d for d in ds if (d.get('config_aplicada') or -1) < d['config_versao']]
for d in ds:
    ok=(d.get('config_aplicada') or -1) >= d['config_versao']
    print(f\"   {d['nome']:<16} {d['status']:<8} v{d.get('config_aplicada')}/{d['config_versao']} {'OK' if ok else '...'}\", file=sys.stderr)
print(len(faltam))
")
  [[ "$PENDENTES" == "0" ]] && { echo; echo "Todas as placas aplicaram."; exit 0; }
  sleep 15
done

echo
cat <<'FIM_AVISO'
Alguma placa não confirmou em 3 minutos. Isso é esperado quando:

  - ela está desligada  -> aplica sozinha assim que voltar, nada a fazer;
  - o SSID ou a senha estão errados -> ela tenta, falha, e VOLTA SOZINHA para a
    última rede que funcionou. Rode este script de novo com os dados certos;
  - você já trocou o roteador antes de rodar isto -> ela não tem como chegar ao
    banco. Nesse caso ela abre o próprio Wi-Fi, chamado "luz-esp32-XXXX", com a
    senha do SENHA_PORTAL do secrets. Conecte pelo celular, a página abre
    sozinha, escolha a rede e digite a senha.

Para acompanhar de perto, com a placa no cabo:
  python3 scripts/boot.py
FIM_AVISO
exit 1
