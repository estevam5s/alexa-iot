"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoForm = { erro?: string; aviso?: string };

function traduzir(mensagem: string) {
  const mapa: Record<string, string> = {
    "Invalid login credentials": "E-mail ou senha incorretos.",
    "Email not confirmed": "Confirme o e-mail antes de entrar.",
    "User already registered": "Já existe uma conta com esse e-mail.",
    "Password should be at least 6 characters":
      "A senha precisa ter pelo menos 6 caracteres.",
    "Unable to validate email address: invalid format": "E-mail inválido.",
  };
  return mapa[mensagem] ?? mensagem;
}

export async function entrar(_anterior: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  const proximo = String(dados.get("proximo") ?? "/painel");

  if (!email || !senha) return { erro: "Preencha e-mail e senha." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });

  if (error) return { erro: traduzir(error.message) };

  revalidatePath("/", "layout");
  redirect(proximo.startsWith("/") ? proximo : "/painel");
}

export async function cadastrar(_anterior: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const nome = String(dados.get("nome") ?? "").trim();
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  const confirmacao = String(dados.get("confirmacao") ?? "");

  if (!nome) return { erro: "Informe seu nome." };
  if (senha.length < 8) return { erro: "Use uma senha de pelo menos 8 caracteres." };
  if (senha !== confirmacao) return { erro: "As senhas não conferem." };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: { nome } },
  });

  if (error) return { erro: traduzir(error.message) };

  // Sem sessão significa que o projeto exige confirmação por e-mail.
  if (!data.session) {
    return { aviso: `Conta criada. Confirme o e-mail enviado para ${email} para entrar.` };
  }

  revalidatePath("/", "layout");
  redirect("/painel");
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/entrar");
}
