/**
 * `next/navigation` sobre o React Router.
 *
 * Os componentes compartilhados usam três coisas: saber o caminho atual para
 * marcar o item ativo do menu, empurrar uma rota nova e ler a query string.
 * É só isso que precisa existir aqui.
 */

import {
  useLocation,
  useNavigate,
  useSearchParams as useSearchParamsRoteador,
} from "react-router-dom";

export function usePathname(): string {
  return useLocation().pathname;
}

export function useSearchParams(): URLSearchParams {
  const [parametros] = useSearchParamsRoteador();
  return parametros;
}

/** O Next aceita um segundo argumento; aqui ele não muda nada e é ignorado. */
type Opcoes = { scroll?: boolean };

type Roteador = {
  push: (href: string, opcoes?: Opcoes) => void;
  replace: (href: string, opcoes?: Opcoes) => void;
  back: () => void;
  forward: () => void;
  /**
   * No Next isto revalida o que o servidor renderizou. Aqui os dados vêm de
   * assinaturas do Supabase, que já se atualizam sozinhas, então recarregar a
   * janela inteira seria uma piora: acabaria com o estado da tela.
   */
  refresh: () => void;
  prefetch: () => void;
};

export function useRouter(): Roteador {
  const navegar = useNavigate();

  return {
    push: (href) => navegar(href),
    replace: (href) => navegar(href, { replace: true }),
    back: () => navegar(-1),
    forward: () => navegar(1),
    refresh: () => {},
    prefetch: () => {},
  };
}

/** Usado por páginas de servidor; numa janela só, virar 404 é o equivalente. */
export function notFound(): never {
  throw new Error("rota não encontrada");
}

export function redirect(href: string): never {
  window.location.hash = `#${href}`;
  throw new Error(`redirecionando para ${href}`);
}
