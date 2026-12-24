"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, ChevronDown, Copy, Maximize2, X } from "lucide-react";
import { Cartao, cn } from "@/components/ui";

/** Foto do circuito montado, com zoom para ler as etiquetas. */
export function FotoMontagem({
  src,
  alt,
  legenda,
}: {
  src: string;
  alt: string;
  legenda: string;
}) {
  const [aberta, setAberta] = useState(false);

  return (
    <>
      <figure className="m-0">
        <button
          type="button"
          onClick={() => setAberta(true)}
          className="group relative block w-full overflow-hidden rounded-xl border border-[var(--borda)]"
          aria-label="Ampliar a foto da montagem"
        >
          <Image
            src={src}
            alt={alt}
            width={1400}
            height={933}
            className="h-auto w-full"
            sizes="(max-width: 1024px) 100vw, 900px"
            priority
          />
          <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
            <Maximize2 size={13} />
            ampliar
          </span>
        </button>
        <figcaption className="mt-2 text-sm text-[var(--texto-fraco)]">{legenda}</figcaption>
      </figure>

      {aberta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setAberta(false)}
        >
          <button
            type="button"
            onClick={() => setAberta(false)}
            className="absolute right-4 top-4 rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Fechar"
          >
            <X size={20} />
          </button>
          <Image
            src={src}
            alt={alt}
            width={1400}
            height={933}
            className="max-h-full w-auto max-w-full rounded-lg"
          />
        </div>
      )}
    </>
  );
}

/** Passo numerado do guia, com o texto de verificação em destaque. */
export function Passo({
  numero,
  titulo,
  children,
  confere,
}: {
  numero: number;
  titulo: string;
  children: React.ReactNode;
  confere?: string;
}) {
  const [feito, setFeito] = useState(false);

  return (
    <Cartao className={cn("transition-opacity", feito && "opacity-60")}>
      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => setFeito((f) => !f)}
          aria-pressed={feito}
          aria-label={feito ? `Desmarcar passo ${numero}` : `Marcar passo ${numero} como feito`}
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold transition-colors",
            feito
              ? "border-[var(--aceso)] bg-[var(--aceso)] text-white"
              : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--acento)] hover:text-[var(--acento)]",
          )}
        >
          {feito ? <Check size={16} /> : numero}
        </button>

        <div className="min-w-0 flex-1">
          <h3 className={cn("font-medium", feito && "line-through")}>{titulo}</h3>
          <div className="mt-1.5 space-y-2 text-sm text-[var(--texto-fraco)]">{children}</div>

          {confere && (
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-[var(--superficie-2)] px-3 py-2 text-sm">
              <Check size={15} className="mt-0.5 shrink-0 text-[var(--aceso)]" />
              <span>
                <span className="font-medium">Como saber que deu certo: </span>
                {confere}
              </span>
            </p>
          )}
        </div>
      </div>
    </Cartao>
  );
}

/** Bloco de comando copiável. */
export function Comando({ children }: { children: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(children);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // Sem permissão: o usuário seleciona à mão.
    }
  }

  return (
    <div className="group relative">
      <pre className="overflow-x-auto rounded-lg bg-[var(--superficie-2)] px-3 py-2.5 font-mono text-[12.5px] text-[var(--texto)]">
        {children}
      </pre>
      <button
        type="button"
        onClick={copiar}
        title="Copiar"
        className="absolute right-2 top-2 rounded-md p-1.5 text-[var(--texto-fraco)] opacity-0 transition-opacity hover:text-[var(--texto)] focus:opacity-100 group-hover:opacity-100"
      >
        {copiado ? <Check size={14} className="text-[var(--aceso)]" /> : <Copy size={14} />}
      </button>
    </div>
  );
}

/** Sintoma recolhível, para a seção de diagnóstico não virar um paredão. */
export function Sintoma({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(false);

  return (
    <div className="border-b border-[var(--borda)] last:border-0">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        className="flex w-full items-center justify-between gap-3 py-3 text-left"
      >
        <span className="text-sm font-medium">{titulo}</span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-[var(--texto-fraco)] transition-transform",
            aberto && "rotate-180",
          )}
        />
      </button>
      {aberto && (
        <div className="space-y-2 pb-4 text-sm text-[var(--texto-fraco)]">{children}</div>
      )}
    </div>
  );
}
