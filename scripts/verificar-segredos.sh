#!/usr/bin/env bash
# Procura segredos no que está prestes a ser commitado.
#
# O GitHub só oferece secret scanning em repositório privado no plano
# Enterprise, então esta é a rede de segurança que temos. Roda sozinho como
# hook de pre-commit; para rodar à mão:
#
#   ./scripts/verificar-segredos.sh
#
# Instalar como hook:
#
#   ln -sf ../../scripts/verificar-segredos.sh .git/hooks/pre-commit
set -uo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$RAIZ"

# Formatos de credencial, não valores específicos: um valor rotacionado
# continuaria passando por uma lista fixa.
PADROES=(
  'sbp_[a-f0-9]{40}'                    # token de gerenciamento do Supabase
  'vcp_[A-Za-z0-9]{40,}'                # token da Vercel
  'gh[pousr]_[A-Za-z0-9]{36,}'          # token do GitHub
  'eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{40,}'  # JWT, inclui service_role
  '"?service_role"?\s*:\s*"'            # chave de serviço em JSON
  'password\s*=\s*["'"'"'][^"'"'"']{6,}' # senha atribuída em código
  'PASS\s+"[^"]{6,}"'                   # #define ... PASS "algo"
  'BEGIN [A-Z ]*PRIVATE KEY'            # chave privada
)

# Arquivos que existem justamente para mostrar o formato.
IGNORAR='(\.example$|verificar-segredos\.sh$|\.md$)'

if git rev-parse --verify HEAD >/dev/null 2>&1; then
  ARQUIVOS=$(git diff --cached --name-only --diff-filter=ACM)
else
  ARQUIVOS=$(git diff --cached --name-only --diff-filter=ACM)
fi

# Sem nada em stage, verifica o repositório inteiro.
[[ -z "$ARQUIVOS" ]] && ARQUIVOS=$(git ls-files)

ACHOU=0
while IFS= read -r arq; do
  [[ -z "$arq" || ! -f "$arq" ]] && continue
  [[ "$arq" =~ $IGNORAR ]] && continue

  for p in "${PADROES[@]}"; do
    linhas=$(grep -nEI -- "$p" "$arq" 2>/dev/null | head -3)
    if [[ -n "$linhas" ]]; then
      echo "  $arq"
      echo "$linhas" | sed 's/^/     /' | cut -c1-140
      ACHOU=1
    fi
  done
done <<< "$ARQUIVOS"

if [[ "$ACHOU" = "1" ]]; then
  echo
  echo "Segredo encontrado no que seria commitado."
  echo "Mova o valor para um arquivo do .gitignore e deixe só o exemplo no repo."
  echo "Se for falso positivo, ajuste o padrão em scripts/verificar-segredos.sh."
  exit 1
fi

echo "Nenhum segredo encontrado."
exit 0
