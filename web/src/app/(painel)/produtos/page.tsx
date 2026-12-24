import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Info, Package } from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { iconeDoProduto } from "@/lib/icones-produto";
import { PRODUTOS } from "@/lib/produtos";

export const metadata: Metadata = { title: "Produtos" };

export default function PaginaProdutos() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Package size={22} className="text-[var(--acento)]" />
          Produtos
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--texto-fraco)]">
          Os quatro projetos completos: o que cada um faz, o que precisa comprar, como monta,
          o que a Alexa entende e qual firmware roda.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {PRODUTOS.map((p) => {
          const Icone = iconeDoProduto(p.icone);
          return (
            <Cartao key={p.slug} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-2">
                  <Icone size={20} className="shrink-0 text-[var(--acento)]" />
                  <span className="font-medium">{p.nome}</span>
                </span>
                <Selo cor={p.estado === "funcionando" ? "aceso" : "alerta"}>
                  {p.estado === "funcionando" && <Check size={11} />}
                  {p.selo}
                </Selo>
              </div>

              <p className="text-sm">{p.resumo}</p>
              <p className="text-sm text-[var(--texto-fraco)]">{p.chamada}</p>

              <dl className="space-y-1 border-t border-[var(--borda)] pt-3">
                {p.numeros.slice(0, 2).map((n) => (
                  <div key={n.rotulo} className="flex justify-between gap-3 text-xs">
                    <dt className="shrink-0 text-[var(--texto-fraco)]">{n.rotulo}</dt>
                    <dd className="truncate text-right">{n.valor}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-3 text-xs">
                  <dt className="shrink-0 text-[var(--texto-fraco)]">Na Alexa</dt>
                  <dd className="truncate text-right">{p.sinric}</dd>
                </div>
              </dl>

              <Link
                href={`/produtos/${p.slug}`}
                className="mt-auto flex items-center gap-1.5 text-sm text-[var(--acento)] underline underline-offset-4"
              >
                Abrir o projeto
                <ArrowRight size={14} />
              </Link>
            </Cartao>
          );
        })}
      </div>

      <section>
        <TituloSecao>O que é um produto aqui</TituloSecao>
        <Cartao className="space-y-3">
          <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
            <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              Produto é o projeto completo, e não o aparelho ligado agora. A diferença
              aparece na prática: a placa da cafeteira está gravada com o ar-condicionado
              desde 21/08/2026, e mesmo assim os dois produtos continuam documentados e
              montáveis. Para ver o que está ligado neste instante, o lugar é o{" "}
              <Link href="/painel" className="underline underline-offset-4">
                Painel
              </Link>
              .
            </span>
          </p>
          <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
            <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              Aparelhos com firmware pronto mas nunca montados ficam em{" "}
              <Link href="/integracoes" className="underline underline-offset-4">
                Integrações
              </Link>
              . Eles viram produto quando alguém ligar o primeiro fio — compilar não é
              funcionar, e a distinção existe por isso.
            </span>
          </p>
        </Cartao>
      </section>
    </div>
  );
}
