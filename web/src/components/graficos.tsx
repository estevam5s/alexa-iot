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
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  CalendarDays,
  ChartColumn,
  ChartLine,
  PieChart as IconePizza,
} from "lucide-react";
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
        {/* `left: -18` puxa o eixo para fora, e com `width={44}` sobravam 26px:
            o número saía cortado e ficava só a unidade — cinco "KB" empilhados,
            sem valor nenhum, que é como isto apareceu no painel da cortina. */}
        <AreaChart data={dados} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="grad-mem" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5C6BC0" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#5C6BC0" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--borda)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="hora" tick={EIXO} stroke="var(--borda)" minTickGap={40} />
          <YAxis tick={EIXO} stroke="var(--borda)" width={58} unit=" KB" />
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

// ===========================================================================
// Os gráficos que faltavam
// ===========================================================================
//
// O painel tinha quatro, e três deles respondem a mesma pergunta em formatos
// diferentes: "como isto variou ao longo do tempo". Os de baixo respondem
// perguntas que a série temporal não responde — e é por isso que valem a tela,
// não por serem tipos novos de desenho.

/**
 * Distribuição do sinal, em faixas.
 *
 * A série temporal mostra o sinal oscilando e não diz se ele é BOM. Este
 * histograma diz: uma barra alta em "-50 a -60" é um Wi-Fi que funciona e vai
 * continuar funcionando; duas barras separadas, uma boa e uma ruim, é um
 * aparelho na fronteira de dois pontos de acesso — que cai sem motivo aparente
 * e não aparece como queda no gráfico de linha, porque a média disfarça.
 */
export function GraficoDistribuicaoSinal({ leituras }: { leituras: Telemetria[] }) {
  const validas = leituras.filter((l) => l.rssi != null);
  if (validas.length < 5) {
    return (
      <Vazio
        icone={<ChartColumn size={28} strokeWidth={1.5} />}
        titulo="Sem leituras suficientes"
        texto="A distribuição precisa de algumas dezenas de leituras para dizer alguma coisa."
      />
    );
  }

  // Faixas de 10 dBm, do excelente ao inutilizável. Os limites não são
  // arbitrários: são onde o comportamento do rádio muda de fato.
  const FAIXAS = [
    { rotulo: "-30 a -50", min: -50, max: 0, cor: "#16a34a", nota: "excelente" },
    { rotulo: "-50 a -60", min: -60, max: -50, cor: "#65a30d", nota: "bom" },
    { rotulo: "-60 a -70", min: -70, max: -60, cor: "#d97706", nota: "aceitável" },
    { rotulo: "-70 a -80", min: -80, max: -70, cor: "#dc2626", nota: "instável" },
    { rotulo: "abaixo de -80", min: -200, max: -80, cor: "#7f1d1d", nota: "cai sozinho" },
  ];

  const dados = FAIXAS.map((f) => ({
    faixa: f.rotulo,
    nota: f.nota,
    cor: f.cor,
    leituras: validas.filter((l) => (l.rssi as number) > f.min && (l.rssi as number) <= f.max)
      .length,
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} margin={{ top: 10, right: 8, bottom: 0, left: 0 }} layout="vertical">
          <CartesianGrid stroke="var(--borda)" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={EIXO} stroke="var(--borda)" allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="faixa"
            tick={EIXO}
            stroke="var(--borda)"
            width={96}
          />
          <Tooltip
            contentStyle={CAIXA_TOOLTIP}
            cursor={{ fill: "var(--superficie-2)" }}
            formatter={(v, _n, item) => [
              `${v} leitura${v === 1 ? "" : "s"}`,
              (item?.payload as { nota?: string })?.nota ?? "",
            ]}
            labelStyle={{ color: "var(--texto-fraco)" }}
          />
          <Bar dataKey="leituras" radius={[0, 4, 4, 0]} maxBarSize={18}>
            {dados.map((d) => (
              <Cell key={d.faixa} fill={d.cor} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Saúde da telemetria: quanto tempo passou entre uma leitura e a seguinte.
 *
 * O firmware sobe uma leitura por minuto. Uma linha reta em 60 s quer dizer que
 * a placa não perdeu nenhuma; um pico de 300 s é um reinício ou uma queda de
 * Wi-Fi que ninguém viu acontecer, porque o painel só mostra "online" ou
 * "offline" AGORA e a telemetria some sem deixar aviso.
 *
 * É o gráfico que teria mostrado, sozinho, a placa reiniciando a cada trinta
 * segundos por não conseguir entrar na rede.
 */
export function GraficoIntervalos({ leituras }: { leituras: Telemetria[] }) {
  if (leituras.length < 3) {
    return (
      <Vazio
        icone={<Activity size={28} strokeWidth={1.5} />}
        titulo="Sem dados suficientes"
        texto="O intervalo entre leituras aparece a partir da terceira."
      />
    );
  }

  // As leituras vêm da mais antiga para a mais nova; o intervalo é a diferença
  // para a anterior, em segundos.
  const dados = leituras.slice(1).map((l, i) => {
    const anterior = new Date(leituras[i].criado_em).getTime();
    const atual = new Date(l.criado_em).getTime();
    return {
      hora: hora(l.criado_em),
      intervalo: Math.round((atual - anterior) / 1000),
    };
  });

  const esperado = 60;

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dados} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--borda)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="hora" tick={EIXO} stroke="var(--borda)" minTickGap={40} />
          <YAxis tick={EIXO} stroke="var(--borda)" width={52} unit=" s" />
          <ReferenceLine
            y={esperado}
            stroke="var(--texto-fraco)"
            strokeDasharray="4 4"
            label={{ value: "esperado", position: "insideTopRight", fontSize: 10, fill: "var(--texto-fraco)" }}
          />
          <Tooltip
            contentStyle={CAIXA_TOOLTIP}
            formatter={(v) => [`${v} s`, "desde a leitura anterior"]}
            labelStyle={{ color: "var(--texto-fraco)" }}
          />
          <Line
            type="stepAfter"
            dataKey="intervalo"
            stroke="#0891b2"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Mapa de calor: hora do dia contra dia da semana.
 *
 * O gráfico de barras por hora já existe e mistura terça com domingo. Aqui a
 * pergunta é outra: em que dia E hora este aparelho é usado. Um bloco aceso só
 * de manhã de segunda a sexta é uma cafeteira de gente que trabalha; espalhado,
 * é uma luz.
 *
 * Desenhado em CSS grid e não em Recharts porque o Recharts não tem heatmap, e
 * uma grade de 7 por 24 com título em cada célula é menos código que forçar um
 * scatter a parecer um mapa.
 */
export function MapaDeUso({ comandos }: { comandos: Comando[] }) {
  if (comandos.length === 0) {
    return (
      <Vazio
        icone={<CalendarDays size={28} strokeWidth={1.5} />}
        titulo="Sem comandos ainda"
        texto="O mapa se preenche conforme o aparelho é usado ao longo da semana."
      />
    );
  }

  const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const grade: number[][] = DIAS.map(() => new Array(24).fill(0));

  for (const c of comandos) {
    const d = new Date(c.criado_em);
    grade[d.getDay()][d.getHours()]++;
  }

  const maximo = Math.max(...grade.flat(), 1);

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <div className="min-w-[34rem] space-y-1">
          {grade.map((linha, dia) => (
            <div key={DIAS[dia]} className="flex items-center gap-1.5">
              <span className="w-8 shrink-0 text-right text-[11px] text-[var(--texto-fraco)]">
                {DIAS[dia]}
              </span>
              <div className="flex flex-1 gap-[3px]">
                {linha.map((total, h) => (
                  <div
                    key={h}
                    title={`${DIAS[dia]}, ${String(h).padStart(2, "0")}h — ${total} comando${total === 1 ? "" : "s"}`}
                    className="h-4 flex-1 rounded-[3px]"
                    style={{
                      // Sem comando é a superfície neutra; com comando, o acento
                      // ganha opacidade proporcional. Escala pelo máximo, não
                      // absoluta: num aparelho pouco usado tudo ficaria apagado.
                      background:
                        total === 0
                          ? "var(--superficie-2)"
                          : `color-mix(in srgb, var(--acento) ${Math.round(
                              20 + (total / maximo) * 80,
                            )}%, transparent)`,
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
          <div className="flex items-center gap-1.5 pt-0.5">
            <span className="w-8 shrink-0" />
            <div className="flex flex-1 gap-[3px]">
              {Array.from({ length: 24 }, (_, h) => (
                <span
                  key={h}
                  className="flex-1 text-center text-[9px] text-[var(--texto-fraco)]"
                >
                  {h % 6 === 0 ? h : ""}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="text-xs text-[var(--texto-fraco)]">
        Cada quadrado é uma hora. A intensidade é relativa ao maior valor da grade — num
        aparelho pouco usado, uma escala absoluta deixaria tudo apagado.
      </p>
    </div>
  );
}
