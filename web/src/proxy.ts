import type { NextRequest } from "next/server";
import { atualizarSessao } from "@/lib/supabase/sessao";

/**
 * Roda antes de cada requisição: renova o cookie de sessão do Supabase e
 * barra quem não está logado nas rotas do painel.
 *
 * No Next 16 esta convenção se chama proxy; era o antigo middleware.
 */
export default async function proxy(request: NextRequest) {
  return atualizarSessao(request);
}

export const config = {
  matcher: [
    // Tudo, menos estáticos, imagens e os arquivos de download.
    //
    // Os modelos de impressão 3D entram nesta lista porque conferir sessão
    // para entregar um arquivo estático é trabalho à toa — e porque assim o
    // link continua valendo se alguém mandar para a pessoa que tem a
    // impressora.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|stl|scad|apk)$).*)",
  ],
};
