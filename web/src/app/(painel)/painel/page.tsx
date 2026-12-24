import Link from "next/link";
import type { Metadata } from "next";
import {
  Activity,
  CircuitBoard,
  Clock,
  Plus,
  Power,
  ScrollText,
  Signal,
  Zap,
} from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import Controle from "@/components/controle";
import {
  GraficoDistribuicaoSinal,
  GraficoIntervalos,
  GraficoMemoria,
  GraficoOrigens,
  GraficoSinal,
  GraficoUsoPorHora,
  MapaDeUso,
  Metrica,
} from "@/components/graficos";
import { Botao, Cartao, TituloSecao, Vazio } from "@/components/ui";
import SeletorDeDispositivo from "@/components/seletor-dispositivo";
import HomeAssistant from "@/components/home-assistant";
import type { Comando, Dispositivo, Efeito, Evento, Telemetria } from "@/lib/tipos";

export const metadata: Metadata = { title: "Painel" };
export const dynamic = "force-dynamic";

function duracao(ms: number | null | undefined) {
  if (ms == null) return "-";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}min`;
  return `${m}min`;
}

export default async function PaginaPainel({
  searchParams,
}: {
  searchParams: Promise<{ d?: string }>;
}) {
  const { d: escolhido } = await searchParams;
  const supabase = await criarClienteServidor();

  // Quem não dá sinal há alguns minutos passa a constar como offline.
  await supabase.rpc("marcar_offline", { p_minutos: 3 });

  const { data: dispositivos } = await supabase
    .from("devices")
    .select("*")
    .order("criado_em", { ascending: true })
    .returns<Dispositivo[]>();

  const lista = dispositivos ?? [];
  // O aparelho escolhido vem da URL; sem ele, o primeiro cadastrado.
  const principal = lista.find((x) => x.id === escolhido) ?? lista[0];

  if (!principal) {
    return (
      <Cartao>
        <Vazio
          icone={<CircuitBoard size={32} strokeWidth={1.5} />}
          titulo="Nenhum dispositivo ainda"
          texto="Cadastre um ESP32 para começar a controlar seus aparelhos por aqui."
        />
        <div className="flex justify-center">
          <Link href="/dispositivos">
            <Botao variante="primario">
              <Plus size={16} />
              Cadastrar dispositivo
            </Botao>
          </Link>
        </div>
      </Cartao>
    );
  }

  const [{ data: leituras }, { data: eventos }, { data: efeitos }, { data: comandos }] =
    await Promise.all([
      supabase
        .from("telemetry")
        .select("*")
        .eq("device_id", principal.id)
        .order("criado_em", { ascending: false })
        .limit(120)
        .returns<Telemetria[]>(),
      supabase
        .from("events")
        .select("*")
        .eq("device_id", principal.id)
        .order("criado_em", { ascending: false })
        .limit(8)
        .returns<Evento[]>(),
      supabase.from("effects").select("*").order("ordem").returns<Efeito[]>(),
      supabase
        .from("commands")
        .select("*")
        .eq("device_id", principal.id)
        .order("criado_em", { ascending: false })
        .limit(500)
        .returns<Comando[]>(),
    ]);

  const serie = (leituras ?? []).slice().reverse();
  const ultima = leituras?.[0];
  const listaComandos = comandos ?? [];

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const comandosHoje = listaComandos.filter(
    (c) => new Date(c.criado_em) >= hoje,
  ).length;

  const sinalMedio =
    serie.length > 0
      ? Math.round(
          serie.reduce((s, l) => s + (l.rssi ?? 0), 0) / serie.filter((l) => l.rssi != null).length,
        )
      : null;

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Painel</h1>
          <p className="mt-1 text-sm text-[var(--texto-fraco)]">
            Controle ao vivo, telemetria e uso do dispositivo.
          </p>
        </div>
        <SeletorDeDispositivo dispositivos={lista} atual={principal.id} />
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metrica
          rotulo="Estado agora"
          valor={principal.ligado ? "Ligado" : "Desligado"}
          detalhe={principal.status === "online" ? "dispositivo online" : "dispositivo offline"}
          icone={<Power size={18} />}
          tom={principal.ligado ? "acento" : "neutro"}
        />
        <Metrica
          rotulo="Comandos hoje"
          valor={String(comandosHoje)}
          detalhe={`${listaComandos.length} no total`}
          icone={<Zap size={18} />}
        />
        <Metrica
          rotulo="Sinal médio"
          valor={sinalMedio != null ? `${sinalMedio} dBm` : "-"}
          detalhe={`${serie.length} leituras`}
          icone={<Signal size={18} />}
          tom={sinalMedio != null && sinalMedio >= -67 ? "aceso" : "neutro"}
        />
        <Metrica
          rotulo="Tempo ligado"
          valor={duracao(ultima?.uptime_ms)}
          detalhe="desde o último boot"
          icone={<Clock size={18} />}
        />
      </section>

      <Controle dispositivo={principal} efeitos={efeitos ?? []} />

      <section>
        <TituloSecao>Casa conectada</TituloSecao>
        <HomeAssistant dispositivo={principal} />
      </section>

      <section>
        <TituloSecao>Qualidade do sinal</TituloSecao>
        <Cartao>
          <GraficoSinal leituras={serie} />
        </Cartao>
      </section>

      {/* A linha de cima mostra o sinal variando; estes dois respondem o que ela
          não responde — se o sinal é bom, e se alguma leitura se perdeu no
          caminho. Um aparelho que reinicia sozinho aparece aqui antes de
          aparecer em qualquer outro lugar do painel. */}
      <div className="grid gap-8 xl:grid-cols-2">
        <section>
          <TituloSecao>Onde o sinal fica</TituloSecao>
          <Cartao>
            <GraficoDistribuicaoSinal leituras={serie} />
          </Cartao>
        </section>

        <section>
          <TituloSecao>Intervalo entre leituras</TituloSecao>
          <Cartao>
            <GraficoIntervalos leituras={serie} />
          </Cartao>
        </section>
      </div>

      <div className="grid gap-8 xl:grid-cols-2">
        <section>
          <TituloSecao>Memória livre</TituloSecao>
          <Cartao>
            <GraficoMemoria leituras={serie} />
          </Cartao>
        </section>

        <section>
          <TituloSecao>De onde vêm os comandos</TituloSecao>
          <Cartao>
            <GraficoOrigens comandos={listaComandos} />
          </Cartao>
        </section>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="space-y-8">
          <div>
            <TituloSecao>Uso por hora do dia</TituloSecao>
            <Cartao>
              <GraficoUsoPorHora comandos={listaComandos} />
            </Cartao>
          </div>

          <div>
            <TituloSecao>Quando este aparelho é usado</TituloSecao>
            <Cartao>
              <MapaDeUso comandos={listaComandos} />
            </Cartao>
          </div>
        </section>

        <section>
          <TituloSecao
            acao={
              <Link
                href="/historico"
                className="text-xs text-[var(--texto-fraco)] underline underline-offset-4 hover:text-[var(--texto)]"
              >
                ver tudo
              </Link>
            }
          >
            Últimos eventos
          </TituloSecao>
          <Cartao className="p-0">
            {eventos && eventos.length > 0 ? (
              <ul className="divide-y divide-[var(--borda)]">
                {eventos.map((e) => (
                  <li key={e.id} className="flex items-baseline justify-between gap-4 px-5 py-3">
                    <span className="text-sm">{e.mensagem}</span>
                    <time className="shrink-0 text-xs tabular-nums text-[var(--texto-fraco)]">
                      {new Date(e.criado_em).toLocaleString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <Vazio
                icone={<ScrollText size={28} strokeWidth={1.5} />}
                titulo="Sem eventos ainda"
                texto="Assim que o dispositivo se conectar ou receber um comando, aparece aqui."
              />
            )}
          </Cartao>
        </section>
      </div>
    </div>
  );
}
