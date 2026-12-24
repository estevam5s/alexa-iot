#!/usr/bin/env bash
# Descobre o que está gravado nas placas ligadas, e troca de projeto.
#
#   ./scripts/projeto-da-placa.sh              o que há em CADA placa ligada
#   ./scripts/projeto-da-placa.sh ar           converte para ar-condicionado
#   ./scripts/projeto-da-placa.sh cafeteira    converte de volta
#   ./scripts/projeto-da-placa.sh cortina      a cortina, no UNO R4 WiFi
#
# Existe porque uma placa de ESP32 é cara demais para ficar parada e barata
# demais para justificar comprar uma por experimento. A mesma placa roda a
# cafeteira hoje e o ar-condicionado amanhã.
#
# O que torna isso seguro é o cfgGarantirDono, em config-remota.h: cada sketch
# carimba o nome dele na NVS, e quem encontra carimbo de outro apaga tudo e
# recomeça do secrets.h. Sem isso o ar subiria com a base MQTT e o device do
# Sinric da cafeteira — conectando, publicando e parecendo saudável enquanto
# responde pelo aparelho errado. Já quase aconteceu.
#
# ------------------------------------------------------------------ 23/08/2026
# Este script nasceu quando toda placa da bancada era um ESP32 com CH340, e as
# duas suposições que ele fazia deixaram de valer no dia em que um Arduino UNO
# R4 WiFi entrou no projeto da cortina:
#
#  1. Procurava só por `/dev/cu.usbserial-*`. O R4 tem USB nativo e aparece como
#     `usbmodem` — ele estava ligado e o script dizia "achei 0 placas".
#  2. Chamava `gravar.sh <alvo>` sem dizer a placa, o que compilaria um binário
#     de Xtensa para mandar num ARM. Não dá erro de compilação: dá uma placa que
#     não sobe, e uma hora procurando o motivo.
#
# Agora ele lista TODAS as placas ligadas com o projeto de cada uma, e a
# arquitetura sai da própria porta antes de qualquer gravação.
set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/comum.sh"
cd "$RAIZ"

# O banner do boot é a ÚNICA fonte confiável do que está gravado. O número da
# porta não serve: o macOS renumera, e a porta da fita já apareceu como a da
# cafeteira nesta bancada.
# Traduz o banner do boot no nome do projeto.
#
# Um "case" e não um array associativo: o bash que a Apple distribui é o 3.2,
# de 2007, e ele não tem `declare -A`. Script de bancada que só roda no bash do
# Homebrew é script que falha no dia em que alguém clona o projeto.
#
# Os sketches principais escrevem o banner à mão; os de integração recebem um da
# AlexaIotBase, no formato "=== <APARELHO> em <PLACA> ===". Por isso os padrões
# abaixo são trechos, não linhas inteiras.
projeto_do_banner() {
  case "$1" in
    *"Cafeteira: Alexa + MQTT + Supabase"*)     echo cafeteira ;;
    *"descobrir o protocolo do ar"*)            echo ar-descobrir ;;
    *"ar-condicionado em"*)                     echo ar ;;
    *"Fita endereçável: cor, brilho"*)          echo rgb ;;
    *"Fita de LED: Alexa + MQTT + Supabase"*)   echo completo ;;
    *"diagnóstico da fita"*)                    echo diagnostico-fita ;;
    *"Diagnostico do rele"*)                    echo diagnostico ;;
    *"tomada-medida em"*)                       echo tomada ;;
    *"sensor-temperatura em"*)                  echo temperatura ;;
    *"sensor-presenca em"*)                     echo presenca ;;
    *"fechadura em"*)                           echo fechadura ;;
    *"camera em"*)                              echo camera ;;
    *"cortina em"*)                             echo cortina ;;
    *"regua-tomadas em"*)                       echo regua ;;
    *"aquecedor-termostato em"*)                echo aquecedor ;;
    *"roteador-watchdog em"*)                   echo roteador ;;
    *"sensor-porta em"*)                        echo porta ;;
    *"sensor-agua em"*)                         echo agua ;;
    *"medidor-casa em"*)                        echo medidor ;;
    *"controle-universal em"*)                  echo universal ;;
    *"uno-r4-wifi em"*)                         echo r4 ;;
    *)                                          echo desconhecido ;;
  esac
}


# Toda porta que pode ser placa deste projeto. Inclui `usbmodem`, que é como
# aparece qualquer placa com USB nativo — o UNO R4 e também um ESP32-S3.
portas_de_placa() {
  local achadas=()
  for p in /dev/cu.usbserial-* /dev/cu.wchusbserial* /dev/cu.SLAB_USBtoUART* /dev/cu.usbmodem*; do
    [[ -e "$p" ]] && achadas+=("$p")
  done
  printf '%s\n' ${achadas[@]+"${achadas[@]}"}
}

ler_banner() {
  # Reseta pelo DTR/RTS e lê os primeiros segundos: é onde o banner sai.
  #
  # ⚠️ No UNO R4 WiFi isso pode não resetar: o USB é do próprio chip, e o pulso
  # de DTR que reinicia um ESP32 (onde ele passa por um transistor no CH340) não
  # tem esse caminho aqui. Se o banner não aparecer, aperte o RESET da placa
  # enquanto o script escuta — é o que a mensagem lá embaixo pede.
  "$(python_com_serial)" - "$1" "${2:-6}" <<'PY'
import sys, time
try:
    import serial
except ImportError:
    sys.exit("falta o pyserial: python3 -m pip install pyserial")
s = serial.Serial()
s.port, s.baudrate, s.timeout = sys.argv[1], 115200, 0.2

# Mesma armadilha do boot.py: num CDC nativo o DTR é o "há alguém lendo" que o
# firmware espera, e baixá-lo — como a sequência de reset do ESP32 faz — cala a
# placa. Aqui isso apareceria como "banner: nenhum" numa placa saudável.
nativo = "usbmodem" in sys.argv[1]
s.dtr = nativo
s.rts = True
s.open()
if not nativo:
    time.sleep(0.1)
    s.rts = False
fim = time.time() + float(sys.argv[2] if len(sys.argv) > 2 else 6)
while time.time() < fim:
    linha = s.readline().decode("utf8", "replace")
    if "===" in linha:
        print(linha.strip().strip("= ").strip())
        break
s.close()
PY
}

# Um `while read` e não `mapfile`: o bash que a Apple distribui é o 3.2, de
# 2007, e não tem mapfile — a mesma razão pela qual o `case` acima não é um
# array associativo. Script de bancada que só roda no bash do Homebrew é script
# que falha no dia em que alguém clona o projeto.
PORTAS=()
while IFS= read -r linha; do
  [[ -n "$linha" ]] && PORTAS+=("$linha")
done < <(portas_de_placa)

if [[ -n "${PORTA:-}" ]]; then
  PORTAS=("$PORTA")
fi

if (( ${#PORTAS[@]} == 0 )); then
  echo "Nenhuma placa no cabo." >&2
  echo "Se ela está ligada e não aparece, o cabo pode ser só de carga: cabo sem" >&2
  echo "os fios de dados não cria porta nenhuma, e a placa acende igual." >&2
  exit 1
fi

# ----------------------------------------------------------- sem argumento
#
# Lista TODAS as placas, e não uma. É a pergunta que a bancada passou a fazer
# quando os projetos deixaram de caber numa placa só: não é "o que está gravado
# aqui", é "qual dessas é a cortina".
if [[ -z "${1:-}" ]]; then
  echo "==> lendo o banner de ${#PORTAS[@]} placa(s)"
  for porta in "${PORTAS[@]}"; do
    arq="$(arquitetura_da_porta "$porta")"

    # O banner sai uma vez, no boot. Num ESP32 o script provoca esse boot pelo
    # DTR; numa placa de USB nativo não há esse caminho, e quem reinicia é o
    # dedo. Pedir ANTES de escutar — e não depois, num aviso de consolo — é a
    # diferença entre funcionar e não funcionar.
    janela=6
    if [[ "$arq" == "renesas_uno" ]]; then
      echo
      echo "  $porta é uma placa de USB nativo: ela não reseta pelo cabo."
      echo "  APERTE O BOTÃO RESET dela agora — escutando por 15 segundos."
      janela=15
    fi

    banner="$(ler_banner "$porta" "$janela" || true)"
    projeto="$(projeto_do_banner "$banner")"
    echo
    echo "  $porta"
    echo "    arquitetura : $arq"
    echo "    banner      : ${banner:-(nenhum — sem firmware do projeto, ou não resetou)}"
    echo "    projeto     : $projeto"
    if [[ -z "$banner" && "$arq" == "renesas_uno" ]]; then
      echo "    (nada saiu — o RESET não foi apertado a tempo, ou a placa está"
      echo "     sem firmware deste projeto)"
    fi
  done
  echo
  echo "Para trocar:  $0 ar  |  $0 cafeteira  |  $0 cortina"
  echo "Com mais de uma ligada:  PORTA=${PORTAS[0]} $0 <projeto>"
  exit 0
fi

# ------------------------------------------------------------ com argumento
ALVO="$1"

if (( ${#PORTAS[@]} > 1 )); then
  echo "Mais de uma placa ligada: ${PORTAS[*]}" >&2
  echo "Diga em qual gravar:  PORTA=${PORTAS[0]} $0 $ALVO" >&2
  echo "Para ver o que há em cada uma, rode sem argumento." >&2
  exit 1
fi

PORTA="${PORTAS[0]}"
ARQ_DA_PORTA="$(arquitetura_da_porta "$PORTA")"
APELIDO="$(apelido_da_arquitetura "$ARQ_DA_PORTA")"

echo "==> lendo o banner de $PORTA ($ARQ_DA_PORTA)"
JANELA=6
if [[ "$ARQ_DA_PORTA" == "renesas_uno" ]]; then
  echo "    USB nativo: APERTE O RESET da placa agora (15 s de escuta)"
  JANELA=15
fi
BANNER="$(ler_banner "$PORTA" "$JANELA" || true)"
ATUAL="$(projeto_do_banner "$BANNER")"

if [[ "$ATUAL" == "$ALVO" ]]; then
  echo "==> já está com \"$ALVO\". Nada a fazer."
  exit 0
fi

echo
echo "  de  : $ATUAL"
echo "  para: $ALVO"
echo "  placa: $ARQ_DA_PORTA"
echo

if [[ "$ATUAL" == "cafeteira" ]]; then
  # Regravar não desliga relé: durante a gravação a placa fica sem firmware, e
  # o relé permanece no estado em que estava. Se houver algo plugado nele, isso
  # importa.
  echo "  ATENÇÃO: a cafeteira usa relé. Regravar NÃO o desliga — ele fica"
  echo "  como está durante toda a gravação. Confira o que está plugado."
  echo
fi

if [[ "$ARQ_DA_PORTA" == "renesas_uno" ]]; then
  echo "  Esta é uma placa Renesas: sem SinricPro (voz direta) e sem gravação"
  echo "  pela rede. O comando pelo painel e pelo app funciona igual."
  echo
fi

read -rp "Confirma? [s/N] " OK
[[ "$OK" == "s" || "$OK" == "S" ]] || { echo "cancelado."; exit 0; }

# A arquitetura sai da PORTA, não de um palpite. Sem isto, converter a cortina
# na placa errada compilaria Xtensa para gravar num ARM: o arduino-cli não
# reclama, e o que sobra é uma placa muda.
PORTA="$PORTA" PLACA="$APELIDO" ./scripts/gravar.sh "$ALVO"

echo
echo "==> conferindo pelo banner que a troca aconteceu"
sleep 3
NOVO="$(ler_banner "$PORTA" "$JANELA" || true)"
echo "  banner agora: ${NOVO:-(não li)}"
if [[ "$(projeto_do_banner "$NOVO")" == "$ALVO" ]]; then
  echo "  confirmado: a placa está com \"$ALVO\"."
  echo
  if [[ "$ARQ_DA_PORTA" == "esp32" ]]; then
    echo "  A NVS do projeto anterior foi apagada no primeiro boot (cfgGarantirDono),"
    echo "  então ela sobe com o secrets.h e busca a configuração do banco em até"
    echo "  um minuto. Acompanhe com:  python3 scripts/boot.py"
  else
    echo "  As integrações leem tudo do secrets.h: não há configuração remota nem"
    echo "  NVS para limpar. Acompanhe com:  python3 scripts/boot.py $PORTA"
  fi
  exit 0
fi
echo "  o banner não confirma \"$ALVO\". Veja o log:  python3 scripts/boot.py $PORTA" >&2
exit 1
