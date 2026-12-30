#!/usr/bin/env bash
# Abre as rotas protegidas do painel como o DONO dos aparelhos.
#
#   ./scripts/sessao-de-teste.sh                      confere as rotas em produção
#   ./scripts/sessao-de-teste.sh http://localhost:3100  ...num servidor local
#   ./scripts/sessao-de-teste.sh --cookie             só imprime o cookie
#
# POR QUE ISTO EXISTE
#
# `tsc` e `next build` não executam o render. Uma função de módulo "use client"
# chamada no servidor compila limpo e devolve 500 na primeira vez que alguém
# abre a página — foi assim que a rota /produtos foi publicada quebrada.
#
# E conferir com `curl` sem sessão não serve: o painel devolve 307 para tudo, e
# 307 é fácil de confundir com "funcionou". Pior: autenticar com o usuário
# ERRADO devolve 200 com a página vazia, o que parece sucesso e não é. Os
# aparelhos pertencem a uma conta só, e é a dela que interessa.
#
# ⚠️ A sessão gerada aqui é de verdade e vale uma hora. Não a compartilhe, e não
# rode isto contra produção sem necessidade — cada execução registra um login.
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENVL="$RAIZ/web/.env.local"
[[ -f "$ENVL" ]] || { echo "falta web/.env.local" >&2; exit 1; }

URL="$(grep -m1 '^NEXT_PUBLIC_SUPABASE_URL=' "$ENVL" | cut -d= -f2-)"
SRV="$(grep -m1 '^SUPABASE_SERVICE_ROLE_KEY=' "$ENVL" | cut -d= -f2-)"
ANON="$(grep -m1 '^NEXT_PUBLIC_SUPABASE_ANON_KEY=' "$ENVL" | cut -d= -f2-)"
[[ -n "$URL" && -n "$SRV" && -n "$ANON" ]] || { echo "faltam as chaves no web/.env.local" >&2; exit 1; }

# O dono é descoberto, não escrito: quem tem aparelho é quem interessa, e isso
# muda quando alguém usa a rota /contas para enviar projetos.
DONO="$(curl -s "$URL/rest/v1/devices?select=user_id&limit=1" \
  -H "apikey: $SRV" -H "Authorization: Bearer $SRV" \
  | python3 -c 'import json,sys
d=json.load(sys.stdin)
print(d[0]["user_id"] if d else "")')"

[[ -n "$DONO" ]] || { echo "nenhum aparelho cadastrado: não há dono para testar" >&2; exit 1; }

EMAIL="$(curl -s "$URL/rest/v1/profiles?id=eq.$DONO&select=email" \
  -H "apikey: $SRV" -H "Authorization: Bearer $SRV" \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)[0]["email"])')"

# Link mágico pela API de administração: não precisa da senha de ninguém.
HASH="$(curl -s -X POST "$URL/auth/v1/admin/generate_link" \
  -H "apikey: $SRV" -H "Authorization: Bearer $SRV" -H "Content-Type: application/json" \
  -d "{\"type\":\"magiclink\",\"email\":\"$EMAIL\"}" \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["hashed_token"])')"

SESSAO="$(curl -s -X POST "$URL/auth/v1/verify" \
  -H "apikey: $ANON" -H "Content-Type: application/json" \
  -d "{\"type\":\"magiclink\",\"token_hash\":\"$HASH\"}")"

# O @supabase/ssr guarda a sessão inteira em base64 num cookie por projeto.
COOKIE="$(python3 - "$URL" "$SESSAO" <<'PY'
import base64, json, re, sys
url, sessao = sys.argv[1], sys.argv[2]
s = json.loads(sessao)
if "access_token" not in s:
    print("ERRO:", s.get("msg") or s, file=sys.stderr); raise SystemExit(1)
ref = re.search(r"https://([^.]+)\.supabase", url).group(1)
print(f"sb-{ref}-auth-token=base64-" + base64.b64encode(json.dumps(s).encode()).decode())
PY
)"

if [[ "${1:-}" == "--cookie" ]]; then
  echo "$COOKIE"
  exit 0
fi

BASE="${1:-https://iot-fita-led.vercel.app}"

echo
echo "sessão de $EMAIL, contra $BASE"
echo

ROTAS=(
  /painel /alexa /agenda /historico /analise /dispositivos /hardware /placas
  /projeto-final /produtos /produtos/fita-led /produtos/cafeteira
  /produtos/ar-condicionado /integracoes /automacoes /documentacao
  /baixar /versao /configuracoes /contas /infravermelho
)

FALHAS=0
for r in "${ROTAS[@]}"; do
  CORPO="$(mktemp)"
  CODIGO="$(curl -s -o "$CORPO" -w '%{http_code}' -H "Cookie: $COOKIE" "$BASE$r")"
  TAM="$(wc -c < "$CORPO" | tr -d ' ')"

  # 200 não basta: uma página pode renderizar vazia. O erro do Next aparece no
  # HTML mesmo com status 200 em alguns casos, e um corpo minúsculo denuncia
  # página sem dado.
  if [[ "$CODIGO" != "200" ]]; then
    printf "  %-30s %s  %sb\n" "$r" "$CODIGO" "$TAM"
    FALHAS=$((FALHAS + 1))
  elif grep -qi "server error\|couldn't load\|Application error" "$CORPO"; then
    printf "  %-30s 200  %sb   <<< ERRO NO CORPO\n" "$r" "$TAM"
    FALHAS=$((FALHAS + 1))
  elif [[ "$TAM" -lt 20000 ]]; then
    printf "  %-30s 200  %sb   <<< suspeito de vir vazio\n" "$r" "$TAM"
    FALHAS=$((FALHAS + 1))
  else
    printf "  %-30s 200  %sb\n" "$r" "$TAM"
  fi
  rm -f "$CORPO"
done

echo
if [[ $FALHAS -eq 0 ]]; then
  echo "As ${#ROTAS[@]} rotas responderam com conteúdo."
else
  echo "$FALHAS de ${#ROTAS[@]} com problema."
  exit 1
fi
