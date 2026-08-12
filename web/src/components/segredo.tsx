"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";

/** Campo de leitura para valores que não devem ficar expostos na tela à toa. */
export default function Segredo({
  rotulo,
  valor,
  publico = false,
}: {
  rotulo: string;
  valor: string;
  publico?: boolean;
}) {
  const [visivel, setVisivel] = useState(publico);
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // Sem permissão de área de transferência: o usuário seleciona à mão.
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span className="w-40 shrink-0 text-sm text-[var(--texto-fraco)]">{rotulo}</span>
      <code className="flex-1 truncate rounded-md bg-[var(--superficie-2)] px-2.5 py-1.5 font-mono text-[12px]">
        {visivel ? valor : "•".repeat(Math.min(valor.length, 32))}
      </code>
      {!publico && (
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          title={visivel ? "Ocultar" : "Mostrar"}
          className="rounded-md p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]"
        >
          {visivel ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      )}
      <button
        type="button"
        onClick={copiar}
        title="Copiar"
        className="rounded-md p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]"
      >
        {copiado ? <Check size={15} className="text-[var(--aceso)]" /> : <Copy size={15} />}
      </button>
    </div>
  );
}
