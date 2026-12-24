'use client';

import { Blinds, Coffee, DoorOpen, Gauge, Lightbulb, Wind } from 'lucide-react';

// Vinham oito setores — agricultura, indústria com "OEE e manutenção
// preditiva", robótica em frota. Nada disso foi feito aqui, e listar setor onde
// o projeto nunca entrou é a mesma promessa vazia dos depoimentos, só que sem
// nome próprio para denunciá-la.
//
// O que ele cobre de verdade são estes quatro grupos, e cada um tem firmware
// no repositório. O texto diz o que o código faz, não o que o mercado faria.
const cases = [
  { icon: Lightbulb, title: 'Luz', desc: 'Fita endereçável com cor, brilho e seis efeitos; relé para a fita comum.', color: '#00875a', bg: '#e3f5ed' },
  { icon: Coffee, title: 'Eletrodoméstico', desc: 'Relé no cabo de força, com o neutro passando direto e o contato NO.', color: '#a8382e', bg: '#ffe9e6' },
  { icon: Wind, title: 'Climatização', desc: 'Infravermelho imitando o controle: temperatura, modo e ventilador.', color: '#0066cc', bg: '#e0efff' },
  { icon: Gauge, title: 'Medição', desc: 'Consumo por aparelho e da casa inteira, sem cortar fio nenhum.', color: '#e6b800', bg: '#fff9e6' },
  { icon: DoorOpen, title: 'Sensores', desc: 'Porta, presença, temperatura e vazamento, com alerta no painel.', color: '#0066cc', bg: '#e0efff' },
  { icon: Blinds, title: 'Motorizado', desc: 'Cortina com posição por tempo, e fim de curso opcional.', color: '#00875a', bg: '#e3f5ed' },
];

export default function UseCases() {
  return (
    <section id="use-cases" className="section-padding">
      <div className="container-wide">
        <div className="max-w-2xl" data-anime="reveal">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#00b4a6]">Casos de uso</span>
          <h2 className="text-display-lg mt-3 text-[#0a0a0f]">O que já foi ligado no fio</h2>
          <p className="mt-4 text-[17px] text-[#4a5066] leading-[1.55]">Engenheiros de todas as indústrias usam a plataforma para entregar produtos conectados e confiáveis.</p>
        </div>
        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {cases.map((c, i) => (
            <div key={c.title} data-anime="reveal" data-anime-delay={(i % 4) * 70} className="group rounded-2xl border border-[#eff1f5] bg-white p-6 card-hover">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 group-hover:-rotate-3" style={{ background: c.bg, color: c.color }}>
                <c.icon className="w-5.5 h-5.5" strokeWidth={1.9} />
              </div>
              <h3 className="mt-5 text-[16px] font-medium tracking-tight text-[#0a0a0f]">{c.title}</h3>
              <p className="mt-2 text-[13.5px] leading-[1.55] text-[#6b7280]">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
