import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Cliente com a sessão do usuário logado. Respeita RLS. */
export async function criarClienteServidor() {
  const jar = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return jar.getAll();
        },
        setAll(lista) {
          try {
            lista.forEach(({ name, value, options }) => jar.set(name, value, options));
          } catch {
            // Chamado de dentro de um Server Component: o middleware já cuida
            // de renovar a sessão, então dá para ignorar.
          }
        },
      },
    },
  );
}

/**
 * Cliente administrativo, ignora RLS. Só para o que o usuário logado não pode
 * fazer sozinho, como ler o device_token para montar o comando MQTT.
 * Nunca importe este arquivo em um componente client.
 */
export function criarClienteAdmin() {
  const { createClient } = require("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
