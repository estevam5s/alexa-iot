import { Link, useParams } from "react-router-dom";
import { Package } from "lucide-react";
import { Cartao, Vazio } from "@/components/ui";
import ProdutoCompleto from "@/components/produto-completo";
import { AbasDeProduto } from "@/components/produto";
import { acharProduto } from "@/lib/produtos";

/**
 * Um produto no aplicativo de computador.
 *
 * A tela é só a casca: o conteúdo vem do mesmo `ProdutoCompleto` que o painel
 * usa. O que existe aqui e não lá é o parâmetro da rota — `react-router` em vez
 * do App Router — e as abas, que no painel moram num layout aninhado que o
 * desktop não tem.
 */
export default function Produto() {
  const { produto: slug } = useParams<{ produto: string }>();
  const produto = acharProduto(slug ?? "");

  return (
    <div className="space-y-6">
      <Link
        to="/produtos"
        className="flex items-center gap-2 text-sm text-[var(--texto-fraco)] transition-colors hover:text-[var(--texto)]"
      >
        <Package size={15} />
        Produtos
      </Link>

      <AbasDeProduto />

      {produto ? (
        <ProdutoCompleto produto={produto} />
      ) : (
        <Cartao>
          <Vazio
            icone={<Package size={32} strokeWidth={1.5} />}
            titulo="Produto não encontrado"
            texto="Volte para a lista e escolha um dos três."
          />
        </Cartao>
      )}
    </div>
  );
}
