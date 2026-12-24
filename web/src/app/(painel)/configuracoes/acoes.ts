"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function trocarSaida(dispositivoId: string, saida: "rele" | "ws2812") {
  if (saida !== "rele" && saida !== "ws2812") {
    return { erro: "tipo de saída inválido" };
  }

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "sessão expirada" };

  // O update passa pela RLS, então isto também garante que o device é do usuário.
  const { error } = await supabase
    .from("devices")
    .update({ saida })
    .eq("id", dispositivoId);

  if (error) return { erro: error.message };

  await supabase.from("events").insert({
    device_id: dispositivoId,
    user_id: user.id,
    tipo: "sistema",
    mensagem:
      saida === "ws2812"
        ? "Saída trocada para fita WS2812B. Controles de cor liberados."
        : "Saída trocada para relé. Controles de cor escondidos.",
  });

  revalidatePath("/configuracoes");
  revalidatePath("/painel");
  revalidatePath("/hardware");
  return { ok: true };
}

export type EstadoSinric = { erro?: string; ok?: string };

/**
 * Salva as credenciais do Sinric Pro.
 *
 * App Key e App Secret pertencem à conta, não ao aparelho: ao trocar de conta,
 * todos os dispositivos precisam das mesmas chaves. Por isso existe a opção de
 * aplicar em todos. O Device ID continua individual e nunca é copiado.
 */
export async function salvarSinric(
  _anterior: EstadoSinric,
  dados: FormData,
): Promise<EstadoSinric> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "Sessão expirada. Entre de novo." };

  const id = String(dados.get("dispositivo_id") ?? "");
  if (!id) return { erro: "Aparelho não informado." };

  const appKey = String(dados.get("app_key") ?? "").trim();
  const appSecret = String(dados.get("app_secret") ?? "").trim();
  const deviceId = String(dados.get("device_id") ?? "").trim();
  const todos = String(dados.get("aplicar_todos") ?? "") === "1";

  // O Sinric usa ObjectId de 24 caracteres hexadecimais. Avisar aqui evita
  // descobrir o erro só quando a Alexa não responder.
  if (deviceId && !/^[0-9a-fA-F]{24}$/.test(deviceId)) {
    return { erro: "O Device ID tem 24 caracteres hexadecimais. Confira o valor colado." };
  }
  if (appKey && !/^[0-9a-fA-F-]{30,}$/.test(appKey)) {
    return { erro: "A App Key não parece válida. Ela tem o formato de um UUID." };
  }

  const campos: Record<string, unknown> = { sinric_device_id: deviceId || null };
  if (appKey) campos.sinric_app_key = appKey;
  // Em branco significa manter: o formulário nunca recebe o segredo de volta.
  if (appSecret) campos.sinric_app_secret = appSecret;

  const { error } = await supabase.from("devices").update(campos).eq("id", id);
  if (error) return { erro: error.message };

  let alcancados = 1;
  if (todos && (appKey || appSecret)) {
    const daConta: Record<string, unknown> = {};
    if (appKey) daConta.sinric_app_key = appKey;
    if (appSecret) daConta.sinric_app_secret = appSecret;

    const { count } = await supabase
      .from("devices")
      .update(daConta, { count: "exact" })
      .neq("id", id);
    alcancados += count ?? 0;
  }

  await supabase.from("events").insert({
    device_id: id,
    user_id: user.id,
    tipo: "sistema",
    mensagem: "Credenciais do Sinric Pro atualizadas pelo painel.",
  });

  revalidatePath("/configuracoes");
  revalidatePath("/dispositivos");
  revalidatePath("/alexa");

  return {
    ok:
      alcancados > 1
        ? `Credenciais salvas em ${alcancados} aparelhos. Cada placa aplica em até um minuto.`
        : "Credenciais salvas. A placa aplica em até um minuto, sem precisar de cabo.",
  };
}

/**
 * Grava nome e endereço da foto no perfil.
 *
 * A imagem em si já foi para o Storage pelo navegador; aqui só entra a URL. O
 * update passa pela RLS de `profiles`, que é por dono — então não há como
 * escrever no perfil de outro nem passando outro id, porque id nenhum é aceito
 * daqui: o alvo é sempre o usuário da sessão.
 */
export async function salvarPerfil({
  nome,
  avatar_url,
}: {
  nome: string;
  avatar_url: string | null;
}) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "sessão expirada" };

  const limpo = nome.trim().slice(0, 80);
  if (limpo.length > 0 && limpo.length < 2) {
    return { erro: "O nome precisa ter pelo menos duas letras." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      nome: limpo || null,
      avatar_url,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) return { erro: error.message };

  // "layout", e não a página: o avatar aparece na barra lateral, que é montada
  // no layout do painel. Revalidar só a página deixava a foto nova na tela de
  // ajustes e a antiga no canto, até um recarregamento completo.
  revalidatePath("/", "layout");
  return { ok: true };
}
