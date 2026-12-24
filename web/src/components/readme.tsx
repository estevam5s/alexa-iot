"use client";

import { useMemo, useState } from "react";
import { ChevronDown, FileText, Search } from "lucide-react";
import { Cartao, cn } from "@/components/ui";
import { Comando } from "@/components/montagem";
import { README, type Bloco, type Trecho } from "@/lib/readme";

/**
 * O README do repositório, dentro do painel.
 *
 * O conteúdo é gerado de `README.md` por `scripts/gerar-readme.mjs`, e não
 * copiado: duas versões do mesmo texto divergem na primeira correção feita só
 * de um lado. Aqui não existe interpretador de markdown — o script já entrega
 * blocos classificados, e cada um vira o mesmo componente que o resto do painel
 * usa, então a documentação não parece um corpo estranho no meio da interface.
 */

function Linha({ partes }: { partes: Trecho[] }) {
  return (
    <>
      {partes.map((p, i) => {
        if (p.t === "forte")
          return (
            <strong key={i} className="font-semibold text-[var(--texto)]">
              {p.v}
            </strong>
          );
        if (p.t === "codigo")
          return (
            <code
              key={i}
              className="rounded bg-[var(--superficie-2)] px-1 py-0.5 font-mono text-[0.9em]"
            >
              {p.v}
            </code>
          );
        if (p.t === "link") {
          const externo = /^https?:/.test(p.href);
          return (
            <a
              key={i}
              href={p.href}
              target={externo ? "_blank" : undefined}
              rel={externo ? "noreferrer noopener" : undefined}
              className="underline underline-offset-4 hover:text-[var(--texto)]"
            >
              {p.v}
            </a>
          );
        }
        return <span key={i}>{p.v}</span>;
      })}
    </>
  );
}

function Desenhar({ bloco }: { bloco: Bloco }) {
  switch (bloco.tipo) {
    case "subtitulo":
      return (
        <h3 className="mt-2 text-sm font-semibold tracking-tight text-[var(--texto)]">
          {bloco.texto}
        </h3>
      );

    case "paragrafo":
      return (
        <p className="text-sm leading-relaxed text-[var(--texto-fraco)]">
          <Linha partes={bloco.texto} />
        </p>
      );

    case "destaque":
      return (
        <p className="border-l-2 border-[var(--acento)] py-1 pl-3 text-sm leading-relaxed">
          <Linha partes={bloco.texto} />
        </p>
      );

    case "lista":
      return (
        <ul className="space-y-1.5">
          {bloco.itens.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
              <span className="mt-[0.45rem] size-1 shrink-0 rounded-full bg-[var(--acento)]" />
              <span>
                <Linha partes={item} />
              </span>
            </li>
          ))}
        </ul>
      );

    case "numerada":
      return (
        <ol className="space-y-1.5">
          {bloco.itens.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-[var(--texto-fraco)]">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[var(--superficie-2)] text-[11px] font-semibold tabular-nums">
                {i + 1}
              </span>
              <span>
                <Linha partes={item} />
              </span>
            </li>
          ))}
        </ol>
      );

    case "codigo":
      return <Comando>{bloco.texto}</Comando>;

    case "tabela":
      return (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-sm">
            <thead>
              <tr>
                {bloco.cabecalho.map((c, i) => (
                  <th
                    key={i}
                    className="border-b border-[var(--borda)] px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[var(--texto-fraco)]"
                  >
                    <Linha partes={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bloco.linhas.map((l, i) => (
                <tr key={i}>
                  {l.map((c, j) => (
                    <td
                      key={j}
                      className="border-b border-[var(--borda)] px-2 py-2 align-top text-[var(--texto-fraco)]"
                    >
                      <Linha partes={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

function Secao({ secao }: { secao: (typeof README)[number] }) {
  const [aberta, setAberta] = useState(false);

  return (
    <Cartao className="p-0">
      <button
        type="button"
        onClick={() => setAberta((a) => !a)}
        aria-expanded={aberta}
        className="flex w-full items-center gap-3 px-5 py-3.5 text-left"
      >
        <FileText size={15} className="shrink-0 text-[var(--acento)]" />
        <span className="flex-1 text-sm font-medium">{secao.titulo}</span>
        <span className="text-xs text-[var(--texto-fraco)]">{secao.blocos.length}</span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-[var(--texto-fraco)] transition-transform",
            aberta && "rotate-180",
          )}
        />
      </button>

      {aberta && (
        <div className="space-y-3 border-t border-[var(--borda)] px-5 py-4">
          {secao.blocos.map((b, i) => (
            <Desenhar key={i} bloco={b} />
          ))}
        </div>
      )}
    </Cartao>
  );
}

/** Texto puro de uma seção, só para a busca. */
function textoDe(secao: (typeof README)[number]): string {
  const doTrecho = (t: Trecho[]) => t.map((x) => x.v).join(" ");
  return [
    secao.titulo,
    ...secao.blocos.map((b) => {
      switch (b.tipo) {
        case "subtitulo":
          return b.texto;
        case "paragrafo":
        case "destaque":
          return doTrecho(b.texto);
        case "lista":
        case "numerada":
          return b.itens.map(doTrecho).join(" ");
        case "codigo":
          return b.texto;
        case "tabela":
          return [...b.cabecalho, ...b.linhas.flat()].map(doTrecho).join(" ");
      }
    }),
  ]
    .join(" ")
    .toLowerCase();
}

export default function Readme() {
  const [busca, setBusca] = useState("");

  const indice = useMemo(() => README.map((s) => ({ secao: s, texto: textoDe(s) })), []);
  const termo = busca.trim().toLowerCase();
  const visiveis = termo ? indice.filter((x) => x.texto.includes(termo)) : indice;

  return (
    <div className="space-y-3">
      <label className="relative block">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--texto-fraco)]"
        />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar no README: broker, OTA, Sinric, agenda..."
          className="w-full rounded-lg border border-[var(--borda)] bg-[var(--fundo)] py-2.5 pl-9 pr-3 text-sm placeholder:text-[var(--texto-fraco)]"
        />
      </label>

      {termo && (
        <p className="text-xs text-[var(--texto-fraco)]">
          {visiveis.length === 0
            ? "Nenhuma seção com esse termo."
            : `${visiveis.length} de ${README.length} seções`}
        </p>
      )}

      <div className="space-y-2">
        {visiveis.map(({ secao }) => (
          <Secao key={secao.id} secao={secao} />
        ))}
      </div>
    </div>
  );
}
