#!/usr/bin/env node
/**
 * Empacota os sketches do firmware num módulo TypeScript que as telas leem.
 *
 * Mesma decisão do gerar-readme.mjs, pelos mesmos dois motivos. Ler o arquivo
 * em tempo de execução parece mais simples e não funciona: o painel publicado
 * na Vercel não leva a pasta `firmware/`, e o aplicativo de computador não tem
 * repositório nenhum ao alcance. Gerar no build resolve os dois de uma vez.
 *
 * Colar o código à mão dentro das páginas resolveria hoje e apodreceria na
 * primeira correção feita só de um lado. Isto aqui não consegue divergir.
 *
 * SEGREDO: só entram os `.example`. O `secrets.h` de verdade tem senha de
 * Wi-Fi, chave do Sinric e senha do broker, e este arquivo vai para dentro de
 * um bundle — que é tão inspecionável quanto um site.
 *
 *   node scripts/gerar-codigos.mjs
 */

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Onde procurar sketches. A ordem é a que aparece na tela. */
const PASTAS = [
  "firmware/luz-rgb",
  "firmware/luz-completo",
  "firmware/cafeteira",
  "firmware/uno-r4-wifi",
  "firmware/integracoes/ar-condicionado",
  "firmware/integracoes/ar-descobrir",
  "firmware/integracoes/controle-universal",
  "firmware/integracoes/regua-tomadas",
  "firmware/integracoes/aquecedor-termostato",
  "firmware/integracoes/roteador-watchdog",
  "firmware/integracoes/sensor-porta",
  "firmware/integracoes/sensor-agua",
  "firmware/integracoes/cortina",
  "firmware/integracoes/medidor-casa",
  "firmware/integracoes/sensor-temperatura",
  "firmware/integracoes/sensor-presenca",
  "firmware/integracoes/tomada-medida",
  "firmware/integracoes/fechadura",
  "firmware/integracoes/camera",
  "firmware/diagnostico-fita",
  "firmware/diagnostico-rele",
  "firmware/luz-sinric",
  "firmware/luz-alexa",
];

/** A biblioteca compartilhada entra à parte: ela não é um sketch. */
const BIBLIOTECA = "firmware/integracoes/biblioteca/AlexaIotBase/src";

/**
 * Um arquivo entra se for código que a pessoa precisa ler. O `secrets.h` real
 * fica de fora por regra; o `.example` entra porque é ele que mostra quais
 * campos existem.
 */
function podeEntrar(nome) {
  if (nome === "secrets.h" || /^secrets-.*\.h$/.test(nome)) return false;
  return /\.(ino|h|cpp)$/.test(nome) || nome.endsWith(".h.example");
}

/**
 * Apaga o valor de qualquer define que pareça senha antes de empacotar.
 *
 * Alguns sketches trazem a senha da gravação pela rede e a do portal de
 * configuração no próprio arquivo — no repositório, que é privado, isso passa.
 * Aqui não: este texto vai para dentro de um bundle servido em endereço
 * público. A linha continua visível, para quem lê saber que ela existe e onde
 * mexer; o valor não vai junto.
 */
function redigir(codigo) {
  let redigido = false;
  const limpo = codigo.replace(
    /^(\s*#define\s+\w*(?:SENHA|PASS|SECRET|KEY|TOKEN|SSID)\w*\s+)"[^"]*"/gim,
    (_, prefixo) => {
      redigido = true;
      return `${prefixo}"<removido: veja o secrets.h>"`;
    },
  );
  return { codigo: limpo, redigido };
}

/**
 * O resumo sai do primeiro comentário de bloco do arquivo.
 *
 * Todo sketch daqui começa explicando o que é — então a documentação da tela
 * vem do próprio código, e não de uma lista paralela que alguém teria que
 * lembrar de atualizar.
 */
function resumoDe(codigo) {
  const bloco = codigo.match(/\/\*\*?([\s\S]*?)\*\//);
  if (!bloco) return "";
  const linhas = bloco[1]
    .split("\n")
    .map((l) => l.replace(/^\s*\*ic?\s?/, "").replace(/^\s*\*\s?/, "").trim())
    .filter(Boolean);
  return linhas[0] ?? "";
}

/** "luz-rgb" -> "Luz rgb" não serve; o nome bonito vem de uma tabela curta. */
const TITULOS = {
  "luz-rgb": "Fita endereçável",
  "luz-completo": "Relé com Alexa e MQTT",
  cafeteira: "Cafeteira",
  "uno-r4-wifi": "Relé no Arduino UNO R4 WiFi",
  "ar-condicionado": "Ar-condicionado por infravermelho",
  "ar-descobrir": "Descobrir o protocolo do ar",
  "controle-universal": "Controle universal de infravermelho",
  "regua-tomadas": "Régua de tomadas de quatro canais",
  "aquecedor-termostato": "Aquecedor com termostato",
  "roteador-watchdog": "Roteador que reinicia sozinho",
  "sensor-porta": "Sensor de porta e janela",
  "sensor-agua": "Sensor de vazamento de água",
  cortina: "Cortina motorizada",
  "medidor-casa": "Medidor de consumo da casa",
  "sensor-temperatura": "Sensor de temperatura",
  "sensor-presenca": "Sensor de presença",
  "tomada-medida": "Tomada com medição",
  fechadura: "Fechadura",
  camera: "Câmera ESP32-CAM",
  "diagnostico-fita": "Diagnóstico: achar o pino da fita",
  "diagnostico-rele": "Diagnóstico: achar o pino do relé",
  "luz-sinric": "Versão antiga: só Sinric",
  "luz-alexa": "Versão antiga: Alexa por rede local",
  src: "AlexaIotBase (biblioteca compartilhada)",
};

function lerPasta(pasta) {
  const absoluta = join(RAIZ, pasta);
  if (!existsSync(absoluta)) return null;

  const arquivos = readdirSync(absoluta)
    .filter((nome) => statSync(join(absoluta, nome)).isFile() && podeEntrar(nome))
    // O .ino primeiro: é o que a pessoa abriu a página para ver.
    .sort((a, b) => (a.endsWith(".ino") ? -1 : b.endsWith(".ino") ? 1 : a.localeCompare(b)))
    .map((nome) => {
      const bruto = readFileSync(join(absoluta, nome), "utf8");
      const { codigo, redigido } = redigir(bruto);
      return {
        nome,
        caminho: `${pasta}/${nome}`,
        linhas: codigo.split("\n").length,
        redigido,
        codigo,
      };
    });

  if (arquivos.length === 0) return null;

  const principal = arquivos.find((a) => a.nome.endsWith(".ino")) ?? arquivos[0];
  return {
    pasta,
    titulo: TITULOS[basename(pasta)] ?? basename(pasta),
    resumo: resumoDe(principal.codigo),
    arquivos,
  };
}

const grupos = [...PASTAS, BIBLIOTECA].map(lerPasta).filter(Boolean);

// Rede de segurança para o que a redação não pegou: nome de campo seguido de
// um literal em qualquer forma de atribuição. Os `.example` ficam fora porque
// eles são feitos de valores falsos — é o propósito deles — e disparar ali só
// ensinaria a ignorar o alarme.
//
// O `[^"\n]` no valor não é detalhe de sintaxe. Sem ele o casamento atravessa
// quebras de linha, e um cabeçalho HTTP escrito à mão vira alarme: em
// `cliente.print(F("apikey: "))` seguido de mais três linhas de código, o
// "valor" capturado era o código do meio. Chave de verdade não tem enter.
const CAMPO_SENSIVEL =
  /(ssid|senha|password|app_?secret|api_?key|token)\w*\s*[=:( ]\s*"([^"\n]{8,})"/gi;

/**
 * Um valor só conta como vazamento se não parecer molde.
 *
 * Sem isto o alarme dispara em `{{TOKEN}}` e em `NOME_DA_SUA_REDE`, e um alarme
 * que grita por nada é um alarme que se aprende a ignorar — que é exatamente o
 * jeito de deixar passar o vazamento de verdade.
 */
function pareceReal(valor) {
  if (valor.includes("{{") || valor.includes("<") || /x{4,}/i.test(valor)) return false;
  if (/^[A-Z0-9_]+$/.test(valor)) return false;
  return true;
}

const vazamento = grupos
  .flatMap((g) => g.arquivos)
  .filter((a) => !a.nome.endsWith(".example"))
  .find((a) => [...a.codigo.matchAll(CAMPO_SENSIVEL)].some((m) => pareceReal(m[2])));

if (vazamento) {
  console.error(`ABORTADO: ${vazamento.caminho} parece conter um segredo de verdade.`);
  process.exit(1);
}

const saida = `// GERADO por scripts/gerar-codigos.mjs — não edite à mão.
// Editou um sketch? Rode \`npm run codigos\` (ou o build) para esta cópia acompanhar.

export type ArquivoFirmware = {
  nome: string;
  caminho: string;
  linhas: number;
  /** Alguma senha foi apagada deste arquivo antes de empacotar. */
  redigido: boolean;
  codigo: string;
};

export type GrupoFirmware = {
  /** Caminho da pasta no repositório, e a chave usada para achar o grupo. */
  pasta: string;
  titulo: string;
  resumo: string;
  arquivos: ArquivoFirmware[];
};

export const CODIGOS_FIRMWARE: GrupoFirmware[] = ${JSON.stringify(grupos, null, 2)};

/** O grupo de uma pasta, ou undefined se o sketch ainda não existe. */
export function codigosDe(pasta: string): GrupoFirmware | undefined {
  return CODIGOS_FIRMWARE.find((g) => g.pasta === pasta);
}
`;

const destinos = ["web/src/lib/codigos-firmware.ts", "App/lib/codigos-firmware.ts"];
for (const destino of destinos) {
  writeFileSync(join(RAIZ, destino), saida);
}

const total = grupos.reduce((n, g) => n + g.arquivos.length, 0);
console.log(
  `${grupos.length} sketches, ${total} arquivos, ${Math.round(saida.length / 1024)} KB -> ${destinos.join(", ")}`,
);
