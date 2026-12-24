#!/usr/bin/env bash
# Configuração compartilhada pelos demais scripts.
set -euo pipefail

# Guardado ANTES de o Homebrew ir para a frente. O `python3` de quem usa a
# máquina pode não ser o do Homebrew — nesta bancada é o do Anaconda —, e o
# pyserial está instalado num só deles. Ver `python_com_serial`.
PATH_DO_USUARIO="$PATH"
export PATH="/opt/homebrew/bin:$PATH"

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Freenove ESP32-WROOM: compatível com o perfil "ESP32 Dev Module". É o padrão
# de quem não disser outra coisa em escolher_sketch — a maioria dos alvos.
FQBN="esp32:esp32:esp32"

# O projeto deixou de ter uma arquitetura só. Cada alvo diz a sua, porque o que
# muda com ela não é só o FQBN: a velocidade de gravação é opção de placa do
# core do ESP e não existe no Renesas, o espota.py idem. Um `--board-options
# UploadSpeed=` mandado para o UNO R4 faz o arduino-cli abortar antes de
# compilar, com um erro que não diz qual é o problema.
ARQUITETURA="esp32"

# Qual python3 consegue abrir a porta serial.
#
# Não é preciosismo: colocar o Homebrew na frente do PATH, ali em cima, faz
# `python3` virar o do Homebrew — e o pyserial pode estar noutro. O sintoma é o
# `projeto-da-placa.sh` dizendo "falta o pyserial" com o pyserial instalado, e
# a saída seguinte é instalar de novo no python errado.
#
# A ordem tenta o do usuário primeiro porque é onde ele instalou as coisas.
python_com_serial() {
  local candidatos=()
  local do_usuario
  do_usuario="$(PATH="$PATH_DO_USUARIO" command -v python3 2>/dev/null || true)"
  [[ -n "$do_usuario" ]] && candidatos+=("$do_usuario")
  candidatos+=(/opt/homebrew/bin/python3 /usr/bin/python3 python3)

  local py
  for py in "${candidatos[@]}"; do
    command -v "$py" >/dev/null 2>&1 || continue
    if "$py" -c "import serial" >/dev/null 2>&1; then
      echo "$py"
      return 0
    fi
  done

  echo "Nenhum python3 com pyserial." >&2
  echo "Instale no que você usa:  $(PATH="$PATH_DO_USUARIO" command -v python3 || echo python3) -m pip install pyserial" >&2
  return 1
}

# Ver o comentário em setup.sh sobre por que não usamos o core 3.x.
VERSAO_CORE="2.0.17"

# O CH340 costuma falhar em 921600 com cabos longos. 460800 é rápido e estável.
VELOCIDADE_UPLOAD="${VELOCIDADE_UPLOAD:-460800}"
VELOCIDADE_MONITOR="115200"

# Pasta com a AlexaIotBase, a biblioteca que os sketches de integração usam.
BIBLIOTECAS_LOCAIS="$RAIZ/firmware/integracoes/biblioteca"

# As integrações compartilham exatamente a mesma receita: C++17 por causa da
# SinricPro, min_spiffs porque TLS mais WebSocket não cabem na partição padrão,
# e a biblioteca local no caminho de busca.
flags_de_integracao() {
  EXTRA_FLAGS=(
    --build-property "compiler.cpp.extra_flags=-std=gnu++17"
    --board-options "PartitionScheme=min_spiffs"
    --libraries "$BIBLIOTECAS_LOCAIS"
  )
}

# Escolhe qual firmware montar. Sem argumento, usa o local (Espalexa).
#   ./scripts/gravar.sh           -> luz-alexa
#   ./scripts/gravar.sh sinric    -> luz-sinric
#   ./scripts/gravar.sh temperatura -> firmware/integracoes/sensor-temperatura
escolher_sketch() {
  local alvo="${1:-alexa}"
  EXTRA_FLAGS=()
  # O padrão continua sendo ESP32 Dev Module, que é o que a maioria dos alvos
  # usa. Quem foge disso — a ESP32-CAM e o UNO R4 WiFi — diz no próprio bloco.
  FQBN="esp32:esp32:esp32"
  ARQUITETURA="esp32"

  case "$alvo" in
    alexa|luz-alexa|local)
      SKETCH="$RAIZ/firmware/luz-alexa"
      BUILD="$RAIZ/.build"
      ARQ_SECRETS="$SKETCH/secrets.h"
      ;;
    sinric|luz-sinric|remoto)
      SKETCH="$RAIZ/firmware/luz-sinric"
      BUILD="$RAIZ/.build-sinric"
      ARQ_SECRETS="$SKETCH/secrets-sinric.h"
      # A SinricPro 4.x usa std::variant, que é C++17. O core 2.0.17 compila em
      # C++11 por padrão, então o padrão precisa ser forçado aqui.
      EXTRA_FLAGS=(--build-property "compiler.cpp.extra_flags=-std=gnu++17")
      ;;
    completo|luz-completo|tudo)
      SKETCH="$RAIZ/firmware/luz-completo"
      BUILD="$RAIZ/.build-completo"
      ARQ_SECRETS="$SKETCH/secrets-completo.h"
      EXTRA_FLAGS=(--build-property "compiler.cpp.extra_flags=-std=gnu++17")
      ;;
    rgb|luz-rgb|ws2812)
      SKETCH="$RAIZ/firmware/luz-rgb"
      BUILD="$RAIZ/.build-rgb"
      ARQ_SECRETS="$SKETCH/secrets-rgb.h"
      # FastLED somada a SinricPro e TLS passa de 1,3 MB e não cabe na partição
      # padrão. O esquema min_spiffs dá 1,9 MB para a aplicação e mantém OTA.
      #
      # As duas macros da FastLED são o que faz a fita acender; o cabeçalho do
      # luz-rgb.ino conta a história inteira. Resumo: a FastLED 3.10 pergunta por
      # SOC_RMT_SUPPORTED, que só existe do ESP-IDF 5 em diante, conclui que a
      # placa não tem RMT e cai num driver que bate o pino na unha — timing que o
      # Wi-Fi atrapalha e a fita não entende. Precisa ser -D na linha de comando,
      # e não #define no sketch, porque os .cpp da própria FastLED são compilados
      # à parte e também precisam enxergar.
      EXTRA_FLAGS=(
        --build-property "compiler.cpp.extra_flags=-std=gnu++17"
        --board-options "PartitionScheme=min_spiffs"
      )
      ;;
    diagnostico-fita|diag-fita)
      SKETCH="$RAIZ/firmware/diagnostico-fita"
      BUILD="$RAIZ/.build-diag-fita"
      # Sem rede e sem credencial: é só varredura de pino com a FastLED.
      ARQ_SECRETS=""
      EXTRA_FLAGS=()
      ;;
    diagnostico|diag)
      SKETCH="$RAIZ/firmware/diagnostico-rele"
      BUILD="$RAIZ/.build-diag"
      # Não usa rede nem credenciais: é só varredura de pino.
      ARQ_SECRETS=""
      EXTRA_FLAGS=()
      ;;
    cafeteira|cafe)
      SKETCH="$RAIZ/firmware/cafeteira"
      BUILD="$RAIZ/.build-cafeteira"
      ARQ_SECRETS="$SKETCH/secrets-cafeteira.h"
      EXTRA_FLAGS=(--build-property "compiler.cpp.extra_flags=-std=gnu++17")
      ;;
    # --------------------------------------------------------- integrações
    # Aparelhos para as placas que ainda vão chegar. Cada um é uma pasta em
    # firmware/integracoes com o secrets.h próprio; nada aqui toca nos
    # firmwares que já estão gravados.
    temperatura|dht|sensor-temperatura)
      SKETCH="$RAIZ/firmware/integracoes/sensor-temperatura"
      BUILD="$RAIZ/.build-temperatura"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    presenca|pir|sensor-presenca)
      SKETCH="$RAIZ/firmware/integracoes/sensor-presenca"
      BUILD="$RAIZ/.build-presenca"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    fechadura|trava)
      SKETCH="$RAIZ/firmware/integracoes/fechadura"
      BUILD="$RAIZ/.build-fechadura"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    tomada|consumo|tomada-medida)
      SKETCH="$RAIZ/firmware/integracoes/tomada-medida"
      BUILD="$RAIZ/.build-tomada"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    ar|ar-condicionado)
      SKETCH="$RAIZ/firmware/integracoes/ar-condicionado"
      BUILD="$RAIZ/.build-ar"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    regua|regua-tomadas)
      SKETCH="$RAIZ/firmware/integracoes/regua-tomadas"
      BUILD="$RAIZ/.build-regua"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    aquecedor|termostato|aquecedor-termostato)
      SKETCH="$RAIZ/firmware/integracoes/aquecedor-termostato"
      BUILD="$RAIZ/.build-aquecedor"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    roteador|watchdog|roteador-watchdog)
      SKETCH="$RAIZ/firmware/integracoes/roteador-watchdog"
      BUILD="$RAIZ/.build-roteador"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    porta|sensor-porta)
      SKETCH="$RAIZ/firmware/integracoes/sensor-porta"
      BUILD="$RAIZ/.build-porta"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    agua|vazamento|sensor-agua)
      SKETCH="$RAIZ/firmware/integracoes/sensor-agua"
      BUILD="$RAIZ/.build-agua"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    cortina|persiana)
      SKETCH="$RAIZ/firmware/integracoes/cortina"
      BUILD="$RAIZ/.build-cortina"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    medidor|medidor-casa)
      SKETCH="$RAIZ/firmware/integracoes/medidor-casa"
      BUILD="$RAIZ/.build-medidor"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    universal|controle-universal)
      SKETCH="$RAIZ/firmware/integracoes/controle-universal"
      BUILD="$RAIZ/.build-universal"
      ARQ_SECRETS="$SKETCH/secrets.h"
      flags_de_integracao
      ;;
    ar-descobrir|descobrir-ir)
      SKETCH="$RAIZ/firmware/integracoes/ar-descobrir"
      BUILD="$RAIZ/.build-ar-descobrir"
      # Sketch de bancada: lê o controle remoto e imprime. Não usa rede.
      ARQ_SECRETS=""
      EXTRA_FLAGS=()
      ;;
    camera|cam)
      SKETCH="$RAIZ/firmware/integracoes/camera"
      BUILD="$RAIZ/.build-camera"
      ARQ_SECRETS="$SKETCH/secrets.h"
      # A ESP32-CAM é outra placa: 4 MB de flash com PSRAM, e o perfil padrão
      # dela já deixa 3 MB para a aplicação — min_spiffs aqui só atrapalharia.
      FQBN="esp32:esp32:esp32cam"
      ARQUITETURA="esp32"
      EXTRA_FLAGS=(
        --build-property "compiler.cpp.extra_flags=-std=gnu++17"
        --libraries "$BIBLIOTECAS_LOCAIS"
      )
      ;;
    # ------------------------------------------------------- outras placas
    # O projeto nasceu só de ESP32. A partir daqui não é mais: a AlexaIotBase
    # passou por uma camada de compatibilidade (firmware/integracoes/biblioteca/
    # AlexaIotBase/src/placas.h) e o mesmo aparelho compila para outra
    # arquitetura. O que muda por placa está lá, não aqui.
    r4|uno-r4|unor4|arduino)
      SKETCH="$RAIZ/firmware/uno-r4-wifi"
      BUILD="$RAIZ/.build-r4"
      ARQ_SECRETS="$SKETCH/secrets.h"
      FQBN="arduino:renesas_uno:unor4wifi"
      ARQUITETURA="renesas_uno"
      # Nada de -std=gnu++17 aqui: o core do Renesas já compila em C++17, e a
      # flag existia por causa da SinricPro, que nem compila para esta placa.
      # Nada de PartitionScheme: quem tem esquema de partição é o ESP. O que
      # sobra da receita das integrações é a única parte que não era do ESP: o
      # caminho da AlexaIotBase.
      EXTRA_FLAGS=(--libraries "$BIBLIOTECAS_LOCAIS")
      ;;

    *)
      echo "Firmware desconhecido: $alvo" >&2
      echo "Placas em uso: alexa, sinric, completo, rgb, cafeteira, diagnostico, diagnostico-fita" >&2
      echo "Outras placas: r4 (Arduino UNO R4 WiFi)" >&2
      echo "Integrações:   temperatura, presenca, fechadura, tomada, ar, ar-descobrir, camera," >&2
      echo "               regua, aquecedor, roteador, porta, agua, cortina, medidor, universal" >&2
      echo "Outra placa:   PLACA=r4 $0 cortina" >&2
      exit 1
      ;;
  esac

  # Depois do case, para poder sobrescrever o que ele decidiu.
  aplicar_placa_alternativa
}

# ---------------------------------------------------------------- outra placa
#
# `PLACA=r4 ./scripts/gravar.sh cortina` compila o mesmo sketch para o Arduino
# UNO R4 WiFi.
#
# Existe porque a alternativa era um alvo por (sketch × placa): quinze
# integrações vezes o número de placas, todas repetindo o mesmo caminho de
# pasta. O que muda de uma placa para outra não é o sketch — é o FQBN e as
# opções que só o core do ESP entende.
#
# Os `--build-property` e `--board-options` do alvo original são descartados de
# propósito: `-std=gnu++17` existia por causa da SinricPro (que não compila fora
# do ESP) e `PartitionScheme` é conceito de flash do Espressif. Mandar qualquer
# um dos dois para o Renesas faz o arduino-cli abortar antes de compilar, com um
# erro que fala da opção e não da placa.
#
# A pasta de build também muda: um `.build-cortina` com objeto de Xtensa dentro
# e outro de ARM por cima é meia hora procurando erro de link.
# Só traduz o apelido em FQBN e arquitetura. Serve para quem não compila nada —
# o monitor serial e o projeto-da-placa.sh precisam saber com que placa estão
# falando, sem escolher sketch nenhum.
traduzir_placa() {
  case "${1:-${PLACA:-}}" in
    ""|esp32|padrao)
      return 0
      ;;
    r4|uno-r4|unor4|renesas_uno)
      FQBN="arduino:renesas_uno:unor4wifi"
      ARQUITETURA="renesas_uno"
      ;;
    *)
      echo "Placa desconhecida: ${1:-${PLACA:-}}" >&2
      echo "Conhecidas: r4 (Arduino UNO R4 WiFi), esp32 (o padrão)" >&2
      exit 1
      ;;
  esac
}

# O contrário: dada uma porta, que arquitetura está do outro lado?
#
# O arduino-cli reconhece pelo VID as placas cujo fabricante fez o chip USB — as
# da Arduino sempre. Num ESP32 de kit ele não tem como saber: o que o sistema
# enxerga é um CH340, que também é de mouse e de balança. Por isso o padrão é
# esp32: é a única placa daqui que não se identifica, então "não reconheci" e
# "é um ESP32" são a mesma resposta nesta bancada.
arquitetura_da_porta() {
  local porta="$1"
  local achada
  achada="$(arduino-cli board list --format json 2>/dev/null | PORTA_ALVO="$porta" python3 -c '
import json, os, sys
alvo = os.environ["PORTA_ALVO"]
try:
    portas = json.load(sys.stdin).get("detected_ports", [])
except Exception:
    sys.exit(0)
for e in portas:
    if e["port"]["address"] != alvo:
        continue
    for placa in e.get("matching_boards") or []:
        fqbn = placa.get("fqbn", "")
        if fqbn:
            print(fqbn.split(":")[1])
            break
' || true)"
  echo "${achada:-esp32}"
}

# Traduz arquitetura de volta no apelido que o PLACA= entende.
apelido_da_arquitetura() {
  case "$1" in
    renesas_uno) echo r4 ;;
    *)           echo esp32 ;;
  esac
}

aplicar_placa_alternativa() {
  [[ -z "${PLACA:-}" ]] && return 0

  local antes_arq="$ARQUITETURA"
  traduzir_placa
  # PLACA=esp32 é explícito e legítimo; só não muda nada.
  [[ "$ARQUITETURA" == "$antes_arq" ]] && return 0

  BUILD="$BUILD-$ARQUITETURA"
  EXTRA_FLAGS=(--libraries "$BIBLIOTECAS_LOCAIS")

  # O secrets.h é por placa, e não por sketch, quando a placa muda: o token do
  # aparelho e o namespace MQTT são de UM dispositivo, e a mesma cortina em duas
  # placas são dois dispositivos. Se houver um específico, ele ganha.
  if [[ -n "${ARQ_SECRETS:-}" && -f "${ARQ_SECRETS%.h}-$PLACA.h" ]]; then
    ARQ_SECRETS="${ARQ_SECRETS%.h}-$PLACA.h"

    # E aqui está a parte que não é burocracia. Quem inclui o secrets é o
    # pré-processador, lendo o `#include` do .ino — este script não tem como
    # trocar isso por fora. Sem a conferência abaixo, o que acontece é o que já
    # aconteceu: o script valida o secrets-r4.h, o sketch inclui o secrets.h, e
    # a gravação termina com "Done" enquanto a placa sobe com a rede de outra.
    #
    # Um `grep` e não algo mais esperto de propósito: o custo de um falso
    # positivo aqui é uma mensagem lida à toa; o de um falso negativo é meia
    # hora com o osciloscópio no lugar errado.
    local arquivo_ino
    arquivo_ino="$(ls "$SKETCH"/*.ino 2>/dev/null | head -1)"
    if [[ -n "$arquivo_ino" ]] && ! grep -q "$(basename "$ARQ_SECRETS")" "$arquivo_ino"; then
      echo "Existe $(basename "$ARQ_SECRETS"), e $(basename "$arquivo_ino") não o inclui." >&2
      echo "" >&2
      echo "Gravar assim compila o secrets.h do ESP32 dentro do binário da outra" >&2
      echo "placa: a rede e o token seriam os do aparelho errado, sem erro nenhum." >&2
      echo "" >&2
      echo "Acrescente no sketch, antes do <AlexaIotBase.h>:" >&2
      echo "" >&2
      echo "  #if defined(ARDUINO_UNOWIFIR4)" >&2
      echo "    #include \"$(basename "$ARQ_SECRETS")\"" >&2
      echo "  #else" >&2
      echo "    #include \"secrets.h\"" >&2
      echo "  #endif" >&2
      exit 1
    fi
  fi
}

# Descobre a porta da placa. Pode ser forçada com:  PORTA=/dev/cu.xxx ./script.sh
#
# Ela era um glob simples, e o glob bastava enquanto todas as placas da bancada
# eram ESP32 com CH340: ou havia uma, ou o script mandava escolher. Com placas
# de arquiteturas diferentes ligadas ao mesmo tempo isso passou a errar de um
# jeito caro — gravar um binário de ARM num ESP32 não dá erro de compilação, dá
# uma placa que não sobe.
#
# Agora existe um passo antes do glob: o arduino-cli reconhece pelo USB algumas
# placas (as da Arduino sempre, porque o VID é delas). Quando ele reconhece uma
# que casa com a arquitetura do alvo, é essa. O glob continua embaixo porque um
# ESP32 de kit não é reconhecível: o que o sistema enxerga é o conversor CH340,
# que também é de mouse e de balança.
detectar_porta() {
  if [[ -n "${PORTA:-}" ]]; then
    echo "$PORTA"
    return
  fi

  # Placas que o arduino-cli identifica sozinho, separadas em "casa com o alvo"
  # e "é de outra arquitetura". A segunda lista é o que o glob precisa ignorar.
  local reconhecidas descartadas
  reconhecidas="$(portas_por_arquitetura "$ARQUITETURA" iguais)"
  descartadas="$(portas_por_arquitetura "$ARQUITETURA" outras)"

  if [[ -n "$reconhecidas" ]]; then
    local n
    n="$(echo "$reconhecidas" | wc -l | tr -d ' ')"
    if [[ "$n" -eq 1 ]]; then
      echo "$reconhecidas"
      return
    fi
    echo "Mais de uma placa $ARQUITETURA reconhecida:" >&2
    echo "$reconhecidas" | sed 's/^/  /' >&2
    echo "Escolha uma com:  PORTA=$(echo "$reconhecidas" | head -1) $0" >&2
    exit 1
  fi

  local achadas=()
  for p in /dev/cu.usbserial-* /dev/cu.wchusbserial* /dev/cu.SLAB_USBtoUART* /dev/cu.usbmodem*; do
    [[ -e "$p" ]] || continue
    # Uma porta que o arduino-cli já disse ser de outra arquitetura não entra
    # aqui nem para contar: senão o UNO R4 na mesa faria o script desistir de
    # gravar o ESP32 por "mais de uma porta encontrada".
    grep -qxF "$p" <<<"$descartadas" && continue
    achadas+=("$p")
  done

  if [[ ${#achadas[@]} -eq 0 ]]; then
    echo "Nenhuma porta serial encontrada para $ARQUITETURA. A placa esta conectada?" >&2
    echo "Dica: use um cabo USB de dados, nao um cabo so de carga." >&2
    [[ -n "$descartadas" ]] && {
      echo "Ha placa(s) de outra arquitetura ligada(s):" >&2
      echo "$descartadas" | sed 's/^/  /' >&2
    }
    exit 1
  fi

  if [[ ${#achadas[@]} -gt 1 ]]; then
    echo "Mais de uma porta encontrada: ${achadas[*]}" >&2
    echo "Escolha uma com:  PORTA=${achadas[0]} $0" >&2
    exit 1
  fi

  echo "${achadas[0]}"
}

# Lista os caminhos de porta que o arduino-cli reconheceu, filtrando por
# arquitetura. `iguais` traz as da arquitetura pedida, `outras` traz o resto.
#
# O `2>/dev/null || true` não é preguiça: em máquina sem arduino-cli no PATH
# (ou com o índice de placas ainda não baixado) o certo é cair no glob antigo,
# não abortar a gravação.
portas_por_arquitetura() {
  local arquitetura="$1" modo="$2"
  arduino-cli board list --format json 2>/dev/null | ARQ="$arquitetura" MODO="$modo" python3 -c '
import json, os, sys

arquitetura = os.environ["ARQ"]
modo = os.environ["MODO"]

try:
    portas = json.load(sys.stdin).get("detected_ports", [])
except Exception:
    sys.exit(0)

for entrada in portas:
    placas = entrada.get("matching_boards") or []
    if not placas:
        continue
    # O FQBN é "pacote:arquitetura:placa"; o do meio é o que decide.
    arqs = {p.get("fqbn", "").split(":")[1] for p in placas if p.get("fqbn")}
    casa = arquitetura in arqs
    if casa == (modo == "iguais"):
        print(entrada["port"]["address"])
' || true
}

# Senha e hostname do OTA saem do próprio .ino, que já é onde estão definidos.
# Ler daqui evita uma segunda cópia que envelhece sem ninguém perceber.
ler_ota() {
  local arquivo
  arquivo="$(ls "$SKETCH"/*.ino | head -1)"
  SENHA_OTA="$(sed -n 's/^#define SENHA_OTA "\(.*\)"$/\1/p' "$arquivo" | head -1)"
  HOSTNAME_OTA="$(sed -n 's/^#define HOSTNAME "\(.*\)"$/\1/p' "$arquivo" | head -1)"

  if [[ -z "$SENHA_OTA" ]]; then
    echo "Este firmware nao tem OTA: $(basename "$SKETCH")" >&2
    exit 1
  fi
}

# Caminho do espota.py do core instalado. A versao vem de VERSAO_CORE para os
# dois nunca saírem de sincronia.
caminho_espota() {
  local p="$HOME/Library/Arduino15/packages/esp32/hardware/esp32/$VERSAO_CORE/tools/espota.py"
  if [[ ! -f "$p" ]]; then
    echo "espota.py nao encontrado em $p" >&2
    echo "Rode ./scripts/setup.sh para instalar o core do ESP32." >&2
    exit 1
  fi
  echo "$p"
}

conferir_secrets() {
  # Firmware de diagnóstico não tem credenciais para conferir.
  [[ -z "${ARQ_SECRETS:-}" ]] && return 0

  if [[ ! -f "$ARQ_SECRETS" ]]; then
    echo "Falta o arquivo $ARQ_SECRETS" >&2
    echo "Crie a partir do exemplo ao lado e preencha." >&2
    exit 1
  fi

  if grep -q "NOME_DA_SUA_REDE" "$ARQ_SECRETS"; then
    echo "O Wi-Fi ainda nao foi configurado em $ARQ_SECRETS" >&2
    if [[ "$SKETCH" == *"/integracoes/"* ]]; then
      echo "Preencha WIFI_SSID e WIFI_PASS nesse arquivo." >&2
    else
      echo "Rode:  ./scripts/wifi.sh" >&2
    fi
    exit 1
  fi
}
