import { NUMEROS } from '@/lib/site';

/**
 * Os números do projeto, contados e não escritos.
 *
 * O modelo trazia "50 mil dispositivos", "2,4 milhões de pontos por dia" e
 * "99,99% de SLA" — para um projeto de bancada com três aparelhos. Estes aqui
 * saem de `lib/site.ts`, que por sua vez conta os módulos gerados: o número de
 * sketches vem da pasta `firmware/`, e não dá para inflá-lo sem escrever
 * firmware.
 *
 * Deixou de ser componente de cliente: sem contador animado não há estado, e
 * animar um número pequeno chamaria atenção para o que ele não é.
 */
export default function Stats() {
  return (
    <section className="section-padding relative overflow-hidden bg-[#0a0a0f] text-white">
      <div className="pointer-events-none absolute left-1/4 top-1/2 h-[300px] w-[400px] rounded-full bg-[#00b4a6]/15 blur-[120px]" />

      <div className="container-wide relative">
        <div className="max-w-2xl" data-anime="reveal">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#00b4a6]">
            Em números
          </span>
          <h2 className="text-display-lg mt-3 text-white">
            O que existe hoje, contado
          </h2>
          <p className="mt-3 text-sm text-white/60">
            Nenhum destes é estimativa. Saem dos mesmos módulos que o painel usa — o de
            sketches é gerado lendo a pasta do firmware.
          </p>
        </div>

        {/* Cinco colunas, não quatro: entrou o número de famílias de placa. Num
            grid de quatro ele cairia sozinho numa segunda linha. */}
        <div className="mt-14 grid grid-cols-2 gap-8 lg:grid-cols-5 lg:gap-6">
          {NUMEROS.map((n, i) => (
            <div key={n.rotulo} data-anime="reveal" data-anime-delay={i * 100}>
              <div className="text-4xl font-medium tracking-tight text-white tabular-nums">
                {n.valor}
              </div>
              <div className="mt-2 text-[13px] font-medium text-white/60">{n.rotulo}</div>
              <div className="mt-0.5 text-[12px] text-white/40">{n.nota}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
