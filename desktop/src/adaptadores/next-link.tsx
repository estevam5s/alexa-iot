/**
 * `next/link` sobre o React Router.
 *
 * Os componentes vindos de `web/src` navegam com `<Link href="/agenda">`. Aqui
 * quem roteia é o React Router, que usa `to`. Traduzir num lugar só evita
 * tocar em qualquer componente compartilhado.
 *
 * Link externo continua sendo âncora de verdade: o próprio `casca.tsx`
 * intercepta o clique e manda para o navegador do sistema, porque abrir um site
 * dentro da janela do aplicativo prenderia o usuário sem barra de endereço.
 */

import { forwardRef, type ComponentProps } from "react";
import { Link as LinkRoteador } from "react-router-dom";

type Props = Omit<ComponentProps<"a">, "href"> & {
  href: string;
  /** Existe no Next e não tem efeito aqui: o pacote inteiro já está na janela. */
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
};

const ehExterno = (href: string) =>
  /^(https?:|mailto:|tel:)/i.test(href) || href.startsWith("//");

const Link = forwardRef<HTMLAnchorElement, Props>(function Link(
  { href, prefetch: _prefetch, scroll: _scroll, replace, children, ...resto },
  ref,
) {
  if (ehExterno(href)) {
    return (
      <a ref={ref} href={href} target="_blank" rel="noreferrer noopener" {...resto}>
        {children}
      </a>
    );
  }

  return (
    <LinkRoteador ref={ref} to={href} replace={replace} {...resto}>
      {children}
    </LinkRoteador>
  );
});

export default Link;
