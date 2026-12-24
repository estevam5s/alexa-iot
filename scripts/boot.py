#!/usr/bin/env python3
"""Reseta a placa e mostra o log serial com o tempo de cada linha.

Diferente do monitor.sh, este script pulsa DTR/RTS para reiniciar a placa antes
de ler, então o boot inteiro aparece. É o que serve para ver a sequência
"conectou no Wi-Fi, pegou IP, chegou na nuvem" sem depender de plugar o cabo na
hora certa. Também funciona com a saída redirecionada para arquivo, coisa que o
monitor do arduino-cli não faz.

    python3 scripts/boot.py                    porta detectada, 30 segundos
    python3 scripts/boot.py /dev/cu.xxx 60     porta e duração explícitas

⚠️ O reset por DTR/RTS é do ESP32, onde essas linhas passam por dois
transistores no CH340 e chegam no EN e no IO0. Numa placa de USB nativo — o
Arduino UNO R4 WiFi — não existe esse caminho: o script abre a porta e escuta,
mas quem reinicia é o botão RESET. Ele avisa quando reconhece uma dessas.

⚠️⚠️ E mais: nessas placas, baixar o DTR não é só inútil, é nocivo. Num CDC
nativo o DTR é o sinal de "o host abriu o terminal", e o firmware para de
escrever quando ele cai. Este script baixava o DTR em toda placa — e no UNO R4
o resultado eram 75 segundos de escuta e 0 bytes, com a placa funcionando
perfeitamente do outro lado. Custou uma hora de desconfiança do firmware.

Precisa do pyserial:  python3 -m pip install pyserial
"""
import glob
import sys
import time

try:
    import serial
except ImportError:
    sys.exit("falta o pyserial. Instale com:  python3 -m pip install pyserial")


# `usbmodem` entrou aqui em 23/08/2026: é como aparece qualquer placa com USB
# nativo, e enquanto ele faltava o Arduino UNO R4 WiFi estava no cabo e o script
# dizia que não havia placa nenhuma.
PADROES = (
    "/dev/cu.usbserial-*",
    "/dev/cu.wchusbserial*",
    "/dev/cu.SLAB_USBtoUART*",
    "/dev/cu.usbmodem*",
)


def achar_porta():
    for padrao in PADROES:
        achadas = glob.glob(padrao)
        if achadas:
            return achadas[0]
    sys.exit("nenhuma porta serial encontrada. A placa esta conectada?")


def reseta_por_dtr(porta):
    """O pulso de DTR/RTS reinicia esta placa?

    Só no ESP32, e por acidente feliz de projeto: as duas linhas passam por
    transistores no conversor USB-serial e chegam no EN e no IO0. Numa placa
    cujo USB é do próprio microcontrolador não há conversor, não há transistor,
    e o pulso não vai a lugar nenhum.
    """
    return "usbmodem" not in porta


porta = sys.argv[1] if len(sys.argv) > 1 else achar_porta()
dur = float(sys.argv[2]) if len(sys.argv) > 2 else 30.0
com_reset = reseta_por_dtr(porta)

if com_reset:
    print(f"# {porta} a 115200, {dur:.0f}s, resetando a placa", flush=True)
else:
    print(f"# {porta} a 115200, {dur:.0f}s — USB nativo: aperte o RESET da placa",
          flush=True)

s = serial.Serial(porta, 115200, timeout=0.2)

if com_reset:
    # Sequência de reset do ESP32: EN em LOW pelo RTS, IO0 alto pelo DTR para a
    # placa subir em modo normal, depois solta o EN.
    s.setDTR(False)
    s.setRTS(True)
    time.sleep(0.15)
    s.setRTS(False)
else:
    # Num CDC nativo, DTR alto é o que diz ao firmware que há alguém lendo.
    # Deixá-lo baixo — como a sequência do ESP32 faz — cala a placa.
    s.setDTR(True)
    s.setRTS(True)

s.reset_input_buffer()

t0 = time.time()
total = 0
resto = b""
try:
    while time.time() - t0 < dur:
        dados = s.read(4096)
        if not dados:
            continue
        total += len(dados)
        resto += dados
        while b"\n" in resto:
            linha, resto = resto.split(b"\n", 1)
            print(f"[{time.time() - t0:6.2f}s] {linha.decode('utf-8', 'replace').rstrip()}", flush=True)
    if resto:
        print(f"[{time.time() - t0:6.2f}s] {resto.decode('utf-8', 'replace').rstrip()}", flush=True)
except KeyboardInterrupt:
    pass
finally:
    s.close()

print(f"\n# {total} bytes", flush=True)
