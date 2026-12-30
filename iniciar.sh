#!/usr/bin/env bash
# Sobe o sistema na sua máquina.
#
#   ./iniciar.sh              painel em modo de desenvolvimento (o padrão)
#   ./iniciar.sh producao     painel compilado, como a Vercel serve
#   ./iniciar.sh desktop      aplicativo de computador (Tauri)
#   ./iniciar.sh app          aplicativo de celular (Expo)
#   ./iniciar.sh estado       o que é verdade agora: placas, contas, produção
#
#   PORTA=3100 ./iniciar.sh   outra porta para o painel
#
# O painel local fala com o MESMO banco e o MESMO broker de produção: o que
# você clicar aqui liga a fita de verdade. Não existe ambiente de mentira.
#
# O firmware não entra aqui de propósito. Gravar placa é ./scripts/gravar.sh,
# e é uma decisão que se toma olhando o que está plugado.
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORTA="${PORTA:-3000}"
MODO="${1:-painel}"

falhar() { echo "erro: $*" >&2; exit 1; }

command -v node >/dev/null || falhar "falta o Node.js (https://nodejs.org)"

# Instala só quando falta. Rodar `npm install` a cada subida mexeria no
# package-lock, e a §5 do AGENTS.md conta o que isso já custou.
dependencias() {
  [[ -d "$1/node_modules" ]] && return
  echo "==> instalando dependências de $(basename "$1") (só na primeira vez)"
  (cd "$1" && npm ci)
}

exigir_env_do_painel() {
  local arq="$RAIZ/web/.env.local"
  [[ -f "$arq" ]] || falhar "falta web/.env.local. Copie de web/.env.example e preencha."
  local v
  for v in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY; do
    grep -q "^$v=." "$arq" || falhar "falta $v em web/.env.local"
  done
  # Aviso, não erro: o painel inteiro funciona sem o infravermelho.
  [[ -n "${TUYA_CLIENT_ID:-}" ]] || grep -q "^TUYA_CLIENT_ID=." "$arq" \
    || echo "aviso: sem TUYA_* em web/.env.local, /infravermelho mostra só o roteiro de preparo"
}

# Em disco exFAT ou FAT (pendrive, HD de backup) o macOS cria um arquivo `._nome`
# ao lado de cada arquivo, para guardar atributos que o sistema de arquivos não
# tem. O cache do Turbopack lê a própria pasta esperando só os arquivos dele e
# morre com "Failed to open database: invalid digit found in string", sem dizer
# qual arquivo. Eles renascem a cada execução, então a limpeza é a cada subida.
limpar_sombras_do_macos() {
  [[ -d "$RAIZ/web/.next" ]] || return 0
  find "$RAIZ/web/.next" -name '._*' -delete 2>/dev/null || true
}

porta_livre() {
  if lsof -iTCP:"$PORTA" -sTCP:LISTEN -P >/dev/null 2>&1; then
    falhar "a porta $PORTA já está em uso. Tente PORTA=3100 ./iniciar.sh $MODO"
  fi
}

case "$MODO" in
  painel|dev)
    exigir_env_do_painel
    dependencias "$RAIZ/web"
    porta_livre
    limpar_sombras_do_macos
    echo "==> painel em http://localhost:$PORTA  (Ctrl+C encerra)"
    cd "$RAIZ/web" && exec npx next dev -p "$PORTA"
    ;;
  producao)
    exigir_env_do_painel
    dependencias "$RAIZ/web"
    porta_livre
    limpar_sombras_do_macos
    cd "$RAIZ/web"
    npm run build
    echo "==> painel compilado em http://localhost:$PORTA  (Ctrl+C encerra)"
    exec npx next start -p "$PORTA"
    ;;
  desktop)
    command -v cargo >/dev/null || falhar "falta o Rust (https://rustup.rs): o Tauri compila com ele"
    # O desktop importa as páginas de web/src, então precisa das duas árvores.
    dependencias "$RAIZ/web"
    dependencias "$RAIZ/desktop"
    cd "$RAIZ/desktop" && exec npm run app
    ;;
  app)
    dependencias "$RAIZ/App"
    cd "$RAIZ/App" && exec npm run dev
    ;;
  estado)
    exec "$RAIZ/scripts/estado.sh"
    ;;
  *)
    sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
