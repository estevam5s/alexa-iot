#!/usr/bin/env python3
"""Gera os STL da caixa do controlador da fita de LED.

O modelo em OpenSCAD ao lado é a fonte legível e parametrizável. Este script
existe porque nem todo mundo tem o OpenSCAD instalado, e porque ele consegue
conferir a malha depois de gerar — um STL torto só se revela depois de horas de
impressão perdidas.

A geometria é feita só de caixas alinhadas aos eixos, sem sobreposição. Duas
consequências boas: qualquer fatiador aceita, e o volume total pode ser conferido
somando o volume de cada caixa e comparando com o que o STL declara.

Todas as aberturas são entalhes abertos para cima. Furo no meio de uma parede
vertical obrigaria a impressora a fazer ponte sobre o vão; entalhe imprime
perfeito, sem suporte, e a tampa fecha por cima.

    python3 gerar-stl.py
"""

from __future__ import annotations

import struct
from pathlib import Path

AQUI = Path(__file__).parent

# --------------------------------------------------------------- medidas (mm)

PLACA_LARG, PLACA_PROF, PLACA_ESP = 70.0, 90.0, 1.6
FURO_BORDA = 3.5

FOLGA_LATERAL = 4.0
PAREDE = 2.5
PISO = 2.5
ALTURA_PAREDE = 35.0

APOIO_ALTURA = 5.0
APOIO_LADO = 7.0
APOIO_POCO = 2.7          # bolso quadrado: o M3 auto-atarraxante corta a rosca

TAMPA_ESP = 2.5
TAMPA_LABIO = 4.0
TAMPA_FOLGA = 0.35
PARAFUSO_PASSANTE = 3.4

INTERNO_LARG = PLACA_LARG + 2 * FOLGA_LATERAL      # 78
INTERNO_PROF = PLACA_PROF + 2 * FOLGA_LATERAL      # 98
EXTERNO_LARG = INTERNO_LARG + 2 * PAREDE           # 83
EXTERNO_PROF = INTERNO_PROF + 2 * PAREDE           # 103

ALTURA_LIVRE = ALTURA_PAREDE - PISO - APOIO_ALTURA - PLACA_ESP  # 25.9

# Entalhes: (posição ao longo da parede, largura, altura a partir do topo)
ENT_FORCA = (18.0, 9.0, 7.0)
ENT_FITA = (44.0, 9.0, 7.0)
ENT_USB = (26.0, 14.0, 9.0)

RESPIRO_LARG, RESPIRO_COMP, RESPIRO_QTD, RESPIRO_PASSO = 3.0, 30.0, 5, 6.0

APOIO_X = (PAREDE + FOLGA_LATERAL + FURO_BORDA,
           PAREDE + FOLGA_LATERAL + PLACA_LARG - FURO_BORDA)
APOIO_Y = (PAREDE + FOLGA_LATERAL + FURO_BORDA,
           PAREDE + FOLGA_LATERAL + PLACA_PROF - FURO_BORDA)


# ------------------------------------------------------------------ geometria

Caixa = tuple[float, float, float, float, float, float]  # x0,y0,z0,x1,y1,z1


def regiao_para_caixas(
    x0: float, y0: float, x1: float, y1: float,
    z0: float, z1: float,
    buracos: list[tuple[float, float, float, float]] | None = None,
) -> list[Caixa]:
    """Recorta um retângulo com buracos retangulares em caixas sem sobreposição.

    Corta na grade formada por todas as bordas, descarta as células que caem
    dentro de um buraco e junta o que sobrou em faixas horizontais. Sem
    sobreposição, o volume final é a soma simples de cada caixa — o que é
    justamente o que permite conferir o resultado no fim.
    """
    buracos = buracos or []

    xs = sorted({x0, x1} | {v for b in buracos for v in (b[0], b[2])
                            if x0 < v < x1})
    ys = sorted({y0, y1} | {v for b in buracos for v in (b[1], b[3])
                            if y0 < v < y1})

    caixas: list[Caixa] = []
    for j in range(len(ys) - 1):
        faixa_inicio: float | None = None
        for i in range(len(xs) - 1):
            cx = (xs[i] + xs[i + 1]) / 2
            cy = (ys[j] + ys[j + 1]) / 2
            cheio = not any(bx0 < cx < bx1 and by0 < cy < by1
                            for bx0, by0, bx1, by1 in buracos)
            if cheio and faixa_inicio is None:
                faixa_inicio = xs[i]
            if not cheio and faixa_inicio is not None:
                caixas.append((faixa_inicio, ys[j], z0, xs[i], ys[j + 1], z1))
                faixa_inicio = None
        if faixa_inicio is not None:
            caixas.append((faixa_inicio, ys[j], z0, xs[-1], ys[j + 1], z1))
    return caixas


def parede_com_entalhes(
    x0: float, y0: float, x1: float, y1: float,
    z0: float, z1: float,
    entalhes: list[tuple[float, float, float]],
    ao_longo_de_x: bool,
) -> list[Caixa]:
    """Parede vertical com recortes abertos no topo.

    Cada entalhe é (início, largura, altura medida a partir do topo). Abaixo da
    linha do entalhe mais fundo a parede é inteira; acima dela ela vira pedaços.
    """
    if not entalhes:
        return [(x0, y0, z0, x1, y1, z1)]

    caixas: list[Caixa] = []
    z_corte = z1 - max(e[2] for e in entalhes)
    if z_corte > z0:
        caixas.append((x0, y0, z0, x1, y1, z_corte))

    # Acima do corte, cada altura de entalhe vira uma fatia própria.
    alturas = sorted({z1 - e[2] for e in entalhes} | {z1})
    for k in range(len(alturas) - 1):
        za, zb = alturas[k], alturas[k + 1]
        vaos = [(e[0], e[0] + e[1]) for e in entalhes if z1 - e[2] <= za]
        if ao_longo_de_x:
            buracos = [(a, y0 - 1, b, y1 + 1) for a, b in vaos]
            caixas += regiao_para_caixas(x0, y0, x1, y1, za, zb, buracos)
        else:
            buracos = [(x0 - 1, a, x1 + 1, b) for a, b in vaos]
            caixas += regiao_para_caixas(x0, y0, x1, y1, za, zb, buracos)
    return caixas


def base() -> list[Caixa]:
    c: list[Caixa] = []

    # Piso inteiro.
    c.append((0, 0, 0, EXTERNO_LARG, EXTERNO_PROF, PISO))

    topo = ALTURA_PAREDE
    # Parede da frente: passa a força e a fita.
    c += parede_com_entalhes(
        0, 0, EXTERNO_LARG, PAREDE, PISO, topo,
        [ENT_FORCA, ENT_FITA], ao_longo_de_x=True)
    # Parede de trás, inteira.
    c.append((0, EXTERNO_PROF - PAREDE, PISO, EXTERNO_LARG, EXTERNO_PROF, topo))
    # Parede da esquerda: acesso ao USB do ESP32.
    c += parede_com_entalhes(
        0, PAREDE, PAREDE, EXTERNO_PROF - PAREDE, PISO, topo,
        [ENT_USB], ao_longo_de_x=False)
    # Parede da direita, inteira.
    c.append((EXTERNO_LARG - PAREDE, PAREDE, PISO,
              EXTERNO_LARG, EXTERNO_PROF - PAREDE, topo))

    # Apoios da placa, com bolso quadrado para o parafuso.
    for ax in APOIO_X:
        for ay in APOIO_Y:
            x0, y0 = ax - APOIO_LADO / 2, ay - APOIO_LADO / 2
            x1, y1 = ax + APOIO_LADO / 2, ay + APOIO_LADO / 2
            poco = (ax - APOIO_POCO / 2, ay - APOIO_POCO / 2,
                    ax + APOIO_POCO / 2, ay + APOIO_POCO / 2)
            # 1 mm maciço no fundo: o parafuso não atravessa o piso.
            c.append((x0, y0, PISO, x1, y1, PISO + 1))
            c += regiao_para_caixas(x0, y0, x1, y1,
                                    PISO + 1, PISO + APOIO_ALTURA, [poco])
    return c


def tampa() -> list[Caixa]:
    c: list[Caixa] = []

    respiros = []
    y_meio = EXTERNO_PROF / 2
    y_inicio = y_meio - (RESPIRO_QTD - 1) * RESPIRO_PASSO / 2
    for i in range(RESPIRO_QTD):
        y = y_inicio + i * RESPIRO_PASSO
        respiros.append((EXTERNO_LARG / 2 - RESPIRO_COMP / 2, y - RESPIRO_LARG / 2,
                         EXTERNO_LARG / 2 + RESPIRO_COMP / 2, y + RESPIRO_LARG / 2))

    parafusos = [(ax - PARAFUSO_PASSANTE / 2, ay - PARAFUSO_PASSANTE / 2,
                  ax + PARAFUSO_PASSANTE / 2, ay + PARAFUSO_PASSANTE / 2)
                 for ax in APOIO_X for ay in APOIO_Y]

    # A chapa fica em z de 0 a TAMPA_ESP; o lábio desce para z negativo, para a
    # peça assentar na mesa pelo lado de fora e imprimir sem suporte.
    c += regiao_para_caixas(0, 0, EXTERNO_LARG, EXTERNO_PROF,
                            0, TAMPA_ESP, respiros + parafusos)

    # Lábio: moldura que entra na cavidade e impede a tampa de escorregar.
    lx0 = PAREDE + TAMPA_FOLGA
    ly0 = PAREDE + TAMPA_FOLGA
    lx1 = EXTERNO_LARG - PAREDE - TAMPA_FOLGA
    ly1 = EXTERNO_PROF - PAREDE - TAMPA_FOLGA
    vazio = (lx0 + PAREDE, ly0 + PAREDE, lx1 - PAREDE, ly1 - PAREDE)
    c += regiao_para_caixas(lx0, ly0, lx1, ly1,
                            -TAMPA_LABIO, 0, [vazio])
    return c


# ----------------------------------------------------------------------- STL

def triangulos_da_caixa(b: Caixa):
    x0, y0, z0, x1, y1, z1 = b
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    # Normais para fora, na regra da mão direita.
    faces = [
        (0, 3, 2, (0, 0, -1)), (0, 2, 1, (0, 0, -1)),
        (4, 5, 6, (0, 0, 1)),  (4, 6, 7, (0, 0, 1)),
        (0, 1, 5, (0, -1, 0)), (0, 5, 4, (0, -1, 0)),
        (2, 3, 7, (0, 1, 0)),  (2, 7, 6, (0, 1, 0)),
        (0, 4, 7, (-1, 0, 0)), (0, 7, 3, (-1, 0, 0)),
        (1, 2, 6, (1, 0, 0)),  (1, 6, 5, (1, 0, 0)),
    ]
    for a, bb, cc, n in faces:
        yield n, v[a], v[bb], v[cc]


def escrever_stl(caminho: Path, caixas: list[Caixa], titulo: str) -> int:
    tris = [t for b in caixas for t in triangulos_da_caixa(b)]
    with open(caminho, "wb") as f:
        f.write(titulo.encode("ascii", "replace").ljust(80, b"\0")[:80])
        f.write(struct.pack("<I", len(tris)))
        for n, a, b, c in tris:
            f.write(struct.pack("<12fH", *n, *a, *b, *c, 0))
    return len(tris)


# ------------------------------------------------------------------ conferir

def volume_do_stl(caminho: Path) -> float:
    """Volume pelo teorema da divergência, lendo o arquivo já gravado.

    Confere o que foi escrito no disco, não o que estava na memória: é o que
    pega erro de orientação de face ou de empacotamento binário.
    """
    dados = caminho.read_bytes()
    (n,) = struct.unpack("<I", dados[80:84])
    total = 0.0
    for i in range(n):
        base_i = 84 + i * 50
        vals = struct.unpack("<12f", dados[base_i:base_i + 48])
        a, b, c = vals[3:6], vals[6:9], vals[9:12]
        total += (a[0] * (b[1] * c[2] - b[2] * c[1])
                  - a[1] * (b[0] * c[2] - b[2] * c[0])
                  + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6.0
    return total


def sobrepoem(a: Caixa, b: Caixa) -> bool:
    return all(a[i] < b[i + 3] - 1e-9 and b[i] < a[i + 3] - 1e-9 for i in range(3))


def conferir(nome: str, caminho: Path, caixas: list[Caixa]) -> bool:
    ok = True

    for i in range(len(caixas)):
        for j in range(i + 1, len(caixas)):
            if sobrepoem(caixas[i], caixas[j]):
                print(f"  ERRO: caixas {i} e {j} se sobrepõem")
                ok = False

    esperado = sum((b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]) for b in caixas)
    obtido = volume_do_stl(caminho)
    if abs(esperado - obtido) > 1e-3:
        print(f"  ERRO: volume {obtido:.3f} != esperado {esperado:.3f}")
        ok = False

    minimos = [min(b[i] for b in caixas) for i in range(3)]
    maximos = [max(b[i + 3] for b in caixas) for i in range(3)]
    dims = [maximos[i] - minimos[i] for i in range(3)]

    print(f"  {nome}")
    print(f"    caixas ......... {len(caixas)}")
    print(f"    dimensões ...... {dims[0]:.1f} x {dims[1]:.1f} x {dims[2]:.1f} mm")
    print(f"    volume ......... {obtido / 1000:.1f} cm³"
          f"  (~{obtido / 1000 * 1.24:.0f} g em PLA)")
    print(f"    arquivo ........ {caminho.stat().st_size / 1024:.0f} KB")
    print(f"    conferência .... {'ok' if ok else 'FALHOU'}")
    return ok


def main() -> int:
    print("Caixa do controlador da fita de LED")
    print(f"  externo: {EXTERNO_LARG:.0f} x {EXTERNO_PROF:.0f} x "
          f"{ALTURA_PAREDE + TAMPA_ESP:.1f} mm (fechada)")
    print(f"  interno: {INTERNO_LARG:.0f} x {INTERNO_PROF:.0f} mm, "
          f"{ALTURA_LIVRE:.1f} mm livres acima da placa")
    print()

    tudo_ok = True
    for nome, caixas, arquivo in (
        ("base", base(), "caixa-base.stl"),
        ("tampa", tampa(), "caixa-tampa.stl"),
    ):
        caminho = AQUI / arquivo
        escrever_stl(caminho, caixas, f"AlexaIoT {nome}")
        tudo_ok &= conferir(nome, caminho, caixas)
        print()

    return 0 if tudo_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
