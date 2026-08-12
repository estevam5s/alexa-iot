"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Coffee, Lightbulb, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/components/ui";
import type { Dispositivo } from "@/lib/tipos";

/** Ícone por tipo de aparelho, para diferenciar de relance na lista. */
export function iconeDoAparelho(d: Pick<Dispositivo, "slug" | "saida">) {
  if (d.slug.includes("cafeteira") || d.slug.includes("cafe")) return Coffee;
  return Lightbulb;
}

/**
 * Troca entre os dispositivos do usuário.
 *
 * A escolha vive na URL, não em estado local: assim recarregar a página ou
 * compartilhar o link mantém o aparelho selecionado, e o Server Component
 * consegue buscar os dados certos sem precisar de um round-trip a mais.
 */
export default function SeletorDeDispositivo({
  dispositivos,
  atual,
}: {
  dispositivos: Dispositivo[];
  atual: string;
}) {
  const router = useRouter();
  const params = useSearchParams();

  if (dispositivos.length < 2) return null;

  function trocar(id: string) {
    const novos = new URLSearchParams(params.toString());
    novos.set("d", id);
    router.push(`?${novos.toString()}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {dispositivos.map((d) => {
        const Icone = iconeDoAparelho(d);
        const ativo = d.id === atual;
        const online = d.status === "online";
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => trocar(d.id)}
            aria-pressed={ativo}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors",
              ativo
                ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
            )}
          >
            <Icone
              size={17}
              className={ativo ? "text-[var(--acento)]" : "text-[var(--texto-fraco)]"}
            />
            <span>
              <span className="block text-sm font-medium">{d.nome}</span>
              <span className="flex items-center gap-1 text-[11px] text-[var(--texto-fraco)]">
                {online ? <Wifi size={10} /> : <WifiOff size={10} />}
                {online ? "online" : "offline"}
                {d.local ? ` · ${d.local}` : ""}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
