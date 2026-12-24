#!/usr/bin/env node
/**
 * Copia para o aplicativo de celular as bibliotecas que os dois lados usam.
 *
 * O painel e o app não compartilham componente — React Native não desenha
 * `<div>` —, mas compartilham *dado*: o catálogo de integrações, os comandos de
 * voz, os produtos, o guia de montagem. Até aqui essa cópia era feita à mão, e
 * o AGENTS.md avisava para "espelhar na mesma tarefa". Já divergiram antes e
 * ninguém percebeu por semanas, que é exatamente o tipo de aviso que um script
 * resolve melhor que a memória de quem edita.
 *
 * O único ajuste na cópia é o alias: no painel os módulos se acham por
 * `@/lib/x`, e no app por `./x`.
 *
 *   node scripts/espelhar-libs.mjs           copia
 *   node scripts/espelhar-libs.mjs --conferir  só avisa se algo divergiu
 *
 * O `--conferir` existe para a integração contínua: ele falha se alguém editou
 * um lado e esqueceu o outro, em vez de deixar a divergência passar.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * O que é espelhado.
 *
 * Só entra arquivo de dado puro. Nada que importe React, Next ou Supabase: o
 * app tem as próprias versões dessas camadas, e copiá-las quebraria o build
 * dele em vez de compartilhar coisa alguma.
 */
const ARQUIVOS = [
  "projeto.ts",
  "projeto-final.ts",
  "ar-condicionado.ts",
  "comandos-voz.ts",
  "guia-montagem.ts",
  "produtos.ts",
  "digispark.ts",
];

const conferindo = process.argv.includes("--conferir");
const divergentes = [];

for (const nome of ARQUIVOS) {
  const origem = join(RAIZ, "web/src/lib", nome);
  const destino = join(RAIZ, "App/lib", nome);

  const bruto = readFileSync(origem, "utf8");
  // `@/lib/x` -> `./x`. O app não tem o alias do painel, e resolver isso na
  // cópia é mais simples que manter um tsconfig com paths espelhados.
  const convertido = bruto.replace(/(["'])@\/lib\//g, "$1./");

  if (conferindo) {
    let atual = "";
    try {
      atual = readFileSync(destino, "utf8");
    } catch {
      divergentes.push(`${nome} (não existe em App/lib)`);
      continue;
    }
    if (atual !== convertido) divergentes.push(nome);
    continue;
  }

  writeFileSync(destino, convertido);
}

if (conferindo) {
  if (divergentes.length > 0) {
    console.error("Estes arquivos divergiram entre web/src/lib e App/lib:");
    for (const nome of divergentes) console.error(`  ${nome}`);
    console.error("\nRode: node scripts/espelhar-libs.mjs");
    process.exit(1);
  }
  console.log(`${ARQUIVOS.length} bibliotecas conferidas, nenhuma divergência.`);
} else {
  console.log(`${ARQUIVOS.length} bibliotecas espelhadas em App/lib.`);
}
