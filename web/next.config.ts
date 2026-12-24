import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    /**
     * O avatar vem do Storage do Supabase, que é outro domínio.
     *
     * O componente de imagem já usa `unoptimized`, e em tese isso dispensa a
     * liberação — mas a validação de domínio é de execução, não de compilação:
     * se ela pegasse, a página quebraria em produção com o build passando aqui.
     * Declarar custa uma linha e tira a dúvida.
     *
     * O caminho é restrito ao bucket dos avatares de propósito: liberar o
     * domínio inteiro deixaria o painel servir qualquer objeto do projeto.
     */
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/avatares/**",
      },
    ],
  },
};

export default nextConfig;
