"""Formata o que o estado.sh lê do banco.

Fica em arquivo, e não embutido no shell, porque f-string com aspas escapadas
dentro de heredoc quebra de um jeito que só aparece ao rodar — foi o que
aconteceu na primeira versão.
"""
import json
import sys
from datetime import datetime, timezone


def quando(iso: str | None) -> str:
    if not iso:
        return "nunca"
    t = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    minutos = (datetime.now(timezone.utc) - t).total_seconds() / 60
    if minutos < 90:
        return f"{minutos:.0f} min atrás"
    if minutos < 60 * 48:
        return f"{minutos / 60:.0f} h atrás"
    return f"{minutos / 1440:.0f} dias atrás"


def aparelhos(linhas):
    if not linhas:
        print("  nenhum")
        return
    for d in linhas:
        estado = "ligado" if d.get("ligado") else "desligado"
        print(
            f"  {d['nome']:<18} {d['status']:<8} {estado:<10} "
            f"{d.get('wifi_ssid') or '—':<20} {d.get('ip_local') or '—':<15} "
            f"{quando(d.get('ultimo_contato'))}"
        )


def contas(linhas):
    if not linhas:
        print("  nenhuma")
        return
    for p in linhas:
        print(f"  {p['email']:<34} {'admin' if p.get('admin') else ''}")


if __name__ == "__main__":
    try:
        dados = json.load(sys.stdin)
    except Exception:
        print("  não consegui ler o banco")
        raise SystemExit(0)
    if isinstance(dados, dict) and "message" in dados:
        print(f"  {dados['message']}")
        raise SystemExit(0)
    {"aparelhos": aparelhos, "contas": contas}[sys.argv[1]](dados)
