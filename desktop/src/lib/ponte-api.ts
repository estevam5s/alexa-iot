/**
 * Ponte entre o `fetch` relativo do painel e a API em produção.
 *
 * Componentes como `controle.tsx` chamam `fetch("/api/comando")`. No painel
 * isso resolve sozinho: mesma origem, sessão em cookie. Na janela do aplicativo
 * a origem é um protocolo interno do Tauri, e cookie não existe.
 *
 * Em vez de bifurcar esses componentes — o que criaria duas versões do mesmo
 * botão para manter —, a janela substitui o `fetch` uma vez, no arranque:
 * caminho começando em `/api/` ganha o endereço de produção e o token da sessão
 * atual no cabeçalho.
 *
 * Vale notar por que a chamada continua passando pelo servidor em vez de ir
 * direto ao broker: a senha do MQTT ficaria dentro do executável, e executável
 * é tão inspecionável quanto um bundle de página. O modelo é o mesmo do painel
 * e do celular, e está descrito em Documentação.
 */

import { BASE_API, supabase } from "./supabase";

let instalada = false;

export function instalarPonteApi() {
  if (instalada) return;
  instalada = true;

  const original = window.fetch.bind(window);

  window.fetch = async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const alvo =
      typeof entrada === "string"
        ? entrada
        : entrada instanceof URL
          ? entrada.toString()
          : entrada.url;

    if (!alvo.startsWith("/api/")) return original(entrada, init);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const cabecalhos = new Headers(init?.headers);
    if (session) cabecalhos.set("Authorization", `Bearer ${session.access_token}`);
    if (!cabecalhos.has("Content-Type")) cabecalhos.set("Content-Type", "application/json");

    return original(`${BASE_API}${alvo}`, { ...init, headers: cabecalhos });
  };
}

/** Chamada direta, para o código do desktop que não veio do painel. */
export async function chamarApi<T = unknown>(caminho: string, corpo: unknown): Promise<T> {
  const resposta = await fetch(caminho, { method: "POST", body: JSON.stringify(corpo) });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error((dados as { erro?: string }).erro ?? `HTTP ${resposta.status}`);
  return dados as T;
}
