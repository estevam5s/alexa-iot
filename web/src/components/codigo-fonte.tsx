"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy, Download, FileCode2, TriangleAlert } from "lucide-react";
import { Cartao, cn } from "@/components/ui";

/**
 * Mostra um arquivo do repositório, recolhido por padrão.
 *
 * O código chega do módulo que `scripts/gerar-codigos.mjs` monta no build,
 * copiando os sketches do repositório. Copiar na hora do build em vez de colar
 * à mão é a diferença entre documentação que envelhece e documentação que não
 * consegue mentir: se o sketch mudar, esta página muda junto.
 *
 * Recolhido por padrão porque um sketch de 250 linhas aberto empurra todo o
 * resto da página para fora da tela — e quem chega quer o passo a passo antes
 * do código.
 */
export default function CodigoFonte({
  titulo,
  caminho,
  codigo,
  linhas: contagem,
  redigido = false,
  aberto: inicial = false,
}: {
  titulo: string;
  caminho: string;
  codigo: string | null;
  linhas?: number;
  /** Alguma senha foi apagada antes de empacotar; a tela precisa dizer isso. */
  redigido?: boolean;
  aberto?: boolean;
}) {
  const [aberto, setAberto] = useState(inicial);
  const [copiado, setCopiado] = useState(false);

  if (codigo == null) {
    return (
      <Cartao className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
        <TriangleAlert size={15} className="mt-0.5 shrink-0 text-[var(--perigo)]" />
        <span>
          Não achei <code className="text-xs">{caminho}</code> no pacote de códigos. Rode{" "}
          <code className="text-xs">npm run codigos</code> dentro de <code>web/</code> para
          regerar a partir do repositório.
        </span>
      </Cartao>
    );
  }

  const linhas = contagem ?? codigo.split("\n").length;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo!);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // sem permissão: a pessoa seleciona à mão
    }
  }

  function baixar() {
    const blob = new Blob([codigo!], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = titulo;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Cartao className="space-y-3">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex w-full items-center gap-3 text-left"
        aria-expanded={aberto}
      >
        <FileCode2 size={16} className="shrink-0 text-[var(--acento)]" />
        <div className="min-w-0 flex-1">
          <span className="block font-mono text-sm">{titulo}</span>
          <span className="block truncate text-xs text-[var(--texto-fraco)]">
            {caminho} · {linhas} linhas
            {redigido && " · senhas removidas"}
          </span>
        </div>
        <ChevronDown
          size={17}
          className={cn(
            "shrink-0 text-[var(--texto-fraco)] transition-transform",
            aberto && "rotate-180",
          )}
        />
      </button>

      {aberto && (
        <div className="relative">
          <pre className="max-h-[520px] overflow-auto rounded-lg bg-[var(--superficie-2)] px-3 py-2.5 font-mono text-[12.5px] leading-relaxed">
            {codigo}
          </pre>
          <div className="absolute right-2 top-2 flex gap-1">
            <button
              type="button"
              onClick={copiar}
              title="Copiar"
              className="rounded-md bg-[var(--superficie)] p-1.5 text-[var(--texto-fraco)] transition-colors hover:text-[var(--texto)]"
            >
              {copiado ? <Check size={14} className="text-[var(--aceso)]" /> : <Copy size={14} />}
            </button>
            <button
              type="button"
              onClick={baixar}
              title={`Baixar ${titulo}`}
              className="rounded-md bg-[var(--superficie)] p-1.5 text-[var(--texto-fraco)] transition-colors hover:text-[var(--texto)]"
            >
              <Download size={14} />
            </button>
          </div>
        </div>
      )}
    </Cartao>
  );
}
