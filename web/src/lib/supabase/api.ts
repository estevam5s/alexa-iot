import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Cliente autenticado para rotas de API, servindo os dois clientes do projeto.
 *
 * O painel web manda a sessão em cookie, tratada pelo @supabase/ssr. O app
 * mobile não tem cookies: ele manda o mesmo JWT no header Authorization. Nos
 * dois casos o cliente resultante roda sob RLS como o usuário logado, então as
 * policies continuam sendo a única fonte de permissão.
 */
export async function clienteAutenticado(request: Request): Promise<{
  supabase: SupabaseClient;
  userId: string | null;
}> {
  const cabecalho = request.headers.get("authorization") ?? "";
  const token = cabecalho.toLowerCase().startsWith("bearer ")
    ? cabecalho.slice(7).trim()
    : null;

  if (token) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );

    // getUser valida a assinatura do token no servidor do Supabase. Sem isso um
    // JWT forjado passaria pelas policies como se fosse legítimo.
    const {
      data: { user },
    } = await supabase.auth.getUser(token);

    return { supabase, userId: user?.id ?? null };
  }

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, userId: user?.id ?? null };
}
