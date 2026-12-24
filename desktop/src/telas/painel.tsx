import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CircuitBoard, Clock, Plus, Power, ScrollText, Signal, Zap } from "lucide-react";
import Controle from "@/components/controle";
import {
  GraficoMemoria,
  GraficoOrigens,
  GraficoSinal,
  GraficoUsoPorHora,
  Metrica,
} from "@/components/graficos";
import { Botao, Cartao, TituloSecao, Vazio } from "@/components/ui";
import type { Comando, Evento, Telemetria } from "@/lib/tipos";
import { supabase } from "../lib/supabase";
import { useDados } from "../lib/dados";
import { Carregando, Topo, quando } from "../componentes/base";

/**
 * A mesma tela do painel, buscando os dados na própria janela.
 *
 * No painel a consulta roda no servidor a cada visita. Aqui ela roda uma vez
 * quando a tela abre e depois é o tempo real que mantém tudo em dia — o que
 * numa janela aberta o dia inteiro é a diferença entre um gráfico vivo e um
 * retrato de quando você entrou.
 */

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

export default function Painel() {
  const { dispositivo, efeitos, carregando, ultimaLeitura } = useDados();
  const [leituras, setLeituras] = useState<Telemetria[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [comandos, setComandos] = useState<Comando[]>([]);
  const [buscando, setBuscando] = useState(true);

  useEffect(() => {
    if (!dispositivo) {
      setBuscando(false);
      return;
    }
    let cancelado = false;
    setBuscando(true);

    Promise.all([
      supabase
        .from("telemetry")
        .select("*")
        .eq("device_id", dispositivo.id)
        .order("criado_em", { ascending: false })
        .limit(120),
      supabase
        .from("events")
        .select("*")
        .eq("device_id", dispositivo.id)
        .order("criado_em", { ascending: false })
        .limit(8),
      supabase
        .from("commands")
        .select("*")
        .eq("device_id", dispositivo.id)
        .order("criado_em", { ascending: false })
        .limit(500),
    ]).then(([t, e, c]) => {
      if (cancelado) return;
      setLeituras((t.data as Telemetria[]) ?? []);
      setEventos((e.data as Evento[]) ?? []);
      setComandos((c.data as Comando[]) ?? []);
      setBuscando(false);
    });

    return () => {
      cancelado = true;
    };
  }, [dispositivo?.id]);

  /**
   * Telemetria nova entra na série sem refazer a consulta inteira.
   *
   * O provedor já recebe cada leitura pelo tempo real; aproveitá-la aqui faz o
   * gráfico andar sozinho enquanto a janela fica aberta.
   */
  useEffect(() => {
    if (!ultimaLeitura) return;
    setLeituras((atual) =>
      atual[0]?.id === ultimaLeitura.id ? atual : [ultimaLeitura, ...atual].slice(0, 120),
    );
  }, [ultimaLeitura]);

  if (carregando || buscando) return <Carregando />;

  if (!dispositivo) {
    return (
      <div className="space-y-6">
        <Topo titulo="Painel" descricao="Controle ao vivo, telemetria e uso do dispositivo." />
        <Cartao>
          <Vazio
            icone={<CircuitBoard size={32} strokeWidth={1.5} />}
            titulo="Nenhum dispositivo ainda"
            texto="Cadastre um ESP32 para começar a controlar seus aparelhos por aqui."
          />
          <div className="flex justify-center">
            <Link to="/dispositivos">
              <Botao variante="primario">
                <Plus size={16} />
                Cadastrar dispositivo
              </Botao>
            </Link>
          </div>
        </Cartao>
      </div>
    );
  }

  const serie = leituras.slice().reverse();
  const ultima = leituras[0];

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const comandosHoje = comandos.filter((c) => new Date(c.criado_em) >= hoje).length;

  const comSinal = serie.filter((l) => l.rssi != null);
  const sinalMedio =
    comSinal.length > 0
      ? Math.round(comSinal.reduce((s, l) => s + (l.rssi ?? 0), 0) / comSinal.length)
      : null;

  return (
    <div className="space-y-8">
      <Topo titulo="Painel" descricao="Controle ao vivo, telemetria e uso do dispositivo." />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metrica
          rotulo="Estado agora"
          valor={dispositivo.ligado ? "Ligado" : "Desligado"}
          detalhe={dispositivo.status === "online" ? "dispositivo online" : "dispositivo offline"}
          icone={<Power size={18} />}
          tom={dispositivo.ligado ? "acento" : "neutro"}
        />
        <Metrica
          rotulo="Comandos hoje"
          valor={String(comandosHoje)}
          detalhe={`${comandos.length} no total`}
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

      <Controle dispositivo={dispositivo} efeitos={efeitos} />

      <section>
        <TituloSecao>Qualidade do sinal</TituloSecao>
        <Cartao>
          <GraficoSinal leituras={serie} />
        </Cartao>
      </section>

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
            <GraficoOrigens comandos={comandos} />
          </Cartao>
        </section>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section>
          <TituloSecao>Uso por hora do dia</TituloSecao>
          <Cartao>
            <GraficoUsoPorHora comandos={comandos} />
          </Cartao>
        </section>

        <section>
          <TituloSecao
            acao={
              <Link
                to="/historico"
                className="text-xs text-[var(--texto-fraco)] underline underline-offset-4 hover:text-[var(--texto)]"
              >
                ver tudo
              </Link>
            }
          >
            Últimos eventos
          </TituloSecao>
          <Cartao className="p-0">
            {eventos.length > 0 ? (
              <ul className="divide-y divide-[var(--borda)]">
                {eventos.map((e) => (
                  <li key={e.id} className="flex items-baseline justify-between gap-4 px-5 py-3">
                    <span className="text-sm">{e.mensagem}</span>
                    <time className="shrink-0 text-xs tabular-nums text-[var(--texto-fraco)]">
                      {quando(e.criado_em)}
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
