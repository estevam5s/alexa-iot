#!/usr/bin/env bash
# Aplica os arquivos SQL no projeto Supabase pela Management API.
#
#   ./scripts/supabase.sh aplicar          roda todos os .sql em ordem
#   ./scripts/supabase.sh sql "select 1"   roda uma consulta avulsa
#   ./scripts/supabase.sh tabelas          lista o que existe hoje
#
# Precisa de SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN no .env.
source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"

[[ -f "$RAIZ/.env" ]] || { echo "falta o .env na raiz" >&2; exit 1; }
set -a; source "$RAIZ/.env"; set +a

: "${SUPABASE_PROJECT_REF:?falta SUPABASE_PROJECT_REF no .env}"
: "${SUPABASE_ACCESS_TOKEN:?falta SUPABASE_ACCESS_TOKEN no .env}"

API="https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_REF/database/query"

# O token sbp_ é de gerenciamento e expira ou é revogado quando você refaz o
# login no Supabase. Se este script começar a responder "Unauthorized", gere
# outro em https://supabase.com/dashboard/account/tokens e atualize o .env.

rodar_sql() {
  local sql="$1"
  python3 -c "
import json,sys
print(json.dumps({'query': sys.stdin.read()}))
" <<< "$sql" | curl -s -X POST "$API" \
      -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      --data-binary @-
}

case "${1:-aplicar}" in
  aplicar)
    for arq in "$RAIZ"/supabase/*.sql; do
      echo "==> $(basename "$arq")"
      saida="$(rodar_sql "$(cat "$arq")")"
      if grep -q '"message"' <<< "$saida"; then
        echo "ERRO: $saida" >&2
        exit 1
      fi
      echo "ok"
    done
    ;;
  sql)
    rodar_sql "${2:?informe a consulta}" | python3 -m json.tool
    ;;
  tabelas)
    rodar_sql "select table_name, (select count(*) from information_schema.columns c where c.table_name = t.table_name and c.table_schema='public') as colunas from information_schema.tables t where table_schema='public' order by 1;" \
      | python3 -m json.tool
    ;;
  *)
    echo "uso: $0 [aplicar|sql <query>|tabelas]" >&2
    exit 1
    ;;
esac
