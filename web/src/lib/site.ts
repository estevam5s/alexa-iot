/**
 * O conteúdo do site público, e só o que é verdade.
 *
 * A landing veio de um modelo de SaaS que trazia depoimentos de clientes
 * inventados, uma parede de logos de empresas que não existem e "99,99% de
 * disponibilidade". Isso não é exagero de marketing: é afirmação falsa, e num
 * projeto cuja regra interna é "compila" e "funciona" são coisas diferentes,
 * publicar aquilo destruiria o único ativo que ele tem.
 *
 * O que substituiu é mais interessante e é auditável: os números saem dos
 * módulos que os geram, e as histórias saem do AGENTS.md.
 */

import { CATALOGO } from "@/lib/catalogo-projetos";
import { CODIGOS_FIRMWARE } from "@/lib/codigos-firmware";
import { ARQUITETURAS_COMPILADAS, PLATAFORMAS_COM_REDE } from "@/lib/plataformas";
import { INTEGRACOES, VERSAO } from "@/lib/projeto";

/**
 * Os números da capa.
 *
 * Contados, não escritos: `CODIGOS_FIRMWARE` é gerado a partir da pasta
 * `firmware/`, e `INTEGRACOES` é o catálogo que a rota `/integracoes` desenha.
 * Se alguém acrescentar um sketch, o número na capa sobe sozinho — e, mais
 * importante, ele não pode subir sem que o sketch exista.
 */
export const NUMEROS = [
  {
    valor: String(CODIGOS_FIRMWARE.length),
    rotulo: "sketches de firmware",
    // A nota dizia "todos compilando para o ESP32", e ficou falsa no dia em que
    // o primeiro binário saiu para outra arquitetura. Contar em vez de escrever
    // é o que impede a frase de envelhecer de novo.
    nota: `binário gerado para ${ARQUITETURAS_COMPILADAS.length} arquiteturas`,
  },
  {
    valor: String(INTEGRACOES.filter((i) => i.gravar).length),
    rotulo: "aparelhos com código pronto",
    nota: "gravável por um comando",
  },
  { valor: "3", rotulo: "plataformas", nota: "painel, celular e computador" },
  {
    valor: String(PLATAFORMAS_COM_REDE.length),
    rotulo: "famílias de placa",
    nota: "com o selo de quem já rodou",
  },
  { valor: `v${VERSAO}`, rotulo: "versão no ar", nota: "publicada na Vercel" },
];

/**
 * O que o projeto faz de verdade, com a distinção que ele leva a sério.
 *
 * `montado` é o que já foi ligado no fio. `codigo` é o que compila e nunca
 * rodou em placa. A rota `/integracoes` tem essa mesma distinção em selo
 * visual, e ela existe porque código que compila não é código testado.
 */
export const ESTADO_HONESTO = {
  montados: CATALOGO.filter((p) => p.familia === "produto").length,
  comCodigo: CATALOGO.filter((p) => p.familia === "integracao").length,
};

/**
 * As armadilhas que custaram caro.
 *
 * Entrou no lugar dos depoimentos. É o que um projeto de engenharia tem de
 * verdadeiro para contar, e cada uma destas está registrada no AGENTS.md com o
 * comando que a comprova.
 */
export const APRENDIZADOS = [
  {
    titulo: "A fita apagada, e o firmware achando que escreveu",
    texto:
      "Da FastLED 3.9 em diante, a biblioteca decide se pode usar a RMT do ESP32 por uma macro que só nasceu no ESP-IDF 5. No core 2.0.17 ela não existe — e num #if, macro que não existe vale zero. A FastLED concluía que a placa não tinha RMT e caía num controlador que gera os pulsos batendo o pino em software, que o Wi-Fi interrompe. O único sinal era uma linha de aviso no boot.",
    licao: "Versão presa é decisão, não preguiça.",
  },
  {
    titulo: "Catorze aparelhos com a telemetria recusada em silêncio",
    texto:
      "A função do banco foi escrita para a fita: os parâmetros dela são cor, brilho e efeito. O PostgREST resolve função pelo conjunto exato de nomes, então um sensor de temperatura mandando o que ele mede levava 404 — sem erro visível em lugar nenhum. Só apareceu quando o primeiro deles rodou em placa de verdade.",
    licao: "Aparelho novo não muda assinatura de função.",
  },
  {
    titulo: "Duas causas empilhadas, e achar uma só não resolve",
    texto:
      "A fita não acendia por duas razões ao mesmo tempo: o controlador original disputava a linha de dado — dois mestres, e o de 12 V ganha do de 3,3 V — e o seletor de cor do painel mandava uma enxurrada de comandos, o que fazia a fita parecer desobediente quando estava obedecendo rápido demais.",
    licao: "Uma causa de cada vez, até a última.",
  },
  {
    titulo: "Compilar não é executar",
    texto:
      "Uma função exportada de um módulo de cliente, chamada no servidor, passa no compilador e no build — e devolve 500 na primeira vez que alguém abre a página. O tipo estava certo; o lado da fronteira, não.",
    licao: "Abra a página antes de dizer que terminou.",
  },
];

/** A pilha, que é verificável abrindo o repositório. */
export const PILHA = [
  { nome: "ESP32", detalhe: "Freenove WROOM, core 2.0.17" },
  { nome: "Arduino UNO R4 WiFi", detalhe: "Renesas RA4M1, core 1.6.0" },
  { nome: "Next.js 16", detalhe: "painel e API" },
  { nome: "Supabase", detalhe: "Postgres 17, RLS e Realtime" },
  { nome: "Mosquitto", detalhe: "broker MQTT em VPS própria" },
  { nome: "Sinric Pro", detalhe: "ponte com a Alexa" },
  { nome: "Expo SDK 54", detalhe: "aplicativo de celular" },
  { nome: "Tauri 2", detalhe: "aplicativo de computador" },
  { nome: "FastLED 3.7.8", detalhe: "presa de propósito" },
];
