#!/usr/bin/env node
/**
 * Converte o README.md num módulo TypeScript que o painel consegue renderizar.
 *
 * A alternativa seria copiar o texto para dentro do código, e aí existiriam
 * duas versões da mesma documentação: a do repositório e a da tela. Elas
 * divergiriam na primeira correção feita só de um lado — foi o que já
 * aconteceu com a lista de comandos, que apontava para o firmware errado.
 *
 * Também não vale ler o arquivo em tempo de execução: a página de documentação
 * é importada direto pelo aplicativo de computador, que não tem servidor nem
 * sistema de arquivos do repositório. Gerar na hora do build resolve os dois.
 *
 * O resultado não é markdown: é uma árvore de blocos já classificados, que o
 * componente desenha com os mesmos cartões do resto do painel. Assim a
 * documentação não destoa da interface, e não entra um interpretador de
 * markdown no pacote.
 *
 *   node scripts/gerar-readme.mjs
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const origem = join(raiz, "README.md");
// O painel e o desktop leem do mesmo arquivo; o aplicativo de celular tem
// bundle próprio e recebe uma cópia. É a mesma escolha do resto do projeto.
const destinos = [join(raiz, "web/src/lib/readme.ts"), join(raiz, "App/lib/readme.ts")];

const linhas = readFileSync(origem, "utf8").split("\n");

/** Tira a marcação de linha e devolve os pedaços em negrito, código e link. */
function trechos(texto) {
  const partes = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let ultimo = 0;
  let m;
  while ((m = re.exec(texto)) !== null) {
    if (m.index > ultimo) partes.push({ t: "texto", v: texto.slice(ultimo, m.index) });
    const bruto = m[0];
    if (bruto.startsWith("**")) partes.push({ t: "forte", v: bruto.slice(2, -2) });
    else if (bruto.startsWith("`")) partes.push({ t: "codigo", v: bruto.slice(1, -1) });
    else {
      const [, rotulo, href] = bruto.match(/\[([^\]]+)\]\(([^)]+)\)/);
      partes.push({ t: "link", v: rotulo, href });
    }
    ultimo = m.index + bruto.length;
  }
  if (ultimo < texto.length) partes.push({ t: "texto", v: texto.slice(ultimo) });
  return partes;
}

const secoes = [];
let atual = null;
let i = 0;

function novaSecao(titulo) {
  atual = {
    id: titulo
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
    titulo,
    blocos: [],
  };
  secoes.push(atual);
}

while (i < linhas.length) {
  const linha = linhas[i];

  // O cabeçalho do topo é HTML de vitrine: badges, logo centralizado e links.
  // Nada disso faz sentido dentro do painel, que já tem a própria marca.
  if (linha.startsWith("<div align=\"center\">")) {
    while (i < linhas.length && !linhas[i].startsWith("</div>")) i++;
    i++;
    continue;
  }
  if (linha.startsWith("<img") || linha.startsWith("---")) {
    i++;
    continue;
  }

  if (linha.startsWith("## ")) {
    novaSecao(linha.slice(3).trim());
    i++;
    continue;
  }

  if (linha.startsWith("### ")) {
    if (!atual) novaSecao("Introdução");
    atual.blocos.push({ tipo: "subtitulo", texto: linha.slice(4).trim() });
    i++;
    continue;
  }

  if (linha.startsWith("```")) {
    const lingua = linha.slice(3).trim();
    const corpo = [];
    i++;
    while (i < linhas.length && !linhas[i].startsWith("```")) corpo.push(linhas[i++]);
    i++;
    if (!atual) novaSecao("Introdução");
    atual.blocos.push({ tipo: "codigo", lingua, texto: corpo.join("\n") });
    continue;
  }

  if (linha.startsWith("|")) {
    const bruto = [];
    while (i < linhas.length && linhas[i].startsWith("|")) bruto.push(linhas[i++]);
    const celulas = (l) =>
      l
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());
    // A segunda linha é o separador de alinhamento e não carrega conteúdo.
    const cabecalho = celulas(bruto[0]);
    const corpo = bruto.slice(2).map(celulas);
    if (!atual) novaSecao("Introdução");
    atual.blocos.push({
      tipo: "tabela",
      cabecalho: cabecalho.map(trechos),
      linhas: corpo.map((l) => l.map(trechos)),
    });
    continue;
  }

  if (/^[-*] /.test(linha)) {
    const itens = [];
    while (i < linhas.length && /^[-*] /.test(linhas[i])) itens.push(linhas[i++].slice(2).trim());
    if (!atual) novaSecao("Introdução");
    atual.blocos.push({ tipo: "lista", itens: itens.map(trechos) });
    continue;
  }

  if (/^\d+\. /.test(linha)) {
    const itens = [];
    while (i < linhas.length && /^\d+\. /.test(linhas[i]))
      itens.push(linhas[i++].replace(/^\d+\.\s*/, "").trim());
    if (!atual) novaSecao("Introdução");
    atual.blocos.push({ tipo: "numerada", itens: itens.map(trechos) });
    continue;
  }

  if (linha.startsWith("> ")) {
    const partes = [];
    while (i < linhas.length && linhas[i].startsWith(">"))
      partes.push(linhas[i++].replace(/^>\s?/, ""));
    if (!atual) novaSecao("Introdução");
    atual.blocos.push({ tipo: "destaque", texto: trechos(partes.join(" ").trim()) });
    continue;
  }

  if (linha.trim() === "") {
    i++;
    continue;
  }

  // Parágrafo: junta as linhas seguintes até a próxima linha em branco.
  const partes = [linha];
  i++;
  while (
    i < linhas.length &&
    linhas[i].trim() !== "" &&
    !/^(#{2,3} |```|\||[-*] |\d+\. |> |<)/.test(linhas[i])
  ) {
    partes.push(linhas[i++]);
  }
  if (!atual) novaSecao("Introdução");
  atual.blocos.push({ tipo: "paragrafo", texto: trechos(partes.join(" ").trim()) });
}

const cabecalho = `/**
 * README do repositório, convertido em blocos.
 *
 * GERADO POR scripts/gerar-readme.mjs — não edite à mão. Para mudar o texto,
 * mude o README.md e rode o script; o build do painel já faz isso sozinho.
 */

export type Trecho =
  | { t: "texto"; v: string }
  | { t: "forte"; v: string }
  | { t: "codigo"; v: string }
  | { t: "link"; v: string; href: string };

export type Bloco =
  | { tipo: "subtitulo"; texto: string }
  | { tipo: "paragrafo"; texto: Trecho[] }
  | { tipo: "destaque"; texto: Trecho[] }
  | { tipo: "lista"; itens: Trecho[][] }
  | { tipo: "numerada"; itens: Trecho[][] }
  | { tipo: "codigo"; lingua: string; texto: string }
  | { tipo: "tabela"; cabecalho: Trecho[][]; linhas: Trecho[][][] };

export type SecaoReadme = { id: string; titulo: string; blocos: Bloco[] };

export const README: SecaoReadme[] = `;

for (const destino of destinos)
  writeFileSync(destino, cabecalho + JSON.stringify(secoes, null, 2) + ";\n");

const blocos = secoes.reduce((n, s) => n + s.blocos.length, 0);
console.log(`README convertido: ${secoes.length} seções, ${blocos} blocos.`);
