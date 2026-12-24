import { useEffect, useState } from "react";
import { Globe, Mic, Power, Radio, ScrollText, Terminal, Workflow } from "lucide-react";
import { Cartao, Selo, TituloSecao, Vazio } from "@/components/ui";
import type { Comando, Evento, OrigemComando } from "@/lib/tipos";
import { supabase } from "../lib/supabase";
import { Carregando, Topo } from "../componentes/base";

/**
 * Comandos e eventos, chegando ao vivo.
 *
 * No painel a página é um retrato do momento em que você abriu. Aqui a janela
 * fica aberta, então a lista cresce sozinha: um comando dado pela voz aparece
 * na tela no instante em que a Alexa o executa, o que é a melhor forma de ver
 * que o caminho inteiro funcionou.
 */

const ORIGENS: Record<OrigemComando, { rotulo: string; icone: typeof Globe }> = {
  web: { rotulo: "painel", icone: Globe },
  alexa: { rotulo: "Alexa", icone: Mic },
  mqtt: { rotulo: "MQTT", icone: Radio },
  api: { rotulo: "API", icone: Terminal },
  automacao: { rotulo: "automação", icone: Workflow },
};

const LIMITE = 50;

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

export default function Historico() {
  const [comandos, setComandos] = useState<Comando[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [recemChegado, setRecemChegado] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;

    Promise.all([
      supabase.from("commands").select("*").order("criado_em", { ascending: false }).limit(LIMITE),
      supabase.from("events").select("*").order("criado_em", { ascending: false }).limit(LIMITE),
    ]).then(([c, e]) => {
      if (cancelado) return;
      setComandos((c.data as Comando[]) ?? []);
      setEventos((e.data as Evento[]) ?? []);
      setCarregando(false);
    });

    // Canal próprio desta tela, com nome próprio: o do provedor cuida de
    // aparelhos e telemetria, e misturar os dois traria de volta o erro de
    // registrar callbacks depois do subscribe.
    const canal = supabase
      .channel("desktop:historico")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "commands" }, ({ new: l }) => {
        const novo = l as Comando;
        setComandos((atual) => [novo, ...atual].slice(0, LIMITE));
        // Destaque curto: sem ele, uma linha nova no topo passa despercebida.
        setRecemChegado(novo.id);
        setTimeout(() => setRecemChegado((id) => (id === novo.id ? null : id)), 2200);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "events" }, ({ new: l }) => {
        setEventos((atual) => [l as Evento, ...atual].slice(0, LIMITE));
      })
      .subscribe();

    return () => {
      cancelado = true;
      supabase.removeChannel(canal);
    };
  }, []);

  if (carregando) return <Carregando />;

  return (
    <div className="space-y-8">
      <Topo
        titulo="Histórico"
        descricao="Tudo que passou pelos dispositivos, com a origem de cada comando."
        comSeletor={false}
      />

      <div className="grid gap-8 2xl:grid-cols-2">
        <section>
          <TituloSecao
            acao={
              <span className="flex items-center gap-1.5 text-xs text-[var(--texto-fraco)]">
                <span className="size-1.5 rounded-full bg-[var(--aceso)] pulsando" />
                ao vivo
              </span>
            }
          >
            Comandos
          </TituloSecao>
          <Cartao className="p-0">
            {comandos.length > 0 ? (
              <ul className="divide-y divide-[var(--borda)]">
                {comandos.map((c) => {
                  const origem = ORIGENS[c.origem] ?? ORIGENS.api;
                  const Icone = origem.icone;
                  return (
                    <li
                      key={c.id}
                      className={
                        c.id === recemChegado
                          ? "flex items-center gap-3 bg-[color-mix(in_srgb,var(--acento)_10%,transparent)] px-5 py-3 transition-colors"
                          : "flex items-center gap-3 px-5 py-3 transition-colors"
                      }
                    >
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
                texto="Ligue ou desligue pelo painel e o registro aparece aqui."
              />
            )}
          </Cartao>
        </section>

        <section>
          <TituloSecao>Eventos do sistema</TituloSecao>
          <Cartao className="p-0">
            {eventos.length > 0 ? (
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
