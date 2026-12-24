'use client';

import { PILHA } from '@/lib/site';

/**
 * A pilha, no lugar da parede de logos.
 *
 * O modelo listava oito empresas — Nexora Labs, Helix Robotics, Verdant Farms —
 * sob a frase "usado por equipes de engenharia em". Nenhuma delas existe, e o
 * projeto não tem um único usuário além de quem o escreveu.
 *
 * O que ele tem é uma pilha, e ela é verificável abrindo o repositório. A
 * marquise continua: o movimento é o que faz a faixa ler como faixa.
 */
export default function LogoWall() {
  return (
    <section className="border-y border-[#eff1f5] bg-[#fafbfc] py-14">
      <div className="container-wide">
        <p className="mb-8 text-center text-[12px] font-medium uppercase tracking-[0.12em] text-[#9ca3af]">
          Construído sobre
        </p>

        <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
          <div
            className="flex animate-marquee gap-12"
            style={{ ['--duration' as string]: '45s', ['--gap' as string]: '48px' }}
          >
            {[...PILHA, ...PILHA].map((t, i) => (
              <div key={i} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
                <div className="flex size-6 items-center justify-center rounded-md bg-[#0a0a0f]/8">
                  <div className="size-2.5 rounded-sm bg-[#0a0a0f]/30" />
                </div>
                <span className="text-[15px] font-medium tracking-tight text-[#6b7280]">
                  {t.nome}
                </span>
                <span className="text-[12.5px] text-[#9ca3af]">{t.detalhe}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
