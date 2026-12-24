import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Os conjuntos de dados que o painel analisa e exporta.
 *
 * Tudo sai do Postgres do Supabase, que já é onde os dados vivem. O BigQuery
 * entra como destino opcional (ver `bigquery.ts`) para quando o volume passar do
 * que o Postgres do plano gratuito aguenta — hoje são dezenas de milhares de
 * linhas, e ele resolve isso sem suar. Trocar de fonte antes de precisar seria
 * pagar complexidade adiantado.
 *
 * Cada conjunto é uma lista de objetos planos, de propósito: é o formato que
 * CSV, XML e Excel aceitam sem tradução, e o que a IA lê melhor.
 */

export type Linha = Record<string, string | number | boolean | null>;

export type Conjunto = {
  id: string;
  nome: string;
  descricao: string;
  /** O que a coluna significa, para o cabeçalho não virar adivinhação. */
  colunas: { campo: string; rotulo: string }[];
};

export const CONJUNTOS: Conjunto[] = [
  {
    id: "telemetria",
    nome: "Telemetria",
    descricao:
      "Uma leitura por minuto de cada aparelho: sinal, memória, tempo ligado e se estava aceso.",
    colunas: [
      { campo: "quando", rotulo: "Data e hora" },
      { campo: "dispositivo", rotulo: "Aparelho" },
      { campo: "ligado", rotulo: "Ligado" },
      { campo: "rssi", rotulo: "Sinal (dBm)" },
      { campo: "heap_livre", rotulo: "Memória livre (B)" },
      { campo: "uptime_s", rotulo: "Ligado há (s)" },
      { campo: "ip", rotulo: "IP" },
    ],
  },
  {
    id: "comandos",
    nome: "Comandos",
    descricao: "Tudo que foi pedido ao aparelho, de onde veio e se foi entregue.",
    colunas: [
      { campo: "quando", rotulo: "Data e hora" },
      { campo: "dispositivo", rotulo: "Aparelho" },
      { campo: "acao", rotulo: "Ação" },
      { campo: "origem", rotulo: "Origem" },
      { campo: "cor", rotulo: "Cor" },
      { campo: "brilho", rotulo: "Brilho" },
      { campo: "efeito", rotulo: "Efeito" },
      { campo: "aplicado", rotulo: "Entregue" },
    ],
  },
  {
    id: "eventos",
    nome: "Eventos",
    descricao: "Conexões, erros e avisos do sistema, na ordem em que aconteceram.",
    colunas: [
      { campo: "quando", rotulo: "Data e hora" },
      { campo: "dispositivo", rotulo: "Aparelho" },
      { campo: "tipo", rotulo: "Tipo" },
      { campo: "mensagem", rotulo: "Mensagem" },
    ],
  },
  {
    id: "diario",
    nome: "Resumo diário",
    descricao:
      "Um fechamento por dia e por aparelho, produzido pelo cron. É o que sobrevive à poda da telemetria crua.",
    colunas: [
      { campo: "dia", rotulo: "Dia" },
      { campo: "dispositivo", rotulo: "Aparelho" },
      { campo: "leituras", rotulo: "Leituras" },
      { campo: "rssi_medio", rotulo: "Sinal médio (dBm)" },
      { campo: "rssi_pior", rotulo: "Pior sinal (dBm)" },
      { campo: "heap_minimo", rotulo: "Memória mínima (B)" },
      { campo: "minutos_ligado", rotulo: "Minutos aceso" },
      { campo: "comandos", rotulo: "Comandos" },
    ],
  },
  {
    id: "manutencao",
    nome: "Manutenção",
    descricao: "O que as tarefas automáticas do banco fizeram, e quanto tempo levaram.",
    colunas: [
      { campo: "quando", rotulo: "Data e hora" },
      { campo: "tarefa", rotulo: "Tarefa" },
      { campo: "afetados", rotulo: "Linhas afetadas" },
      { campo: "duracao_ms", rotulo: "Duração (ms)" },
      { campo: "detalhe", rotulo: "Detalhe" },
    ],
  },
];

export function acharConjunto(id: string) {
  return CONJUNTOS.find((c) => c.id === id) ?? null;
}

/** Teto por consulta. Exportação não pode virar uma varredura sem fim. */
const LIMITE = 10000;

/**
 * Busca um conjunto já achatado e com os nomes dos aparelhos no lugar dos uuids.
 *
 * Junta o nome aqui, e não no banco, porque são poucos aparelhos: uma consulta a
 * mais custa menos que um join em cada linha de dezenas de milhares.
 */
export async function buscarConjunto(
  supabase: SupabaseClient,
  id: string,
  dias = 30,
): Promise<Linha[]> {
  const desde = new Date(Date.now() - dias * 86400_000).toISOString();

  const { data: aparelhos } = await supabase.from("devices").select("id, nome");
  const nomeDe = new Map<string, string>((aparelhos ?? []).map((d) => [d.id, d.nome]));

  if (id === "telemetria") {
    const { data } = await supabase
      .from("telemetry")
      .select("criado_em, device_id, ligado, rssi, heap_livre, uptime_ms, ip")
      .gte("criado_em", desde)
      .order("criado_em", { ascending: false })
      .limit(LIMITE);

    return (data ?? []).map((t) => ({
      quando: t.criado_em,
      dispositivo: nomeDe.get(t.device_id) ?? "desconhecido",
      ligado: t.ligado,
      rssi: t.rssi,
      heap_livre: t.heap_livre,
      uptime_s: t.uptime_ms == null ? null : Math.round(t.uptime_ms / 1000),
      ip: t.ip,
    }));
  }

  if (id === "comandos") {
    const { data } = await supabase
      .from("commands")
      .select("criado_em, device_id, acao, origem, payload, aplicado")
      .gte("criado_em", desde)
      .order("criado_em", { ascending: false })
      .limit(LIMITE);

    return (data ?? []).map((c) => {
      const p = (c.payload ?? {}) as Record<string, unknown>;
      return {
        quando: c.criado_em,
        dispositivo: nomeDe.get(c.device_id) ?? "desconhecido",
        acao: c.acao,
        origem: c.origem,
        cor: (p.cor as string) ?? null,
        brilho: (p.brilho as number) ?? null,
        efeito: (p.efeito as string) ?? null,
        aplicado: c.aplicado,
      };
    });
  }

  if (id === "eventos") {
    const { data } = await supabase
      .from("events")
      .select("criado_em, device_id, tipo, mensagem")
      .gte("criado_em", desde)
      .order("criado_em", { ascending: false })
      .limit(LIMITE);

    return (data ?? []).map((e) => ({
      quando: e.criado_em,
      dispositivo: e.device_id ? (nomeDe.get(e.device_id) ?? "desconhecido") : "sistema",
      tipo: e.tipo,
      mensagem: e.mensagem,
    }));
  }

  if (id === "diario") {
    const { data } = await supabase
      .from("metricas_diarias")
      .select("*")
      .order("dia", { ascending: false })
      .limit(LIMITE);

    return (data ?? []).map((m) => ({
      dia: m.dia,
      dispositivo: nomeDe.get(m.device_id) ?? "desconhecido",
      leituras: m.leituras,
      rssi_medio: m.rssi_medio,
      rssi_pior: m.rssi_pior,
      heap_minimo: m.heap_minimo,
      minutos_ligado: m.minutos_ligado,
      comandos: m.comandos,
    }));
  }

  if (id === "manutencao") {
    const { data } = await supabase
      .from("cron_execucoes")
      .select("criado_em, tarefa, afetados, duracao_ms, detalhe")
      .order("criado_em", { ascending: false })
      .limit(LIMITE);

    return (data ?? []).map((c) => ({
      quando: c.criado_em,
      tarefa: c.tarefa,
      afetados: c.afetados,
      duracao_ms: c.duracao_ms,
      detalhe: c.detalhe,
    }));
  }

  return [];
}

/** Números que descrevem o conjunto sem precisar abrir linha por linha. */
export type Panorama = {
  linhas: number;
  periodo: { de: string | null; ate: string | null };
  porDispositivo: { nome: string; linhas: number }[];
  numericos: { campo: string; minimo: number; media: number; maximo: number }[];
};

export function resumir(linhas: Linha[], conjunto: Conjunto): Panorama {
  const campoTempo = conjunto.colunas.some((c) => c.campo === "quando") ? "quando" : "dia";
  const tempos = linhas
    .map((l) => l[campoTempo])
    .filter((v): v is string => typeof v === "string")
    .sort();

  const porDispositivo = new Map<string, number>();
  for (const l of linhas) {
    const d = typeof l.dispositivo === "string" ? l.dispositivo : "—";
    porDispositivo.set(d, (porDispositivo.get(d) ?? 0) + 1);
  }

  // Só colunas com número de verdade entram na estatística: somar "aplicado"
  // daria um número que parece uma métrica e não é.
  const numericos: Panorama["numericos"] = [];
  for (const col of conjunto.colunas) {
    const valores = linhas
      .map((l) => l[col.campo])
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    if (valores.length === 0) continue;
    numericos.push({
      campo: col.rotulo,
      minimo: Math.min(...valores),
      media: Number((valores.reduce((a, b) => a + b, 0) / valores.length).toFixed(2)),
      maximo: Math.max(...valores),
    });
  }

  return {
    linhas: linhas.length,
    periodo: { de: tempos[0] ?? null, ate: tempos[tempos.length - 1] ?? null },
    porDispositivo: [...porDispositivo.entries()]
      .map(([nome, linhas]) => ({ nome, linhas }))
      .sort((a, b) => b.linhas - a.linhas),
    numericos,
  };
}
