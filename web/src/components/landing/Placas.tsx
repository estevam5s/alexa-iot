import Link from 'next/link';
import { ArrowRight, Check, Cpu, Minus } from 'lucide-react';
import {
  CAPACIDADES,
  PLATAFORMAS,
  PLATAFORMAS_COMPILADAS,
  ROTULO_SUPORTE,
  type SuporteDePlaca,
} from '@/lib/plataformas';

/**
 * As placas, na capa.
 *
 * Esta seção existe porque a resposta para "qual hardware é suportado?" mudou,
 * e porque a versão anterior dela — herdada do modelo de SaaS — dizia
 * "compatível com Uno, Mega, Nano, ESP32, ESP8266 e ESP32-S3" sem que houvesse
 * binário para metade daquilo. Três dessas placas nem têm rádio.
 *
 * O que está aqui vem de `lib/plataformas`, que é o mesmo módulo que o painel
 * lê. Um "sim" na tabela quer dizer que existe código; o selo de cima é que diz
 * se alguém já ligou. Manter as duas coisas separadas é a razão de a seção
 * caber num site que se recusa a prometer o que o projeto não faz.
 */

const COR: Record<SuporteDePlaca, string> = {
  em_producao: 'bg-[#e3f5ed] text-[#00875a]',
  gravada: 'bg-[#e0f7f5] text-[#00857c]',
  compila: 'bg-[#f0f4f8] text-[#4a5066]',
  prevista: 'bg-[#fff3e0] text-[#b45309]',
  sem_rede: 'bg-[#f3f4f6] text-[#6b7280]',
};

export default function Placas() {
  // Cartões: tudo que tem rede. Tabela: só quem já gerou binário — sete colunas
  // não cabem, e uma coluna de "sim" para placa não compilada prometeria demais.
  const comRede = PLATAFORMAS.filter((p) => p.suporte !== 'sem_rede');
  const naTabela = PLATAFORMAS_COMPILADAS;
  const semRede = PLATAFORMAS.filter((p) => p.suporte === 'sem_rede');

  return (
    <section id="placas" className="section-padding">
      <div className="container-wide">
        <div className="max-w-2xl" data-anime="reveal">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#00b4a6]">
            Placas
          </span>
          <h2 className="text-display-lg mt-3 text-[#0a0a0f]">
            O aparelho não é o chip
          </h2>
          <p className="mt-4 text-[17px] leading-[1.55] text-[#4a5066]">
            Painel, aplicativo, broker e banco nunca souberam qual placa está do outro lado. Quem
            sabia era a biblioteca comum do firmware — e o que dependia da placa cabe hoje num
            arquivo de dez linhas por família. Acrescentar uma é escrever esse bloco.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {comRede.map((p, i) => (
            <div
              key={p.slug}
              data-anime="reveal"
              data-anime-delay={(i % 4) * 80}
              className="card-hover flex flex-col rounded-2xl border border-[#eff1f5] bg-white p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e0f7f5] text-[#00857c]">
                  <Cpu className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${COR[p.suporte]}`}
                >
                  {ROTULO_SUPORTE[p.suporte]}
                </span>
              </div>

              <h3 className="mt-5 text-[17px] font-medium tracking-tight text-[#0a0a0f]">
                {p.nome}
              </h3>
              <p className="mt-1 text-[12.5px] text-[#9ca3af]">{p.mcu}</p>
              <p className="mt-3 flex-1 text-[14px] leading-[1.55] text-[#6b7280]">{p.situacao}</p>

              <code className="mt-4 block overflow-x-auto rounded-lg bg-[#fafbfc] px-3 py-2 font-mono text-[12px] text-[#4a5066]">
                {p.fqbn}
              </code>
            </div>
          ))}
        </div>

        {/* A tabela é a parte que o modelo de SaaS não teria: ela mostra o que
            NÃO funciona, por placa, com o motivo embaixo. */}
        <div
          className="mt-8 overflow-x-auto rounded-2xl border border-[#eff1f5] bg-white"
          data-anime="reveal"
        >
          <table className="w-full min-w-[42rem] border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-[#eff1f5]">
                <th className="p-4 text-left font-medium text-[#0a0a0f]">O que funciona</th>
                {naTabela.map((p) => (
                  <th key={p.slug} className="p-4 text-left font-medium text-[#0a0a0f]">
                    {p.nome.split(' (')[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CAPACIDADES.map((c) => (
                <tr key={c.chave} className="border-b border-[#eff1f5] last:border-0">
                  <td className="p-4 align-top">
                    <p className="font-medium text-[#0a0a0f]">{c.nome}</p>
                    <p className="mt-0.5 max-w-sm text-[12.5px] leading-[1.5] text-[#9ca3af]">
                      {c.explica}
                    </p>
                  </td>
                  {naTabela.map((p) => (
                    <td key={p.slug} className="p-4 align-top">
                      {p[c.chave] ? (
                        <Check className="h-4 w-4 text-[#00875a]" />
                      ) : (
                        <Minus className="h-4 w-4 text-[#d1d5db]" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2" data-anime="reveal">
          {semRede.map((p) => (
            <div key={p.slug} className="rounded-2xl border border-[#eff1f5] bg-[#fafbfc] p-6">
              <p className="text-[15px] font-medium text-[#0a0a0f]">{p.nome}</p>
              <p className="mt-2 text-[14px] leading-[1.55] text-[#6b7280]">{p.situacao}</p>
              {p.limite && <p className="mt-2 text-[13px] text-[#9ca3af]">{p.limite}</p>}
            </div>
          ))}
        </div>

        <div className="mt-8" data-anime="reveal">
          <Link
            href="/recursos/placas"
            className="inline-flex items-center gap-2 text-[14.5px] font-medium text-[#00857c] hover:gap-3 transition-all"
          >
            Como acrescentar uma placa
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
