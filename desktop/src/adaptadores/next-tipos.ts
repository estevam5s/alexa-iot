/**
 * O que sobra do `next` depois que o resto virou adaptador.
 *
 * Duas telas são o arquivo do painel importado direto — Documentação e
 * Integrações. Elas declaram `export const metadata: Metadata`, que no Next
 * define o título da aba. O import é só de tipo, então some na compilação e
 * nada disso chega a rodar aqui; mas o TypeScript ainda precisa saber o que é
 * `Metadata`, e instalar o Next inteiro para isso seria trocar uma dependência
 * de 200 MB por uma declaração de três linhas.
 */

export type Metadata = {
  title?: string | { default?: string; template?: string; absolute?: string };
  description?: string;
  [chave: string]: unknown;
};
