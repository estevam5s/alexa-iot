/**
 * A casca do site público.
 *
 * O único trabalho dela é marcar `data-tema="site"`. O `globals.css` observa
 * essa marca com `:has()` e põe o corpo inteiro em branco — inclusive a barra
 * de rolagem e a área de repique, que um invólucro colorido não alcança.
 *
 * Navbar e rodapé NÃO vêm daqui: cada página do site já traz os seus, como no
 * projeto de origem. Movê-los para cá mudaria a ordem em que aparecem no HTML
 * e é justamente o tipo de "melhoria" que faz o resultado deixar de ser
 * idêntico ao que se pediu para copiar.
 */
export default function LayoutSite({ children }: { children: React.ReactNode }) {
  return <div data-tema="site">{children}</div>;
}
