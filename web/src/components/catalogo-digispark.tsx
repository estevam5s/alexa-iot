"use client";

import { useState, type ReactNode } from "react";
import { Check, ChevronDown, Copy, Download, TriangleAlert } from "lucide-react";
import { Cartao, Selo, TituloSecao, cn } from "@/components/ui";
import {
  ARMADILHAS,
  CATEGORIAS,
  PREPARO,
  SCRIPTS,
  type ScriptDigispark,
} from "@/lib/digispark";

/**
 * Catálogo de scripts do Digispark, igual nas três plataformas.
 *
 * O que muda entre elas é só a detecção da placa, que entra por `detector`:
 * o aplicativo de computador consegue detectar, o painel e o celular não. Em
 * vez de esconder isso, cada plataforma explica o que oferece — um botão de
 * detectar que nunca acha nada seria pior que não ter botão.
 */
export default function CatalogoDigispark({ detector }: { detector?: ReactNode }) {
  const [aberto, setAberto] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      {detector}

      <section>
        <TituloSecao>Antes do primeiro script</TituloSecao>
        <Cartao className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium">Instalar o suporte à placa</p>
            <ol className="space-y-1.5 text-sm text-[var(--texto-fraco)]">
              {PREPARO.passos.map((p, i) => (
                <li key={p} className="flex gap-2">
                  <span className="tabular-nums text-[var(--acento)]">{i + 1}.</span>
                  <span>{p}</span>
                </li>
              ))}
            </ol>
            <p className="mt-2 break-all font-mono text-xs text-[var(--texto-fraco)]">
              {PREPARO.indicePlacas}
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">A ordem da gravação é invertida</p>
            <ol className="space-y-1.5 text-sm text-[var(--texto-fraco)]">
              {PREPARO.gravacao.map((p, i) => (
                <li key={p} className="flex gap-2">
                  <span className="tabular-nums text-[var(--acento)]">{i + 1}.</span>
                  <span>{p}</span>
                </li>
              ))}
            </ol>
          </div>
        </Cartao>
      </section>

      {CATEGORIAS.map((cat) => {
        const desta = SCRIPTS.filter((s) => s.categoria === cat.id);
        if (desta.length === 0) return null;

        return (
          <section key={cat.id}>
            <TituloSecao>{cat.nome}</TituloSecao>
            <p className="mb-3 text-sm text-[var(--texto-fraco)]">{cat.descricao}</p>
            <div className="space-y-3">
              {desta.map((s) => (
                <Script
                  key={s.slug}
                  script={s}
                  aberto={aberto === s.slug}
                  aoAlternar={() => setAberto(aberto === s.slug ? null : s.slug)}
                />
              ))}
            </div>
          </section>
        );
      })}

      <section>
        <TituloSecao>O que morde</TituloSecao>
        <div className="space-y-3">
          {ARMADILHAS.map((a) => (
            <Cartao key={a.titulo}>
              <p className="mb-1 text-sm font-medium">{a.titulo}</p>
              <p className="text-sm text-[var(--texto-fraco)]">{a.texto}</p>
            </Cartao>
          ))}
        </div>
      </section>
    </div>
  );
}

function Script({
  script,
  aberto,
  aoAlternar,
}: {
  script: ScriptDigispark;
  aberto: boolean;
  aoAlternar: () => void;
}) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(script.codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // Sem permissão de área de transferência: a pessoa seleciona à mão.
    }
  }

  function baixar() {
    const blob = new Blob([script.codigo], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    // A IDE do Arduino exige que o arquivo esteja numa pasta de mesmo nome.
    // Baixar já com o nome certo poupa a etapa em que ela reclama e move sozinha.
    a.download = `${script.slug}.ino`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Cartao className="space-y-3">
      <button
        type="button"
        onClick={aoAlternar}
        className="flex w-full items-start gap-3 text-left"
        aria-expanded={aberto}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{script.nome}</span>
            {script.precisa.map((p) => (
              <Selo key={p} cor="neutro">
                {p}
              </Selo>
            ))}
          </div>
          <p className="mt-0.5 text-sm text-[var(--texto-fraco)]">{script.resumo}</p>
        </div>
        <ChevronDown
          size={18}
          className={cn(
            "mt-0.5 shrink-0 text-[var(--texto-fraco)] transition-transform",
            aberto && "rotate-180",
          )}
        />
      </button>

      {aberto && (
        <div className="space-y-3">
          <p className="text-sm text-[var(--texto-fraco)]">{script.comoFunciona}</p>

          {script.cuidado && (
            <p className="flex items-start gap-2 rounded-lg bg-[color-mix(in_srgb,var(--perigo)_8%,transparent)] px-3 py-2.5 text-sm text-[var(--perigo)]">
              <TriangleAlert size={15} className="mt-0.5 shrink-0" />
              {script.cuidado}
            </p>
          )}

          <div className="relative">
            <pre className="max-h-[420px] overflow-auto rounded-lg bg-[var(--superficie-2)] px-3 py-2.5 font-mono text-[12.5px] leading-relaxed">
              {script.codigo}
            </pre>
            <div className="absolute right-2 top-2 flex gap-1">
              <button
                type="button"
                onClick={copiar}
                title="Copiar o código"
                className="rounded-md bg-[var(--superficie)] p-1.5 text-[var(--texto-fraco)] transition-colors hover:text-[var(--texto)]"
              >
                {copiado ? (
                  <Check size={14} className="text-[var(--aceso)]" />
                ) : (
                  <Copy size={14} />
                )}
              </button>
              <button
                type="button"
                onClick={baixar}
                title={`Baixar ${script.slug}.ino`}
                className="rounded-md bg-[var(--superficie)] p-1.5 text-[var(--texto-fraco)] transition-colors hover:text-[var(--texto)]"
              >
                <Download size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </Cartao>
  );
}
