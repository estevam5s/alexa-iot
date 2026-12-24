/**
 * Guia de compra da fita.
 *
 * Fica junto do guia de montagem porque a escolha errada aqui só aparece
 * semanas depois, quando a fita chega e não é a que o firmware controla.
 */

import { Check, CircleAlert, ExternalLink, ShoppingCart, Star } from "lucide-react";
import { Cartao, Selo } from "@/components/ui";
import {
  CONFERIR_ANTES_DE_COMPRAR,
  LOJAS_FITA,
  OPCOES_FITA,
  type OpcaoFita,
} from "@/lib/guia-montagem";

const TIPO_LOJA: Record<string, string> = {
  nacional: "loja nacional",
  marketplace: "marketplace",
  importado: "importado",
};

function CartaoOpcao({ opcao, atual }: { opcao: OpcaoFita; atual: boolean }) {
  return (
    <Cartao
      className={
        opcao.recomendada
          ? "space-y-3 border-[var(--acento)]"
          : "space-y-3"
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{opcao.nome}</h3>
          <p className="mt-0.5 text-sm text-[var(--texto-fraco)]">{opcao.resumo}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {opcao.recomendada && (
            <Selo cor="alerta">
              <Star size={11} />
              para este projeto
            </Selo>
          )}
          {atual && <Selo cor="aceso">a sua</Selo>}
        </div>
      </div>

      <p className="rounded-lg bg-[var(--superficie-2)] px-3 py-2 text-sm">
        <span className="text-[var(--texto-fraco)]">Faixa de preço: </span>
        {opcao.preco}
      </p>

      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--texto-fraco)]">
          Procure por
        </p>
        <div className="flex flex-wrap gap-1.5">
          {opcao.procurePor.map((termo) => (
            <code
              key={termo}
              className="rounded-md bg-[var(--superficie-2)] px-2 py-1 font-mono text-[11.5px]"
            >
              {termo}
            </code>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ul className="space-y-1.5">
          {opcao.vantagens.map((v) => (
            <li key={v} className="flex items-start gap-1.5 text-[13px]">
              <Check size={13} className="mt-0.5 shrink-0 text-[var(--aceso)]" />
              {v}
            </li>
          ))}
        </ul>
        <ul className="space-y-1.5">
          {opcao.limites.map((l) => (
            <li
              key={l}
              className="flex items-start gap-1.5 text-[13px] text-[var(--texto-fraco)]"
            >
              <CircleAlert size={13} className="mt-0.5 shrink-0" />
              {l}
            </li>
          ))}
        </ul>
      </div>
    </Cartao>
  );
}

export default function OndeComprar({ saida }: { saida: "rele" | "ws2812" }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 2xl:grid-cols-2">
        {OPCOES_FITA.map((o) => (
          <CartaoOpcao
            key={o.id}
            opcao={o}
            atual={saida === "ws2812" ? o.id === "ws2812" : o.id === "monocromatica"}
          />
        ))}
      </div>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-sm font-medium">
          <ShoppingCart size={14} className="text-[var(--acento)]" />
          Onde comprar
        </p>
        <div className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
          {LOJAS_FITA.map((loja) => (
            <a
              key={loja.nome}
              href={loja.busca}
              target="_blank"
              rel="noreferrer noopener"
              className="group rounded-xl border border-[var(--borda)] p-3 transition-colors hover:border-[var(--acento)]"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium">{loja.nome}</span>
                <ExternalLink
                  size={13}
                  className="shrink-0 text-[var(--texto-fraco)] group-hover:text-[var(--acento)]"
                />
              </span>
              <span className="mt-0.5 block text-[11px] uppercase tracking-wide text-[var(--texto-fraco)]">
                {TIPO_LOJA[loja.tipo]}
              </span>
              <span className="mt-1.5 block text-[13px] text-[var(--texto-fraco)]">
                {loja.nota}
              </span>
            </a>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--texto-fraco)]">
          Os links abrem a busca da loja, não um anúncio específico: anúncio sai do ar, busca
          não. Os preços são uma faixa de referência e mudam bastante entre lojas.
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Confira no anúncio antes de fechar</p>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {CONFERIR_ANTES_DE_COMPRAR.map((c) => (
            <Cartao key={c.titulo}>
              <p className="text-sm font-medium">{c.titulo}</p>
              <p className="mt-1 text-[13px] text-[var(--texto-fraco)]">{c.texto}</p>
            </Cartao>
          ))}
        </div>
      </div>
    </div>
  );
}
