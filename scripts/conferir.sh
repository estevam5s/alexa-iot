#!/usr/bin/env bash
# Roda tudo o que precisa passar antes de dizer que terminou.
#
#   ./scripts/conferir.sh          confere
#   ./scripts/conferir.sh --rapido pula o build do painel (o passo mais lento)
#
# Existe porque estes seis passos foram executados à mão dezenas de vezes, em
# ordens diferentes, e a única vez em que um deles foi pulado — o dos arquivos
# de trava — derrubou os três runners do desktop.
#
# ⚠️ Passar aqui NÃO significa que funciona. `tsc` e `next build` não executam o
# render: já publicamos um 500 numa rota que compilava limpo. Depois disto,
# abra a página. O `./scripts/sessao-de-teste.sh` existe para isso.
set -uo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$RAIZ"

RAPIDO=0
[[ "${1:-}" == "--rapido" ]] && RAPIDO=1

FALHAS=0
VERDE=$'\033[32m'; VERMELHO=$'\033[31m'; CINZA=$'\033[90m'; FIM=$'\033[0m'

passo() {
  local nome="$1"; shift
  printf "  %-38s" "$nome"
  local saida
  if saida=$("$@" 2>&1); then
    printf "%sok%s\n" "$VERDE" "$FIM"
  else
    printf "%sFALHOU%s\n" "$VERMELHO" "$FIM"
    echo "$saida" | tail -12 | sed 's/^/      /'
    FALHAS=$((FALHAS + 1))
  fi
}

# Os tipos dos três lados. O do desktop é o que mais pega: ele importa de
# web/src, e um import novo pode resolver para um node_modules que não existe.
tipos() { (cd "$1" && npx tsc --noEmit); }

# Os arquivos de trava precisam concordar com o package.json. `npm ci` recusa
# quando não concordam, e é o que a CI roda.
travas() {
  (cd App && npm ci --dry-run >/dev/null) &&
  (cd desktop && npm ci --dry-run >/dev/null) &&
  (cd desktop/src-tauri && cargo metadata --locked --format-version 1 >/dev/null)
}

echo
echo "${CINZA}tipos${FIM}"
passo "web"     tipos web
passo "App"     tipos App
passo "desktop" tipos desktop

echo
echo "${CINZA}consistência${FIM}"
passo "espelho web/src/lib -> App/lib" node scripts/espelhar-libs.mjs --conferir
passo "nenhum segredo no repositório"  ./scripts/verificar-segredos.sh
passo "package-lock e Cargo.lock"      travas

if [[ $RAPIDO -eq 0 ]]; then
  echo
  echo "${CINZA}build${FIM}"
  passo "painel (next build)" bash -c 'cd web && npm run build'
fi

echo
if [[ $FALHAS -eq 0 ]]; then
  echo "${VERDE}Tudo passou.${FIM}"
  echo "${CINZA}Isto não prova que a página abre. Veja ./scripts/sessao-de-teste.sh${FIM}"
  exit 0
fi

echo "${VERMELHO}$FALHAS de 7 falharam.${FIM}"
exit 1
