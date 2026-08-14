/**
 * `next/dynamic` sobre `React.lazy`.
 *
 * Quem usa isto é a maquete 3D: o Three.js pesa e só faz sentido carregar na
 * tela de ligação. `ssr: false` não significa nada aqui — não existe servidor
 * nesta janela —, mas continua sendo aceito para o componente compartilhado não
 * precisar saber onde está rodando.
 */

import { lazy, Suspense, type ComponentType, type ReactNode } from "react";

type Opcoes = {
  ssr?: boolean;
  loading?: () => ReactNode;
};

type Importador<P> = () => Promise<{ default: ComponentType<P> }>;

export default function dynamic<P extends object>(
  importar: Importador<P>,
  opcoes: Opcoes = {},
): ComponentType<P> {
  const Preguicoso = lazy(importar);
  const Enquanto = opcoes.loading;

  return function Dinamico(props: P) {
    return (
      <Suspense fallback={Enquanto ? <>{Enquanto()}</> : null}>
        <Preguicoso {...props} />
      </Suspense>
    );
  };
}
