#!/usr/bin/env python3
"""Reseta o ESP32 e mostra o log serial com o tempo de cada linha.

Diferente do monitor.sh, este script pulsa DTR/RTS para reiniciar a placa antes
de ler, então o boot inteiro aparece. É o que serve para ver a sequência
"conectou no Wi-Fi, pegou IP, chegou na nuvem" sem depender de plugar o cabo na
hora certa. Também funciona com a saída redirecionada para arquivo, coisa que o
monitor do arduino-cli não faz.

    python3 scripts/boot.py                    porta detectada, 30 segundos
    python3 scripts/boot.py /dev/cu.xxx 60     porta e duração explícitas

Precisa do pyserial:  python3 -m pip install pyserial
"""
import glob
import sys
import time

try:
    import serial
except ImportError:
    sys.exit("falta o pyserial. Instale com:  python3 -m pip install pyserial")


def achar_porta():
    for padrao in ("/dev/cu.usbserial-*", "/dev/cu.wchusbserial*", "/dev/cu.SLAB_USBtoUART*"):
        achadas = glob.glob(padrao)
        if achadas:
            return achadas[0]
    sys.exit("nenhuma porta serial encontrada. O ESP32 esta conectado?")


porta = sys.argv[1] if len(sys.argv) > 1 else achar_porta()
dur = float(sys.argv[2]) if len(sys.argv) > 2 else 30.0

print(f"# {porta} a 115200, {dur:.0f}s, resetando a placa", flush=True)
s = serial.Serial(porta, 115200, timeout=0.2)

# Sequência de reset do ESP32: EN em LOW pelo RTS, IO0 alto pelo DTR para a
# placa subir em modo normal, depois solta o EN.
s.setDTR(False)
s.setRTS(True)
time.sleep(0.15)
s.setRTS(False)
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
