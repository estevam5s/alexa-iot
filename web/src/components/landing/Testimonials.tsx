'use client';

import { Lightbulb, Quote } from 'lucide-react';
import { APRENDIZADOS } from '@/lib/site';

/**
 * O que custou caro, no lugar dos depoimentos.
 *
 * O modelo trazia cinco clientes inventados — nomes, cargos, empresas e fotos
 * de gente real tiradas de banco de imagem. Publicar isso seria afirmação
 * falsa, e num projeto que separa "compila" de "funciona" em selo visual seria
 * também a contradição mais cara possível.
 *
 * O que entrou no lugar é melhor de qualquer forma: um projeto de engenharia
 * não tem clientes para citar, tem cicatrizes. Cada uma destas está registrada
 * no AGENTS.md com o comando que a comprova.
 */
export default function Testimonials() {
  return (
    <section className="section-padding" id="aprendizados">
      <div className="container-wide">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#e4e7ed] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#4a5066]">
            <Lightbulb size={13} className="text-[#00b4a6]" />
            O que deu errado primeiro
          </span>
          <h2 className="text-display-lg text-[#0a0a0f]">
            Quatro armadilhas que custaram horas
          </h2>
          <p className="mt-3 text-sm text-[#4a5066] md:text-base">
            Este projeto tem placa de verdade, então dá para provar o que se afirma. Estas são
            as vezes em que o óbvio estava errado — e o que ficou escrito para não acontecer de
            novo.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {APRENDIZADOS.map((a) => (
            <article
              key={a.titulo}
              className="flex flex-col rounded-2xl border border-[#eff1f5] bg-white p-6"
            >
              <Quote size={18} className="mb-3 shrink-0 text-[#c8cdd8]" />

              <h3 className="mb-2 text-[15px] font-medium text-[#0a0a0f]">{a.titulo}</h3>
              <p className="flex-1 text-[13.5px] leading-relaxed text-[#4a5066]">{a.texto}</p>

              <p className="mt-4 border-t border-[#eff1f5] pt-4 text-[13px] font-medium text-[#0a0a0f]">
                {a.licao}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
