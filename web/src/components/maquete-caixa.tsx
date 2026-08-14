"use client";

/**
 * Carregador da maquete da caixa.
 *
 * Mesmo motivo da maquete de ligação: o Three.js só faz sentido nesta tela, e
 * entra por import dinâmico para quem abre o painel não pagar por ele. As duas
 * cenas compartilham o mesmo pedaço de biblioteca, então a segunda abre na
 * hora se você já passou pela primeira.
 */

import dynamic from "next/dynamic";
import { Box } from "lucide-react";

const Cena = dynamic(() => import("@/components/cena-caixa"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[340px] w-full items-center justify-center rounded-xl border border-[var(--borda)] bg-[var(--superficie-2)] sm:h-[440px] lg:h-[520px]">
      <span className="flex items-center gap-2 text-sm text-[var(--texto-fraco)]">
        <Box size={16} className="animate-pulse" />
        montando a caixa...
      </span>
    </div>
  ),
});

export default function MaqueteCaixa() {
  return <Cena />;
}
