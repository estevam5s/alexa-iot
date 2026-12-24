import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProdutoCompleto from "@/components/produto-completo";
import { acharProduto, PRODUTOS } from "@/lib/produtos";

/** Uma página por produto, e não uma rota dinâmica que aceita qualquer coisa. */
export function generateStaticParams() {
  return PRODUTOS.map((p) => ({ produto: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ produto: string }>;
}): Promise<Metadata> {
  const { produto } = await params;
  return { title: acharProduto(produto)?.nome ?? "Produto" };
}

export default async function PaginaProduto({
  params,
}: {
  params: Promise<{ produto: string }>;
}) {
  const { produto: slug } = await params;
  const produto = acharProduto(slug);
  if (!produto) notFound();

  return <ProdutoCompleto produto={produto} />;
}
