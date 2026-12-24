"use client";

import { useState } from "react";
import {
  AlertCircle,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Botao, Cartao, Selo, TituloSecao, cn } from "@/components/ui";
import { CONJUNTOS, type Conjunto } from "@/lib/analise";
import { FORMATOS, type Formato } from "@/lib/exportar";

const ICONE: Record<Formato, typeof FileText> = {
  csv: FileText,
  json: FileJson,
  xml: FileText,
  xlsx: FileSpreadsheet,
};

const PERIODOS = [7, 30, 90, 365];

export default function PainelAnalise({
  bigqueryLigado,
  iaLigada,
}: {
  bigqueryLigado: boolean;
  iaLigada: boolean;
}) {
  const [conjunto, setConjunto] = useState<Conjunto>(CONJUNTOS[0]);
  const [dias, setDias] = useState(30);
  const [analisando, setAnalisando] = useState(false);
  const [analise, setAnalise] = useState<string | null>(null);
  const [modelo, setModelo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function baixar(formato: Formato) {
    // Navegação direta em vez de fetch + blob: assim o navegador cuida do
    // download, mostra o progresso e o arquivo nunca passa pela memória da aba.
    const q = new URLSearchParams({ conjunto: conjunto.id, formato, dias: String(dias) });
    window.location.href = `/api/exportar?${q}`;
  }

  async function analisar() {
    setAnalisando(true);
    setErro(null);
    setAnalise(null);

    try {
      const r = await fetch("/api/analise-ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conjunto: conjunto.id, dias }),
      });

      if (!r.ok) {
        const corpo = await r.json().catch(() => ({}));
        setErro([corpo.erro, corpo.detalhe].filter(Boolean).join(" — ") || "falhou");
        return;
      }

      setModelo(r.headers.get("X-Modelo"));

      // O texto chega em fluxo, palavra a palavra. Esperar o fim para mostrar
      // desperdiçaria a única vantagem disso — e era justamente o modelo
      // demorar a terminar que derrubava a requisição inteira.
      const leitor = r.body?.getReader();
      if (!leitor) {
        setErro("resposta sem corpo");
        return;
      }

      const decodificador = new TextDecoder();
      let acumulado = "";
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        acumulado += decodificador.decode(value, { stream: true });
        setAnalise(acumulado);
      }
    } catch {
      setErro("a requisição não completou");
    } finally {
      setAnalisando(false);
    }
  }

  return (
    <div className="space-y-8">
      <section>
        <TituloSecao>O que analisar</TituloSecao>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {CONJUNTOS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setConjunto(c);
                setAnalise(null);
                setErro(null);
              }}
              className={cn(
                "rounded-lg border px-3 py-2.5 text-left transition-colors",
                conjunto.id === c.id
                  ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                  : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
              )}
            >
              <span className="block text-sm font-medium">{c.nome}</span>
              <span className="block text-xs text-[var(--texto-fraco)]">{c.descricao}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <TituloSecao>Período</TituloSecao>
        <div className="flex flex-wrap gap-2">
          {PERIODOS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDias(d)}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm transition-colors",
                dias === d
                  ? "border-[var(--acento)] font-medium"
                  : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--texto-fraco)]",
              )}
            >
              {d === 365 ? "1 ano" : `${d} dias`}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--texto-fraco)]">
          A telemetria crua é podada aos 30 dias pelo cron. Períodos maiores que isso só
          trazem dados no conjunto <b>Resumo diário</b>, que é justamente quem guarda a
          memória longa.
        </p>
      </section>

      <section>
        <TituloSecao>Exportar</TituloSecao>
        <Cartao className="space-y-3">
          <p className="text-sm text-[var(--texto-fraco)]">
            {conjunto.nome}, últimos {dias} dias, até 10 mil linhas. A consulta passa pela
            sua sessão, então você baixa o que os seus aparelhos escreveram — não os de
            outra conta.
          </p>
          <div className="flex flex-wrap gap-2">
            {FORMATOS.map((f) => {
              const Icone = ICONE[f.id];
              return (
                <Botao key={f.id} onClick={() => baixar(f.id)}>
                  <Icone size={16} />
                  {f.nome}
                </Botao>
              );
            })}
          </div>
          <p className="text-xs text-[var(--texto-fraco)]">
            O CSV sai com BOM para o Excel do Windows não trocar os acentos por símbolos, e
            o Excel sai com datas como data — não como texto —, para ordenar por tempo em
            vez de ordenar alfabeticamente.
          </p>
        </Cartao>
      </section>

      <section>
        <TituloSecao>Leitura por IA</TituloSecao>
        <Cartao className="space-y-4">
          <div className="flex items-start gap-3">
            <Sparkles size={18} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <p className="text-sm text-[var(--texto-fraco)]">
              Manda o <b>resumo</b> do conjunto para um modelo da NVIDIA e pede a leitura.
              Vai o resumo e uma amostra de 15 linhas, nunca a base inteira: dez mil linhas
              não caberiam no contexto, e telemetria bruta de dentro de casa não deveria
              sair para um terceiro.
            </p>
          </div>

          {!iaLigada && (
            <div className="space-y-1.5 rounded-lg border border-[var(--perigo)] bg-[color-mix(in_srgb,var(--perigo)_6%,transparent)] p-3 text-sm">
              <p className="font-medium text-[var(--perigo)]">
                A chave da NVIDIA não está neste servidor
              </p>
              <p className="text-[var(--texto-fraco)]">
                Em produção, defina <code className="text-xs">NVIDIA_API_KEY</code> nas
                variáveis de ambiente da Vercel — <b>e faça um deploy novo</b>. Variável de
                ambiente só passa a valer em deploys criados depois dela; adicionar sem
                reimplantar deixa o que está no ar exatamente como estava.
              </p>
              <p className="text-[var(--texto-fraco)]">
                Nunca com o prefixo <code className="text-xs">NEXT_PUBLIC_</code>: ele
                embutiria a chave no bundle do navegador.
              </p>
            </div>
          )}

          <Botao variante="primario" onClick={analisar} disabled={analisando || !iaLigada}>
            {analisando ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {analisando ? "Analisando..." : `Analisar ${conjunto.nome.toLowerCase()}`}
          </Botao>

          {erro && (
            <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              {erro}
            </p>
          )}

          {analise && (
            <div className="space-y-2">
              {modelo && <Selo cor="neutro">{modelo}</Selo>}
              <div className="whitespace-pre-wrap rounded-lg bg-[var(--superficie-2)] p-4 text-sm leading-relaxed">
                {analise}
              </div>
              <p className="text-xs text-[var(--texto-fraco)]">
                Texto gerado por modelo de linguagem a partir do resumo. Ele descreve
                tendência, não mede nada — confira no dado antes de agir sobre uma
                conclusão daqui.
              </p>
            </div>
          )}
        </Cartao>
      </section>

      <section>
        <TituloSecao>BigQuery</TituloSecao>
        <Cartao className="flex items-start gap-3">
          <Database size={18} className="mt-0.5 shrink-0 text-[var(--texto-fraco)]" />
          <div className="space-y-1.5 text-sm">
            <p className="font-medium">
              {bigqueryLigado ? "Configurado neste servidor" : "Não configurado"}
              {!bigqueryLigado && (
                <Selo cor="neutro">
                  <span className="ml-2">desligado</span>
                </Selo>
              )}
            </p>
            <p className="text-[var(--texto-fraco)]">
              O BigQuery é <b>destino</b>, não fonte. Os dados nascem no Postgres, que é onde
              a placa escreve e de onde o painel lê com RLS — e no volume de hoje, dezenas de
              milhares de linhas, ele é mais rápido que o BigQuery. O BigQuery ganha quando o
              histórico crescer a ponto de a poda mensal doer.
            </p>
            {!bigqueryLigado && (
              <p className="text-[var(--texto-fraco)]">
                Para ligar: <code className="text-xs">GCP_PROJETO</code>,{" "}
                <code className="text-xs">GCP_DATASET</code> e{" "}
                <code className="text-xs">GCP_CONTA_SERVICO</code> nas variáveis do servidor,
                com o papel BigQuery Data Editor no dataset.
              </p>
            )}
          </div>
        </Cartao>
      </section>
    </div>
  );
}
