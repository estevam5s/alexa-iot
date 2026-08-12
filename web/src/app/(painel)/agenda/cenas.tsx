"use client";

import { useState, useTransition } from "react";
import { Check, Plus, Sparkles, Trash2, X } from "lucide-react";
import { apagarCena, criarCena } from "./acoes";
import { Botao, Cartao, Vazio, cn } from "@/components/ui";
import type { Cena, Dispositivo, Efeito } from "@/lib/tipos";

export default function Cenas({
  dispositivo,
  cenas,
  efeitos,
  temCor,
}: {
  dispositivo: Dispositivo;
  cenas: Cena[];
  efeitos: Efeito[];
  temCor: boolean;
}) {
  const [pendente, iniciar] = useTransition();
  const [criando, setCriando] = useState(false);
  const [aplicando, setAplicando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  /** Aplicar uma cena é um ajuste comum: mesma rota, tudo numa mensagem só. */
  async function aplicar(c: Cena) {
    setAplicando(c.id);
    setAviso(null);
    try {
      const r = await fetch("/api/comando", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dispositivo_id: dispositivo.id,
          acao: c.ligado ? "ligar" : "desligar",
          ajuste: {
            ligado: c.ligado,
            ...(temCor ? { cor: c.cor_hex, brilho: c.brilho, efeito: c.efeito } : {}),
          },
          publicar_servidor: true,
        }),
      });
      if (!r.ok) {
        const corpo = await r.json().catch(() => ({}));
        setAviso(corpo.erro ?? "A cena não chegou no dispositivo.");
      }
    } catch {
      setAviso("Sem conexão com o servidor.");
    } finally {
      setTimeout(() => setAplicando(null), 500);
    }
  }

  return (
    <div className="space-y-3">
      {cenas.length === 0 && !criando ? (
        <Cartao>
          <Vazio
            icone={<Sparkles size={28} strokeWidth={1.5} />}
            titulo="Nenhuma cena salva"
            texto="Salve combinações de cor, brilho e efeito para aplicar num toque."
          />
          <div className="flex justify-center">
            <Botao variante="primario" onClick={() => setCriando(true)}>
              <Plus size={16} />
              Criar cena
            </Botao>
          </div>
        </Cartao>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cenas.map((c) => (
            <Cartao key={c.id} className="group relative">
              <button
                type="button"
                onClick={() => aplicar(c)}
                disabled={aplicando !== null}
                className="w-full text-left"
              >
                <span
                  className="mb-3 block h-14 rounded-lg border"
                  style={{
                    background: c.ligado
                      ? `linear-gradient(135deg, ${c.cor_hex}, color-mix(in srgb, ${c.cor_hex} 40%, transparent))`
                      : "var(--superficie-2)",
                    borderColor: c.ligado ? `color-mix(in srgb, ${c.cor_hex} 50%, transparent)` : "var(--borda)",
                    opacity: c.ligado ? Math.max(0.35, c.brilho / 100) : 1,
                  }}
                />
                <span className="block font-medium">{c.nome}</span>
                <span className="block text-xs text-[var(--texto-fraco)]">
                  {c.ligado
                    ? temCor
                      ? `${c.brilho}% · ${efeitos.find((e) => e.slug === c.efeito)?.nome ?? c.efeito}`
                      : "acesa"
                    : "apagada"}
                </span>
                {aplicando === c.id && (
                  <span className="mt-1 flex items-center gap-1 text-xs text-[var(--aceso)]">
                    <Check size={12} /> aplicando
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={pendente}
                onClick={() => iniciar(() => void apagarCena(c.id))}
                title="Apagar cena"
                className="absolute right-2 top-2 rounded-lg p-1.5 text-[var(--texto-fraco)] opacity-0 transition-opacity hover:text-[var(--perigo)] focus:opacity-100 group-hover:opacity-100"
              >
                <Trash2 size={14} />
              </button>
            </Cartao>
          ))}

          {!criando && (
            <button
              type="button"
              onClick={() => setCriando(true)}
              className="flex min-h-[9rem] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--borda)] text-sm text-[var(--texto-fraco)] transition-colors hover:border-[var(--texto-fraco)] hover:text-[var(--texto)]"
            >
              <Plus size={20} />
              Nova cena
            </button>
          )}
        </div>
      )}

      {aviso && <p className="text-sm text-[var(--perigo)]">{aviso}</p>}

      {criando && (
        <Cartao>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-medium">Nova cena</h3>
            <button
              type="button"
              onClick={() => setCriando(false)}
              className="rounded-lg p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
            >
              <X size={16} />
            </button>
          </div>

          <form
            action={async (dados) => {
              await criarCena({}, dados);
              setCriando(false);
            }}
            className="space-y-4"
          >
            <input type="hidden" name="dispositivo_id" value={dispositivo.id} />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Nome</span>
                <input
                  name="nome"
                  required
                  placeholder="Leitura"
                  className="w-full rounded-lg border border-[var(--borda)] bg-[var(--fundo)] px-3 py-2.5 text-[15px]"
                />
              </label>

              <label className="flex items-end gap-2 pb-2.5">
                <input type="checkbox" name="ligado" defaultChecked className="size-4" />
                <span className="text-sm">A fita fica acesa nesta cena</span>
              </label>
            </div>

            {temCor && (
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Cor</span>
                  <input
                    name="cor"
                    type="color"
                    defaultValue="#FFB74D"
                    className="h-11 w-full cursor-pointer rounded-lg border border-[var(--borda)] bg-[var(--fundo)] p-1"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Brilho</span>
                  <input
                    name="brilho"
                    type="number"
                    min={0}
                    max={100}
                    defaultValue={80}
                    className="w-full rounded-lg border border-[var(--borda)] bg-[var(--fundo)] px-3 py-2.5 text-[15px]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Efeito</span>
                  <select
                    name="efeito"
                    defaultValue="solido"
                    className="w-full rounded-lg border border-[var(--borda)] bg-[var(--fundo)] px-3 py-2.5 text-[15px]"
                  >
                    {efeitos.map((e) => (
                      <option key={e.slug} value={e.slug}>
                        {e.nome}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <Botao type="submit" variante="primario">
              <Plus size={16} />
              Salvar cena
            </Botao>
          </form>
        </Cartao>
      )}
    </div>
  );
}
