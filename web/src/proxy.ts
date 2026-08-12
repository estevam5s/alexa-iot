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
    // Tudo, menos estáticos e imagens.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
