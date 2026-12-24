"use client";

import { useState, useTransition } from "react";
import { Check, Cpu, Lightbulb, Zap } from "lucide-react";
import { trocarSaida } from "./acoes";
import { cn } from "@/components/ui";
import { opcoesDeSaida } from "@/lib/catalogo-projetos";

const ICONES = { rele: Zap, ws2812: Lightbulb } as const;

export default function SeletorDeSaida({
  dispositivoId,
  atual,
  slug,
  nome,
}: {
  dispositivoId: string;
  atual: "rele" | "ws2812";
  /** Para descrever as opções na linguagem deste aparelho, e não da fita. */
  slug: string;
  nome: string;
}) {
  const OPCOES = opcoesDeSaida(slug, nome);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function trocar(valor: "rele" | "ws2812") {
    if (valor === atual) return;
    setErro(null);
    iniciar(async () => {
      const r = await trocarSaida(dispositivoId, valor);
      if (r?.erro) setErro(r.erro);
    });
  }

  return (
    <div>
      <h4 className="mb-1 flex items-center gap-2 text-sm font-medium">
        <Cpu size={14} className="text-[var(--acento)]" />
        Tipo de saída
      </h4>
      <p className="mb-3 text-xs text-[var(--texto-fraco)]">
        Troque depois de gravar o firmware correspondente. É isto que decide se o painel
        mostra os controles de cor.
      </p>

      <div className="grid gap-2 sm:grid-cols-2">
        {OPCOES.map((o) => {
          const Icone = ICONES[o.valor];
          const ativo = atual === o.valor;
          return (
            <button
              key={o.valor}
              type="button"
              disabled={pendente}
              onClick={() => trocar(o.valor)}
              className={cn(
                "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors",
                "disabled:opacity-60",
                ativo
                  ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                  : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
                // Continua clicável: o painel não sabe o que está gravado na
                // placa, e travar a troca impediria consertar um cadastro errado.
                !ativo && !o.aplicavel && "opacity-55",
              )}
            >
              <Icone size={16} className="mt-0.5 shrink-0 text-[var(--texto-fraco)]" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  {o.nome}
                  {ativo && <Check size={13} className="text-[var(--aceso)]" />}
                </span>
                <span className="block text-xs text-[var(--texto-fraco)]">{o.descricao}</span>
              </span>
            </button>
          );
        })}
      </div>

      {erro && <p className="mt-2 text-xs text-[var(--perigo)]">{erro}</p>}
    </div>
  );
}
