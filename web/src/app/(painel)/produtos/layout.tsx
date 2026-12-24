import Link from "next/link";
import { Package } from "lucide-react";
import { AbasDeProduto } from "@/components/produto";

/**
 * Casca das páginas de produto.
 *
 * As abas ficam aqui, e não em cada página, porque assim elas não recarregam ao
 * trocar de produto — o Next mantém o layout e troca só o miolo. Também garante
 * que os produtos tenham exatamente a mesma navegação, que é o ponto de
 * eles serem subrotas de `/produtos` em vez de três rotas soltas.
 */
export default function LayoutProdutos({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/produtos"
          className="flex items-center gap-2 text-sm text-[var(--texto-fraco)] transition-colors hover:text-[var(--texto)]"
        >
          <Package size={15} />
          Produtos
        </Link>
      </div>

      <AbasDeProduto />

      {children}
    </div>
  );
}
