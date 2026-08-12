"use client";

import { useState } from "react";
import { Check, Copy, Quote } from "lucide-react";

/** Frase de comando de voz, com botão de copiar para colar numa rotina. */
export default function Frase({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // Sem permissão de área de transferência: o usuário seleciona à mão.
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      title="Copiar frase"
      className="group flex items-center gap-2.5 rounded-lg border border-[var(--borda)] bg-[var(--superficie)] px-3.5 py-3 text-left transition-colors hover:border-[var(--texto-fraco)]"
    >
      <Quote size={14} className="shrink-0 text-[var(--acento)]" />
      <span className="flex-1 text-sm">{texto}</span>
      {copiado ? (
        <Check size={14} className="shrink-0 text-[var(--aceso)]" />
      ) : (
        <Copy
          size={14}
          className="shrink-0 text-[var(--texto-fraco)] opacity-0 transition-opacity group-hover:opacity-100"
        />
      )}
    </button>
  );
}
