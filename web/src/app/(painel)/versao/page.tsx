import type { Metadata } from "next";
import { Cpu, GitCommitHorizontal, Info, Layers } from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { ATUALIZADO_EM, HISTORICO, PILHA, VERSAO } from "@/lib/projeto";

export const metadata: Metadata = { title: "Versão" };
export const dynamic = "force-dynamic";

export default async function PaginaVersao() {
  const supabase = await criarClienteServidor();

  // Números reais em vez de texto fixo: a página serve para conferir o estado.
  const [{ count: dispositivos }, { count: comandos }, { count: leituras }] = await Promise.all([
    supabase.from("devices").select("*", { count: "exact", head: true }),
    supabase.from("commands").select("*", { count: "exact", head: true }),
    supabase.from("telemetry").select("*", { count: "exact", head: true }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Info size={22} className="text-[var(--acento)]" />
          Versão
        </h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          O que está rodando e o que mudou em cada entrega.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { rotulo: "Versão", valor: VERSAO, detalhe: `atualizado em ${ATUALIZADO_EM}` },
          {
            rotulo: "Aparelhos",
            valor: String(dispositivos ?? 0),
            detalhe: "cadastrados na sua conta",
          },
          {
            rotulo: "Comandos",
            valor: String(comandos ?? 0),
            detalhe: "registrados no histórico",
          },
          {
            rotulo: "Leituras",
            valor: String(leituras ?? 0),
            detalhe: "de telemetria no banco",
          },
        ].map((m) => (
          <Cartao key={m.rotulo}>
            <p className="text-xs text-[var(--texto-fraco)]">{m.rotulo}</p>
            <p className="text-xl font-semibold tabular-nums">{m.valor}</p>
            <p className="text-xs text-[var(--texto-fraco)]">{m.detalhe}</p>
          </Cartao>
        ))}
      </section>

      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Layers size={13} />O que roda por baixo
          </span>
        </TituloSecao>
        <Cartao className="p-0">
          <ul className="divide-y divide-[var(--borda)]">
            {PILHA.map((c) => (
              <li key={c.nome} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                <span className="flex items-center gap-2 font-medium">
                  <Cpu size={14} className="text-[var(--texto-fraco)]" />
                  {c.nome}
                </span>
                <Selo>{c.versao}</Selo>
                <span className="ml-auto text-sm text-[var(--texto-fraco)]">{c.papel}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      </section>

      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <GitCommitHorizontal size={13} />O que mudou
          </span>
        </TituloSecao>

        <div className="space-y-4">
          {HISTORICO.map((m, i) => (
            <Cartao key={m.versao} className="flex gap-4">
              {/* Linha do tempo: a bolinha cheia marca a versão em uso. */}
              <div className="flex flex-col items-center">
                <span
                  className={
                    i === 0
                      ? "size-3 rounded-full bg-[var(--acento)]"
                      : "size-3 rounded-full border-2 border-[var(--borda)]"
                  }
                />
                {i < HISTORICO.length - 1 && (
                  <span className="mt-1 w-px flex-1 bg-[var(--borda)]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{m.versao}</span>
                  {i === 0 && <Selo cor="aceso">em uso</Selo>}
                  <time className="text-xs text-[var(--texto-fraco)]">
                    {new Date(`${m.data}T12:00:00`).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  </time>
                </div>
                <ul className="space-y-1.5">
                  {m.itens.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm">
                      <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--texto-fraco)]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Cartao>
          ))}
        </div>
      </section>
    </div>
  );
}
