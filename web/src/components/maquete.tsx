"use client";

/**
 * Carregador da maquete 3D.
 *
 * O Three.js é um pedaço grande de JavaScript e só faz sentido nesta página,
 * então entra por import dinâmico: quem abre o painel ou a agenda não paga por
 * ele. `ssr: false` porque a cena precisa de WebGL, que não existe no servidor.
 */

import dynamic from "next/dynamic";
import { Box } from "lucide-react";
import type { TipoMontagem } from "@/components/cena-3d";

const Cena3D = dynamic(() => import("@/components/cena-3d"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] w-full items-center justify-center rounded-xl border border-[var(--borda)] bg-[var(--superficie-2)] sm:h-[400px] lg:h-[460px]">
      <span className="flex items-center gap-2 text-sm text-[var(--texto-fraco)]">
        <Box size={16} className="animate-pulse" />
        montando a cena...
      </span>
    </div>
  ),
});

export default function Maquete({
  saida,
  carga,
  montagem,
}: {
  saida: "rele" | "ws2812";
  carga: "baixa_tensao" | "rede_eletrica";
  /** Sobrepõe a dedução acima. O ar-condicionado está cadastrado como relé no
   * banco — a saída dele é digital —, mas a montagem que interessa é a de
   * infravermelho, e só a página sabe disso. */
  montagem?: TipoMontagem;
}) {
  const tipo: TipoMontagem =
    montagem ?? (saida === "ws2812" ? "ws2812" : carga === "rede_eletrica" ? "tomada" : "rele");

  return <Cena3D tipo={tipo} />;
}
