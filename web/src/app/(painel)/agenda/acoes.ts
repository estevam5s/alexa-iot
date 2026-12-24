"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoAgenda = { erro?: string; ok?: string };

const DIAS_VALIDOS = [0, 1, 2, 3, 4, 5, 6];

export async function criarAgendamento(
  _anterior: EstadoAgenda,
  dados: FormData,
): Promise<EstadoAgenda> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "sessão expirada" };

  const nome = String(dados.get("nome") ?? "").trim();
  const acao = String(dados.get("acao") ?? "");
  const horario = String(dados.get("horario") ?? "");
  const dispositivoId = String(dados.get("dispositivo_id") ?? "");

  const dias = DIAS_VALIDOS.filter((d) => dados.get(`dia-${d}`) === "on");

  if (!nome) return { erro: "Dê um nome para o agendamento." };
  if (!horario) return { erro: "Escolha um horário." };
  if (dias.length === 0) return { erro: "Escolha pelo menos um dia da semana." };
  if (acao !== "ligar" && acao !== "desligar") return { erro: "Ação inválida." };

  const cor = String(dados.get("cor") ?? "").trim() || null;
  const brilhoBruto = String(dados.get("brilho") ?? "").trim();
  const brilho = brilhoBruto ? Number(brilhoBruto) : null;
  const efeito = String(dados.get("efeito") ?? "").trim() || null;

  if (brilho != null && (Number.isNaN(brilho) || brilho < 0 || brilho > 100)) {
    return { erro: "O brilho precisa estar entre 0 e 100." };
  }

  const { error } = await supabase.from("schedules").insert({
    device_id: dispositivoId,
    user_id: user.id,
    nome,
    acao,
    horario,
    dias,
    // Cor, brilho e efeito só fazem sentido quando o agendamento liga a fita.
    // O efeito ficava de fora, embora a coluna exista desde a migração 09: dava
    // para salvar uma cena em arco-íris e não dava para agendar a mesma coisa.
    cor_hex: acao === "ligar" ? cor : null,
    brilho: acao === "ligar" ? brilho : null,
    efeito: acao === "ligar" ? efeito : null,
  });

  if (error) return { erro: error.message };

  revalidatePath("/agenda");
  return { ok: `"${nome}" agendado para ${horario}.` };
}

export async function alternarAgendamento(id: string, ativo: boolean) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("schedules").update({ ativo }).eq("id", id);
  if (error) return { erro: error.message };
  revalidatePath("/agenda");
  return { ok: true };
}

export async function apagarAgendamento(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("schedules").delete().eq("id", id);
  if (error) return { erro: error.message };
  revalidatePath("/agenda");
  return { ok: true };
}

// ------------------------------- cenas ------------------------------------

export async function criarCena(_anterior: EstadoAgenda, dados: FormData): Promise<EstadoAgenda> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "sessão expirada" };

  const nome = String(dados.get("nome") ?? "").trim();
  if (!nome) return { erro: "Dê um nome para a cena." };

  const { error } = await supabase.from("scenes").insert({
    device_id: String(dados.get("dispositivo_id") ?? ""),
    user_id: user.id,
    nome,
    ligado: dados.get("ligado") === "on",
    cor_hex: String(dados.get("cor") ?? "#FFB74D"),
    brilho: Number(dados.get("brilho") ?? 80),
    efeito: String(dados.get("efeito") ?? "solido"),
  });

  if (error) return { erro: error.message };

  revalidatePath("/agenda");
  return { ok: `Cena "${nome}" criada.` };
}

export async function apagarCena(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("scenes").delete().eq("id", id);
  if (error) return { erro: error.message };
  revalidatePath("/agenda");
  return { ok: true };
}
