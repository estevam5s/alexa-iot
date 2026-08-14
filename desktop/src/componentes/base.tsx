import type { ReactNode } from "react";
import { Loader2, Lightbulb, TriangleAlert, Zap } from "lucide-react";
import { Cartao, Selo, cn } from "@/components/ui";
import { useDados } from "../lib/dados";

/** Cabeçalho de tela: título, explicação e o seletor de aparelho. */
export function Topo({
  titulo,
  descricao,
  acao,
  comSeletor = true,
}: {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  comSeletor?: boolean;
}) {
  return (
    <div className="space-y-4">
      {/* Toda a faixa do título arrasta a janela, e não só uma barra fina no
          topo: é o gesto que as pessoas já usam em aplicativos nativos. */}
      <div data-tauri-drag-region className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{titulo}</h1>
          {descricao && (
            <p className="mt-0.5 text-sm text-[var(--texto-fraco)]">{descricao}</p>
          )}
        </div>
        {acao}
      </div>
      {comSeletor && <SeletorDeAparelho />}
    </div>
  );
}

/** Alterna o aparelho em foco. Some quando só existe um cadastrado. */
export function SeletorDeAparelho() {
  const { dispositivos, dispositivo, selecionar } = useDados();
  if (dispositivos.length < 2) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {dispositivos.map((d) => {
        const ativo = d.id === dispositivo?.id;
        const Icone = d.saida === "ws2812" ? Lightbulb : Zap;
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => selecionar(d.id)}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors",
              ativo
                ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)] font-medium"
                : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--texto-fraco)]",
            )}
          >
            <Icone size={14} className={ativo ? "text-[var(--acento)]" : undefined} />
            {d.nome}
            <span
              className={cn(
                "size-1.5 rounded-full",
                d.status === "online" ? "bg-[var(--aceso)]" : "bg-[var(--apagado)]",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

export function Carregando({ texto = "carregando" }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-20 text-sm text-[var(--texto-fraco)]">
      <Loader2 size={16} className="animate-spin" />
      {texto}
    </div>
  );
}

export function Falha({ mensagem, aoTentar }: { mensagem: string; aoTentar?: () => void }) {
  return (
    <Cartao className="flex flex-col items-center gap-3 py-12 text-center">
      <TriangleAlert size={26} className="text-[var(--perigo)]" strokeWidth={1.5} />
      <p className="font-medium">Não deu para carregar</p>
      <p className="max-w-md text-sm text-[var(--texto-fraco)]">{mensagem}</p>
      {aoTentar && (
        <button
          type="button"
          onClick={aoTentar}
          className="rounded-lg border border-[var(--borda)] px-3 py-1.5 text-sm hover:border-[var(--texto)]"
        >
          Tentar de novo
        </button>
      )}
    </Cartao>
  );
}

export function SeloStatus({ online }: { online: boolean }) {
  return online ? <Selo cor="aceso">online</Selo> : <Selo>offline</Selo>;
}

/** Data e hora no formato curto que todas as telas usam. */
export function quando(iso: string | null | undefined) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
