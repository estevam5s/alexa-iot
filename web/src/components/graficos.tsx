"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, ChartLine, PieChart as IconePizza } from "lucide-react";
import type { Comando, Telemetria } from "@/lib/tipos";
import { Cartao, Vazio } from "@/components/ui";

const EIXO = { fontSize: 11, fill: "var(--texto-fraco)" };

const CAIXA_TOOLTIP = {
  background: "var(--superficie)",
  border: "1px solid var(--borda)",
  borderRadius: 10,
  fontSize: 13,
  color: "var(--texto)",
  boxShadow: "0 4px 16px rgb(0 0 0 / 0.08)",
};

function hora(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Qualidade do sinal ao longo do tempo.
 *
 * Área em vez de linha porque o que importa é a faixa em que o sinal se
 * mantém, não o valor exato de cada leitura. As faixas de referência marcam
 * onde o Wi-Fi começa a ficar instável.
 */
export function GraficoSinal({ leituras }: { leituras: Telemetria[] }) {
  if (leituras.length < 2) {
    return (
      <Vazio
        icone={<ChartLine size={28} strokeWidth={1.5} />}
        titulo="Ainda sem histórico"
        texto="O ESP32 envia uma leitura por minuto. Em alguns minutos o gráfico aparece."
      />
    );
  }

  const dados = leituras.map((l) => ({
    hora: hora(l.criado_em),
    rssi: l.rssi,
    memoria: l.heap_livre != null ? Math.round(l.heap_livre / 1024) : null,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={dados} margin={{ top: 10, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="grad-sinal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--acento)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--acento)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--borda)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="hora" tick={EIXO} stroke="var(--borda)" minTickGap={40} />
          <YAxis
            tick={EIXO}
            stroke="var(--borda)"
            domain={["dataMin - 6", "dataMax + 6"]}
            width={44}
            unit=" dBm"
          />
          <Tooltip
            contentStyle={CAIXA_TOOLTIP}
            formatter={(v) => [`${v} dBm`, "sinal"]}
            labelStyle={{ color: "var(--texto-fraco)" }}
          />
          <Area
            type="monotone"
            dataKey="rssi"
            stroke="var(--acento)"
            strokeWidth={2}
            fill="url(#grad-sinal)"
            connectNulls
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Memória livre. Queda contínua aqui costuma indicar vazamento no firmware. */
export function GraficoMemoria({ leituras }: { leituras: Telemetria[] }) {
  if (leituras.length < 2) {
    return (
      <Vazio
        icone={<Activity size={28} strokeWidth={1.5} />}
        titulo="Sem dados suficientes"
        texto="A memória livre aparece aqui depois de algumas leituras."
      />
    );
  }

  const dados = leituras.map((l) => ({
    hora: hora(l.criado_em),
    memoria: l.heap_livre != null ? Math.round(l.heap_livre / 1024) : null,
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={dados} margin={{ top: 10, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="grad-mem" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5C6BC0" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#5C6BC0" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--borda)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="hora" tick={EIXO} stroke="var(--borda)" minTickGap={40} />
          <YAxis tick={EIXO} stroke="var(--borda)" width={44} unit=" KB" />
          <Tooltip
            contentStyle={CAIXA_TOOLTIP}
            formatter={(v) => [`${v} KB`, "memória livre"]}
            labelStyle={{ color: "var(--texto-fraco)" }}
          />
          <Area
            type="monotone"
            dataKey="memoria"
            stroke="#5C6BC0"
            strokeWidth={2}
            fill="url(#grad-mem)"
            connectNulls
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const CORES_ORIGEM: Record<string, string> = {
  web: "#e8890c",
  alexa: "#5C6BC0",
  api: "#26A69A",
  mqtt: "#AB47BC",
  automacao: "#66BB6A",
};

const NOMES_ORIGEM: Record<string, string> = {
  web: "Painel",
  alexa: "Alexa",
  api: "App",
  mqtt: "MQTT",
  automacao: "Agenda",
};

/** De onde vêm os comandos. Mostra qual caminho de controle é o mais usado. */
export function GraficoOrigens({ comandos }: { comandos: Comando[] }) {
  if (comandos.length === 0) {
    return (
      <Vazio
        icone={<IconePizza size={28} strokeWidth={1.5} />}
        titulo="Nenhum comando ainda"
        texto="A distribuição por origem aparece depois do primeiro comando."
      />
    );
  }

  const contagem = comandos.reduce<Record<string, number>>((acc, c) => {
    acc[c.origem] = (acc[c.origem] ?? 0) + 1;
    return acc;
  }, {});

  const dados = Object.entries(contagem)
    .map(([origem, valor]) => ({
      nome: NOMES_ORIGEM[origem] ?? origem,
      valor,
      cor: CORES_ORIGEM[origem] ?? "var(--texto-fraco)",
    }))
    .sort((a, b) => b.valor - a.valor);

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={dados}
            dataKey="valor"
            nameKey="nome"
            innerRadius="52%"
            outerRadius="82%"
            paddingAngle={2}
            stroke="var(--superficie)"
            strokeWidth={2}
          >
            {dados.map((d) => (
              <Cell key={d.nome} fill={d.cor} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={CAIXA_TOOLTIP}
            formatter={(v, n) => [`${v} comando${v === 1 ? "" : "s"}`, n]}
          />
          <Legend
            verticalAlign="bottom"
            height={28}
            formatter={(v) => <span style={{ color: "var(--texto-fraco)", fontSize: 12 }}>{v}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Comandos por hora do dia, nos últimos sete dias. Revela a rotina de uso. */
export function GraficoUsoPorHora({ comandos }: { comandos: Comando[] }) {
  const corte = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentes = comandos.filter((c) => new Date(c.criado_em).getTime() >= corte);

  if (recentes.length === 0) {
    return (
      <Vazio
        icone={<Activity size={28} strokeWidth={1.5} />}
        titulo="Sem uso na última semana"
        texto="O padrão por hora do dia aparece conforme você usa a fita."
      />
    );
  }

  const porHora = Array.from({ length: 24 }, (_, h) => ({
    hora: `${String(h).padStart(2, "0")}h`,
    total: 0,
  }));
  recentes.forEach((c) => {
    porHora[new Date(c.criado_em).getHours()].total += 1;
  });

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={porHora} margin={{ top: 10, right: 8, bottom: 0, left: -24 }}>
          <CartesianGrid stroke="var(--borda)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="hora" tick={{ ...EIXO, fontSize: 10 }} stroke="var(--borda)" interval={2} />
          <YAxis tick={EIXO} stroke="var(--borda)" width={38} allowDecimals={false} />
          <Tooltip
            contentStyle={CAIXA_TOOLTIP}
            cursor={{ fill: "var(--superficie-2)" }}
            formatter={(v) => [`${v} comando${v === 1 ? "" : "s"}`, "total"]}
          />
          <Bar dataKey="total" fill="var(--acento)" radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Cartão de número grande, para as métricas do topo do painel. */
export function Metrica({
  rotulo,
  valor,
  detalhe,
  icone,
  tom,
}: {
  rotulo: string;
  valor: string;
  detalhe?: string;
  icone: React.ReactNode;
  tom?: "acento" | "aceso" | "neutro";
}) {
  const cor =
    tom === "acento" ? "var(--acento)" : tom === "aceso" ? "var(--aceso)" : "var(--texto)";

  return (
    <Cartao className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0" style={{ color: cor }}>
        {icone}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-[var(--texto-fraco)]">{rotulo}</p>
        <p className="text-xl font-semibold tabular-nums" style={{ color: cor }}>
          {valor}
        </p>
        {detalhe && <p className="truncate text-xs text-[var(--texto-fraco)]">{detalhe}</p>}
      </div>
    </Cartao>
  );
}
