import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { configurado } from "@/lib/bigquery";
import PainelAnalise from "./painel-analise";

export const metadata: Metadata = { title: "Análise" };
export const dynamic = "force-dynamic";

export default function PaginaAnalise() {
  // As checagens rodam no servidor: fazê-las no cliente exigiria expor as
  // variáveis, e a da conta de serviço do BigQuery é a chave privada inteira.
  //
  // A da IA existe para a página dizer que a chave falta ANTES do clique. Antes
  // ela só falhava depois, com um 501, e o erro parecia do provedor — quando o
  // que faltava era uma variável no servidor.
  const bigqueryLigado = configurado();
  const iaLigada = Boolean(process.env.NVIDIA_API_KEY);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <BarChart3 size={22} className="text-[var(--acento)]" />
          Análise e exportação
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--texto-fraco)]">
          Tudo que o sistema registrou — telemetria, comandos, eventos, o resumo diário e o
          que as tarefas automáticas fizeram — em quatro formatos, com uma leitura por IA
          por cima.
        </p>
      </div>

      <PainelAnalise bigqueryLigado={bigqueryLigado} iaLigada={iaLigada} />
    </div>
  );
}
