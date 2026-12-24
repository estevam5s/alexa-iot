'use client';

import { CircuitBoard, Cpu, MemoryStick, Radio, Workflow, Code2, Webhook, Wifi } from 'lucide-react';

const integrations = [
  // Dizia "Uno, Mega, Nano, MKR", e nenhuma dessas roda o firmware: as três
  // primeiras não têm rádio. A que roda é a UNO R4 WiFi, que tem.
  { icon: CircuitBoard, name: 'Arduino UNO R4 WiFi', desc: 'Renesas RA4M1 com rádio ESP32-S3' },
  { icon: Cpu, name: 'ESP32', desc: 'ESP32 WROOM, com core preso na 2.0.17' },
  { icon: MemoryStick, name: 'Supabase', desc: 'Postgres 17, RLS e pg_cron' },
  { icon: Radio, name: 'MQTT', desc: 'Broker gerenciado com TLS' },
  { icon: Workflow, name: 'Node-RED', desc: 'Integração visual de fluxos' },
  { icon: Code2, name: 'REST API', desc: 'Acesso programático completo' },
  { icon: Webhook, name: 'Webhooks', desc: 'Entrega de eventos de saída' },
  { icon: Wifi, name: 'WebSockets', desc: 'Bidirecional em tempo real' },
];

export default function Integrations() {
  return (
    <section id="integrations" className="section-padding bg-[#fafbfc] border-y border-[#eff1f5]">
      <div className="container-wide">
        <div className="max-w-2xl" data-anime="reveal">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#00b4a6]">Integrações</span>
          <h2 className="text-display-lg mt-3 text-[#0a0a0f]">Conecta com as ferramentas que você já usa</h2>
          <p className="mt-4 text-[17px] text-[#4a5066] leading-[1.55]">Suporte nativo aos hardwares e protocolos mais populares — além de API REST e WebSocket para todo o resto.</p>
        </div>
        <div className="mt-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {integrations.map((it, i) => (
            <div key={it.name + i} data-anime="reveal" data-anime-delay={(i % 4) * 60} className="group rounded-2xl border border-[#eff1f5] bg-white p-5 card-hover flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#f7f8fa] border border-[#eff1f5] flex items-center justify-center shrink-0 group-hover:border-[#00b4a6]/40 transition-colors">
                <it.icon className="w-5 h-5 text-[#0a0a0f]" strokeWidth={1.8} />
              </div>
              <div><div className="text-[14px] font-medium tracking-tight text-[#0a0a0f]">{it.name}</div><div className="text-[11.5px] text-[#9ca3af]">{it.desc}</div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
