import ExcelJS from "exceljs";
import type { Conjunto, Linha } from "@/lib/analise";

/**
 * Converte um conjunto de linhas nos formatos que as pessoas realmente abrem.
 *
 * Cada formato tem uma armadilha própria, e todas elas produzem arquivo que
 * "abre" e mostra a coisa errada — que é pior que arquivo que falha:
 *
 *  - CSV precisa de aspas e escape, senão uma mensagem com vírgula rasga a linha
 *    em duas colunas;
 *  - CSV com acento precisa de BOM, senão o Excel no Windows mostra "Ã§";
 *  - XML precisa de escape das cinco entidades e de nome de tag válido;
 *  - Excel precisa de tipo por célula, senão data vira texto e não ordena.
 */

export type Formato = "csv" | "json" | "xml" | "xlsx";

export const FORMATOS: { id: Formato; nome: string; extensao: string; tipo: string }[] = [
  { id: "csv", nome: "CSV", extensao: "csv", tipo: "text/csv; charset=utf-8" },
  { id: "json", nome: "JSON", extensao: "json", tipo: "application/json; charset=utf-8" },
  { id: "xml", nome: "XML", extensao: "xml", tipo: "application/xml; charset=utf-8" },
  {
    id: "xlsx",
    nome: "Excel",
    extensao: "xlsx",
    tipo: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
];

function celulaCsv(v: unknown): string {
  if (v == null) return "";
  const s = String(v);
  // Aspas, ponto e vírgula, vírgula e quebra de linha obrigam a envolver o campo.
  // A mensagem de um evento tem vírgula quase sempre; sem isto ela vira duas
  // colunas e desloca a planilha inteira a partir dali.
  if (/[",;\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function paraCsv(linhas: Linha[], conjunto: Conjunto): string {
  const campos = conjunto.colunas.map((c) => c.campo);
  const cabecalho = conjunto.colunas.map((c) => celulaCsv(c.rotulo)).join(",");
  const corpo = linhas.map((l) => campos.map((c) => celulaCsv(l[c])).join(","));

  // O BOM é o que faz o Excel do Windows entender que o arquivo é UTF-8. Sem
  // ele, "Automação" vira "AutomaÃ§Ã£o" — e o usuário culpa o sistema, não o
  // Excel.
  return "﻿" + [cabecalho, ...corpo].join("\r\n");
}

export function paraJson(linhas: Linha[], conjunto: Conjunto): string {
  return JSON.stringify(
    {
      conjunto: conjunto.id,
      nome: conjunto.nome,
      descricao: conjunto.descricao,
      gerado_em: new Date().toISOString(),
      linhas: linhas.length,
      colunas: conjunto.colunas,
      dados: linhas,
    },
    null,
    2,
  );
}

function escaparXml(v: unknown): string {
  if (v == null) return "";
  return String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function paraXml(linhas: Linha[], conjunto: Conjunto): string {
  const campos = conjunto.colunas.map((c) => c.campo);
  const partes: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<${conjunto.id} gerado_em="${new Date().toISOString()}" linhas="${linhas.length}">`,
  ];

  for (const l of linhas) {
    partes.push("  <registro>");
    for (const campo of campos) {
      // O nome do campo já é um identificador válido (vem do nosso catálogo,
      // não do usuário), então serve de tag sem tratamento.
      partes.push(`    <${campo}>${escaparXml(l[campo])}</${campo}>`);
    }
    partes.push("  </registro>");
  }

  partes.push(`</${conjunto.id}>`);
  return partes.join("\n");
}

export async function paraExcel(linhas: Linha[], conjunto: Conjunto): Promise<Buffer> {
  const livro = new ExcelJS.Workbook();
  livro.creator = "AlexaIoT";
  livro.created = new Date();

  const aba = livro.addWorksheet(conjunto.nome);
  aba.columns = conjunto.colunas.map((c) => ({
    header: c.rotulo,
    key: c.campo,
    width: Math.max(12, Math.min(40, c.rotulo.length + 6)),
  }));

  aba.getRow(1).font = { bold: true };
  // Congelar o cabeçalho: sem isto, rolar dez mil linhas faz perder de vista o
  // que cada coluna era.
  aba.views = [{ state: "frozen", ySplit: 1 }];

  for (const l of linhas) {
    const registro: Record<string, unknown> = {};
    for (const c of conjunto.colunas) {
      const v = l[c.campo];
      // Data como Date, e não como texto: só assim o Excel ordena por tempo em
      // vez de ordenar alfabeticamente, que embaralha dezembro com janeiro.
      registro[c.campo] =
        typeof v === "string" && /^\d{4}-\d{2}-\d{2}([T ]|$)/.test(v) ? new Date(v) : v;
    }
    aba.addRow(registro);
  }

  aba.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: conjunto.colunas.length },
  };

  const buffer = await livro.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export function nomeDoArquivo(conjunto: Conjunto, formato: Formato) {
  const f = FORMATOS.find((x) => x.id === formato)!;
  const dia = new Date().toISOString().slice(0, 10);
  return `alexaiot-${conjunto.id}-${dia}.${f.extensao}`;
}
