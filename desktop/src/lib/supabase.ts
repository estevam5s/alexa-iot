/**
 * Cliente do Supabase para a janela do aplicativo.
 *
 * Este arquivo substitui `web/src/lib/supabase/client.ts` através de um apelido
 * no Vite, então ele precisa exportar o mesmo nome: os componentes vindos do
 * painel chamam `criarClienteNavegador()` sem saber onde estão rodando.
 *
 * A diferença é como a sessão viaja. O painel usa `@supabase/ssr`, que guarda o
 * token num cookie que o servidor do Next também lê. Aqui não existe servidor
 * nem cookie compartilhado: a sessão fica no armazenamento local da webview e
 * vai para a API no cabeçalho Authorization, exatamente como o aplicativo de
 * celular já faz.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anon) {
  throw new Error(
    "Faltam VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY. Copie desktop/.env.example para .env e preencha.",
  );
}

/**
 * Uma instância só para a janela inteira.
 *
 * Criar um cliente por componente multiplicaria as conexões de tempo real e
 * traria de volta o erro de canal duplicado que já apareceu no aplicativo de
 * celular: o Supabase reaproveita um canal de mesmo nome e proíbe registrar
 * callbacks depois do subscribe.
 */
export const supabase: SupabaseClient = createClient(url, anon, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // A janela nunca recebe redirecionamento de OAuth pela URL, então procurar
    // sessão ali seria trabalho à toa.
    detectSessionInUrl: false,
    storageKey: "alexaiot-desktop",
  },
  realtime: { params: { eventsPerSecond: 10 } },
});

/** Nome que os componentes compartilhados esperam encontrar. */
export function criarClienteNavegador(): SupabaseClient {
  return supabase;
}

/** Endereço do painel em produção, que é quem publica no broker. */
export const BASE_API =
  (import.meta.env.VITE_API_URL as string | undefined) ?? "https://iot-fita-led.vercel.app";
