import { useEffect, useState } from "react";
import { Cpu, GitCommitHorizontal, Layers, Monitor } from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { ATUALIZADO_EM, HISTORICO, PILHA, VERSAO } from "@/lib/projeto";
import { supabase } from "../lib/supabase";
import { naJanela, versaoDoAplicativo } from "../lib/area-de-trabalho";
import { Topo } from "../componentes/base";

/**
 * O que está rodando e o que mudou.
 *
 * Igual à do painel, com uma linha a mais: a versão do executável instalado.
 * Painel e aplicativo saem do mesmo repositório, mas o painel atualiza a cada
 * push e o executável só quando alguém instala — os dois números podem
 * divergir, e esconder isso atrapalharia justamente quem veio conferir.
 */
export default function Versao() {
  const [contagens, setContagens] = useState({ dispositivos: 0, comandos: 0, leituras: 0 });
  const [versaoInstalada, setVersaoInstalada] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;

    Promise.all([
      supabase.from("devices").select("*", { count: "exact", head: true }),
      supabase.from("commands").select("*", { count: "exact", head: true }),
      supabase.from("telemetry").select("*", { count: "exact", head: true }),
    ]).then(([d, c, t]) => {
      if (cancelado) return;
      setContagens({
        dispositivos: d.count ?? 0,
        comandos: c.count ?? 0,
        leituras: t.count ?? 0,
      });
    });

    void versaoDoAplicativo().then((v) => {
      if (!cancelado) setVersaoInstalada(v);
    });

    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <div className="space-y-8">
      <Topo
        titulo="Versão"
        descricao="O que está rodando e o que mudou em cada entrega."
        comSeletor={false}
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { rotulo: "Versão", valor: VERSAO, detalhe: `atualizado em ${ATUALIZADO_EM}` },
          {
            rotulo: "Aparelhos",
            valor: String(contagens.dispositivos),
            detalhe: "cadastrados na sua conta",
          },
          {
            rotulo: "Comandos",
            valor: String(contagens.comandos),
            detalhe: "registrados no histórico",
          },
          {
            rotulo: "Leituras",
            valor: String(contagens.leituras),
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

      {naJanela() && (
        <Cartao className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex items-center gap-2 font-medium">
            <Monitor size={15} className="text-[var(--acento)]" />
            Aplicativo instalado
          </span>
          <Selo cor="alerta">{versaoInstalada ?? "..."}</Selo>
          <span className="text-sm text-[var(--texto-fraco)]">
            {versaoInstalada && versaoInstalada !== VERSAO
              ? "Existe uma versão mais nova do projeto. Baixe o instalador de novo para atualizar."
              : "Está na versão mais recente do projeto."}
          </span>
        </Cartao>
      )}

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
                {i < HISTORICO.length - 1 && <span className="mt-1 w-px flex-1 bg-[var(--borda)]" />}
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
