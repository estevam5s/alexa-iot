'use client';

import Link from 'next/link';
import { AirVent, ArrowRight, Check, Coffee, Package, Palette } from 'lucide-react';
import { PRODUTOS_DO_CATALOGO } from '@/lib/catalogo-projetos';
import { ESTADO_HONESTO } from '@/lib/site';

const ICONES: Record<string, typeof Package> = {
  palette: Palette,
  coffee: Coffee,
  'air-vent': AirVent,
};

/**
 * Os três produtos, no lugar da tabela de preços.
 *
 * O modelo trazia Maker / Pro / Enterprise com valores mensais. Este projeto
 * não é vendido, não tem assinatura e não tem plano — inventar preço para algo
 * que ninguém pode comprar é a mesma mentira dos depoimentos, só que com
 * número.
 *
 * O que existe de verdade são três montagens, e o estado de cada uma é dito
 * sem maquiagem: o ar-condicionado está gravado e esperando o LED
 * infravermelho, e a página diz isso.
 */
export default function Pricing() {
  return (
    <section className="section-padding" id="produtos">
      <div className="container-wide">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#e4e7ed] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#4a5066]">
            <Package size={13} className="text-[#00b4a6]" />
            Aberto e gratuito
          </span>
          <h2 className="text-display-lg text-[#0a0a0f]">
            Três montagens, e {ESTADO_HONESTO.comCodigo} esperando placa
          </h2>
          <p className="mt-3 text-sm text-[#4a5066] md:text-base">
            Não há plano nem assinatura: o código é o projeto, e o custo é o das peças. O que
            está montado e o que só compila aparecem separados, aqui e no painel.
          </p>
        </div>

        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 md:grid-cols-3">
          {PRODUTOS_DO_CATALOGO.map((p) => {
            const Icone = ICONES[p.icone] ?? Package;
            const parcial = p.slug === 'ar-condicionado';

            return (
              <article
                key={p.slug}
                className="flex flex-col rounded-2xl border border-[#eff1f5] bg-white p-6"
              >
                <span className="mb-4 grid size-10 place-items-center rounded-xl bg-[#e0f7f5]">
                  <Icone size={19} className="text-[#00875a]" />
                </span>

                <h3 className="text-[15px] font-medium text-[#0a0a0f]">{p.nome}</h3>
                <p className="mt-1.5 flex-1 text-[13.5px] leading-relaxed text-[#4a5066]">
                  {p.resumo}
                </p>

                <span
                  className={
                    parcial
                      ? 'mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#fff3e0] px-2.5 py-1 text-[11.5px] font-medium text-[#a8382e]'
                      : 'mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#e3f5ed] px-2.5 py-1 text-[11.5px] font-medium text-[#00875a]'
                  }
                >
                  {!parcial && <Check size={11} />}
                  {parcial ? 'gravado, esperando o LED infravermelho' : 'montado e funcionando'}
                </span>

                <dl className="mt-4 space-y-1.5 border-t border-[#eff1f5] pt-4 text-[12.5px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#6b7280]">Pino</dt>
                    <dd className="text-[#0a0a0f]">GPIO {p.gpio_saida}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#6b7280]">Na Alexa</dt>
                    <dd className="truncate text-[#0a0a0f]">{p.sinric ?? 'sem voz'}</dd>
                  </div>
                </dl>

                <Link
                  href={`/produtos/${p.slug}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#00875a]"
                >
                  Ver a montagem
                  <ArrowRight size={14} />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
