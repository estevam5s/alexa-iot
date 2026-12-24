import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, anon, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // O app não recebe redirect de OAuth por URL, então detectar sessão na URL
    // só causaria trabalho à toa.
    detectSessionInUrl: false,
  },
});

/**
 * O refresh automático usa timer, e o sistema congela timers com o app em
 * segundo plano. Sem isto, voltar ao app depois de horas traz um token vencido
 * e a primeira consulta falha.
 */
AppState.addEventListener("change", (estado) => {
  if (estado === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

/** Chama a API do painel com o JWT da sessão atual. */
export async function chamarApi(caminho: string, corpo: unknown) {
  const base = process.env.EXPO_PUBLIC_API_URL;
  if (!base) throw new Error("EXPO_PUBLIC_API_URL não configurada");

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) throw new Error("sessão expirada");

  const resposta = await fetch(`${base}${caminho}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(corpo),
  });

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(dados.erro ?? `HTTP ${resposta.status}`);
  return dados;
}
