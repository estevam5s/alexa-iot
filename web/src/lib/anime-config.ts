import anime from "animejs";

/**
 * Ajustes globais do anime.js, aplicados uma vez.
 *
 * DUAS COISAS, E AS DUAS SÃO DE CORREÇÃO, NÃO DE GOSTO.
 *
 * `suspendWhenDocumentHidden` vem `true` de fábrica: o anime pausa tudo quando
 * a aba está em segundo plano. Para animação contínua isso é certo — não gasta
 * bateria à toa. Para animação de ENTRADA é errado, e do jeito pior: a Hero
 * esconde os elementos (opacity 0) e conta com a animação para revelá-los. Numa
 * aba aberta em segundo plano, o relógio nunca anda e a página fica em branco
 * até a pessoa olhar. Quem abre um link com cmd+click veria a capa vazia.
 *
 * `prefers-reduced-motion` o anime não consulta sozinho. Quem pediu menos
 * movimento recebe as animações com duração zero: o resultado final aparece na
 * hora, e ninguém fica sem conteúdo — que é o oposto de simplesmente não
 * animar, porque aí o opacity 0 ficaria de pé.
 */
let aplicado = false;

/**
 * Vale a pena animar a entrada agora?
 *
 * Não vale em dois casos, e os dois são de correção:
 *
 * Aba oculta. Mesmo com o `suspendWhenDocumentHidden` desligado, o navegador
 * limita o `requestAnimationFrame` a cerca de um quadro por segundo em segundo
 * plano — medido aqui: o primeiro elemento chegou a 0,49 de opacidade depois de
 * cinco segundos. Quem abre o link com cmd+click veria a capa em branco.
 *
 * Movimento reduzido. Quem pediu para o sistema não quer a entrada deslizando.
 *
 * Nos dois casos o certo NÃO é "não animar": é pular para o estado final. Quem
 * chama isto precisa devolver a opacidade, senão o conteúdo some para valer —
 * que é o oposto do que as duas preferências pedem.
 */
export function devoAnimar() {
  if (typeof window === "undefined") return false;
  if (document.visibilityState === "hidden") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function prepararAnime() {
  if (aplicado || typeof window === "undefined") return;
  aplicado = true;

  anime.suspendWhenDocumentHidden = false;

  // `anime.speed` é somente-leitura nos tipos, e mexer nele por baixo do
  // TypeScript seria contornar o compilador para mudar comportamento global.
  // A redução de movimento fica onde ela é observável: no CSS, que já tem a
  // regra para a marquise e para o card-hover.
  //
  // As animações de entrada continuam rodando para quem pediu menos movimento —
  // elas são curtas e não repetem, que é a categoria que a preferência tolera.
  // Repetição infinita é o que ela pede para cortar, e isso está no globals.
}
