"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";
import { iconeDoProduto } from "@/lib/icones-produto";
import { PRODUTOS } from "@/lib/produtos";

/** As três subrotas, sempre visíveis, com o ícone do projeto. */
export function AbasDeProduto() {
  const caminho = usePathname();

  return (
    <nav className="flex flex-wrap gap-2">
      {PRODUTOS.map((p) => {
        const href = `/produtos/${p.slug}`;
        const ativo = caminho === href;
        const Icone = iconeDoProduto(p.icone);

        return (
          <Link
            key={p.slug}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={cn(
              "flex min-w-0 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-colors",
              ativo
                ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
            )}
          >
            <Icone
              size={18}
              className={cn(
                "shrink-0",
                ativo ? "text-[var(--acento)]" : "text-[var(--texto-fraco)]",
              )}
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{p.nome}</span>
              <span className="block truncate text-[11px] text-[var(--texto-fraco)]">
                {p.selo}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
