import type { Metadata } from "next";
import {
  Globe,
  Mic,
  Power,
  Radio,
  ScrollText,
  Terminal,
  Workflow,
} from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, Selo, TituloSecao, Vazio } from "@/components/ui";
import type { Comando, Evento, OrigemComando } from "@/lib/tipos";

export const metadata: Metadata = { title: "Histórico" };
export const dynamic = "force-dynamic";

const ORIGENS: Record<OrigemComando, { rotulo: string; icone: typeof Globe }> = {
  web: { rotulo: "painel", icone: Globe },
  alexa: { rotulo: "Alexa", icone: Mic },
  mqtt: { rotulo: "MQTT", icone: Radio },
  api: { rotulo: "API", icone: Terminal },
  automacao: { rotulo: "automação", icone: Workflow },
};

function quando(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default async function PaginaHistorico() {
  const supabase = await criarClienteServidor();

  const [{ data: comandos }, { data: eventos }] = await Promise.all([
    supabase
      .from("commands")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(50)
      .returns<Comando[]>(),
    supabase
      .from("events")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(50)
      .returns<Evento[]>(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Histórico</h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          Tudo que passou pelo dispositivo, com a origem de cada comando.
        </p>
      </div>

      <div className="grid gap-8 2xl:grid-cols-2">
      <section>
        <TituloSecao>Comandos</TituloSecao>
        <Cartao className="p-0">
          {comandos && comandos.length > 0 ? (
            <ul className="divide-y divide-[var(--borda)]">
              {comandos.map((c) => {
                const origem = ORIGENS[c.origem] ?? ORIGENS.api;
                const Icone = origem.icone;
                return (
                  <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                    <Power
                      size={15}
                      className={
                        c.acao === "ligar"
                          ? "shrink-0 text-[var(--aceso)]"
                          : "shrink-0 text-[var(--texto-fraco)]"
                      }
                    />
                    <span className="flex-1 text-sm capitalize">{c.acao}</span>
                    <Selo>
                      <Icone size={11} />
                      {origem.rotulo}
                    </Selo>
                    <time className="shrink-0 text-xs tabular-nums text-[var(--texto-fraco)]">
                      {quando(c.criado_em)}
                    </time>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Vazio
              icone={<Power size={28} strokeWidth={1.5} />}
              titulo="Nenhum comando registrado"
              texto="Ligue ou desligue a fita pelo painel e o registro aparece aqui."
            />
          )}
        </Cartao>
      </section>

      <section>
        <TituloSecao>Eventos do sistema</TituloSecao>
        <Cartao className="p-0">
          {eventos && eventos.length > 0 ? (
            <ul className="divide-y divide-[var(--borda)]">
              {eventos.map((e) => (
                <li key={e.id} className="flex items-start gap-3 px-5 py-3">
                  <Selo cor={e.tipo === "erro" ? "alerta" : "neutro"}>{e.tipo}</Selo>
                  <span className="flex-1 text-sm">{e.mensagem}</span>
                  <time className="shrink-0 text-xs tabular-nums text-[var(--texto-fraco)]">
                    {quando(e.criado_em)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <Vazio
              icone={<ScrollText size={28} strokeWidth={1.5} />}
              titulo="Sem eventos"
              texto="Conexões, quedas e avisos do firmware aparecem nesta lista."
            />
          )}
        </Cartao>
      </section>
      </div>
    </div>
  );
}
