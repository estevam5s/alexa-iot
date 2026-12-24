import Link from 'next/link';
import { ArrowRight, Cpu, Wrench } from 'lucide-react';
import { criarClienteServidor } from '@/lib/supabase/server';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import Produtos from '@/components/landing/Pricing';
import { CATALOGO } from '@/lib/catalogo-projetos';

export const metadata = { title: 'Quanto custa' };

/**
 * O que custa, no lugar da tabela de planos.
 *
 * A página que veio do modelo tinha Maker / Pro / Enterprise, uma tabela de
 * doze linhas comparando "SSO", "logs de auditoria" e "RBAC avançado", e
 * limites de dispositivos por plano. Nada disso existe: o projeto não é
 * vendido, não tem conta paga e não tem os recursos listados.
 *
 * O que custa de verdade são as peças, e esse número é útil — é o que alguém
 * precisa saber para decidir se monta.
 */

/** As peças de cada montagem, com faixa de preço no Brasil em 2026. */
const PECAS = [
  { item: 'ESP32 Freenove WROOM', faixa: 'R$ 40 a 70', nota: 'a placa, uma por aparelho' },
  { item: 'Fita WS2811 de 12 V, 5 m', faixa: 'R$ 60 a 120', nota: 'endereçável, 60 LEDs/m' },
  { item: 'Fonte 12 V 5 A', faixa: 'R$ 50 a 90', nota: 'dimensionada com folga' },
  { item: 'Módulo relé com optoacoplador', faixa: 'R$ 10 a 25', nota: 'um ou quatro canais' },
  { item: 'LED infravermelho e transistor', faixa: 'R$ 5 a 15', nota: 'para o ar-condicionado' },
  { item: 'Jumpers, protoboard e resistores', faixa: 'R$ 20 a 40', nota: 'o básico da bancada' },
];

export default async function Page() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <Navbar logado={Boolean(user)} />

      <main className="pt-24">
        <section className="mx-auto max-w-3xl px-4 py-16 text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#e4e7ed] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#4a5066]">
            <Wrench size={13} className="text-[#00b4a6]" />
            Projeto de estágio, código aberto
          </span>
          <h1 className="text-3xl font-medium tracking-tight text-[#0a0a0f] md:text-4xl">
            Não há plano, nem assinatura
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[#4a5066]">
            O software é o projeto: o painel, os aplicativos e os {CATALOGO.length} firmwares
            estão no repositório. O que custa são as peças, e é isso que a lista abaixo mostra.
            Nada aqui é cobrado, e não existe versão paga escondida.
          </p>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-16">
          <div className="overflow-hidden rounded-2xl border border-[#eff1f5] bg-white">
            {PECAS.map((p, i) => (
              <div
                key={p.item}
                className={
                  i > 0
                    ? 'flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-[#eff1f5] px-5 py-4'
                    : 'flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 py-4'
                }
              >
                <span className="flex-1 text-[14px] font-medium text-[#0a0a0f]">{p.item}</span>
                <span className="text-[14px] tabular-nums text-[#0a0a0f]">{p.faixa}</span>
                <span className="w-full text-[12.5px] text-[#6b7280]">{p.nota}</span>
              </div>
            ))}
          </div>

          <p className="mt-4 flex items-start gap-2 text-[13px] text-[#6b7280]">
            <Cpu size={14} className="mt-0.5 shrink-0" />
            Faixas de mercado no Brasil, para dar ordem de grandeza — não são cotações. Uma
            montagem completa da fita fica perto de R$ 200; o relé da cafeteira, perto de R$ 80.
          </p>
        </section>

        <Produtos />

        <section className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h2 className="text-xl font-medium tracking-tight text-[#0a0a0f] md:text-2xl">
            O que a conta gratuita do Sinric Pro limita
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-[#4a5066]">
            Três aparelhos por conta — a fita e a cafeteira já ocupam dois. Acima disso é
            assinar o plano deles, ou deixar o device id em branco: os firmwares funcionam sem
            ele, só sem voz. É a única limitação de terceiro no caminho.
          </p>
          <Link
            href="/entrar"
            className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-[#0a0a0f] px-5 py-2.5 text-[14px] font-medium text-white"
          >
            Entrar no painel
            <ArrowRight size={15} />
          </Link>
        </section>
      </main>

      <Footer />
    </>
  );
}
