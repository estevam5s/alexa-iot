"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { criarClienteServidor } from "@/lib/supabase/server";
import { acharMolde } from "@/lib/catalogo-projetos";

export type EstadoContas = { erro?: string; ok?: string };

/**
 * Cliente com a chave de serviço.
 *
 * Criar usuário é operação de administração do Supabase: a chave anon não faz
 * isso, por desenho. A chave de serviço ignora RLS inteira, então ela vive
 * apenas aqui dentro, num arquivo `"use server"` — se ela aparecesse num
 * componente de cliente, iria para o bundle, e bundle é tão inspecionável
 * quanto um site.
 *
 * A checagem de quem pode chamar NÃO está nesta função: está em `exigirAdmin`,
 * que roda com a sessão do usuário e é o que a chave de serviço não substitui.
 */
function clienteDeServico() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return null;
  return createClient(url, chave, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * Confirma que quem chamou é administrador.
 *
 * Usa a sessão do usuário, e não a chave de serviço, porque é justamente o
 * `auth.uid()` da sessão que a função `eh_admin` do banco consulta. Chamar isso
 * com a chave de serviço devolveria falso — e, pior, a checagem passaria a não
 * significar nada.
 */
async function exigirAdmin() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "Sessão expirada. Entre de novo." };

  const { data: admin } = await supabase.rpc("eh_admin");
  if (!admin) return { erro: "Só administradores acessam esta página." };

  return { supabase, user };
}

/** Cria a conta e deixa a pessoa pronta para entrar. */
export async function criarConta(
  _anterior: EstadoContas,
  dados: FormData,
): Promise<EstadoContas> {
  const guarda = await exigirAdmin();
  if ("erro" in guarda) return { erro: guarda.erro };

  const email = String(dados.get("email") ?? "").trim().toLowerCase();
  const nome = String(dados.get("nome") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");

  if (!email.includes("@")) return { erro: "Informe um e-mail válido." };
  if (senha.length < 8) return { erro: "A senha precisa de pelo menos 8 caracteres." };

  const servico = clienteDeServico();
  if (!servico) return { erro: "Falta SUPABASE_SERVICE_ROLE_KEY no servidor." };

  const { error } = await servico.auth.admin.createUser({
    email,
    password: senha,
    // Confirmado na criação: quem cria é o administrador, e mandar a pessoa
    // procurar um e-mail de confirmação para uma conta que ela não pediu é
    // atrito sem ganho de segurança nenhum.
    email_confirm: true,
    user_metadata: { nome: nome || email.split("@")[0] },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already"))
      return { erro: `Já existe uma conta com ${email}.` };
    return { erro: error.message };
  }

  revalidatePath("/contas");
  return { ok: `Conta ${email} criada. Agora escolha os projetos para enviar.` };
}

/**
 * Cria, na conta escolhida, um dispositivo para cada projeto marcado.
 *
 * Um por um em vez de um lote só: a função do banco pula em silêncio o projeto
 * que a conta já tem, e parar tudo no primeiro repetido faria os outros doze
 * não chegarem por causa de um clique duplo.
 */
export async function enviarProjetos(
  _anterior: EstadoContas,
  dados: FormData,
): Promise<EstadoContas> {
  const guarda = await exigirAdmin();
  if ("erro" in guarda) return { erro: guarda.erro };
  const { supabase } = guarda;

  const conta = String(dados.get("conta") ?? "");
  const escolhidos = dados.getAll("projeto").map(String);

  if (!conta) return { erro: "Escolha a conta." };
  if (escolhidos.length === 0) return { erro: "Marque ao menos um projeto." };

  let criados = 0;
  let jaTinha = 0;
  const falhas: string[] = [];

  for (const slug of escolhidos) {
    const molde = acharMolde(slug);
    if (!molde) {
      falhas.push(slug);
      continue;
    }

    const { data, error } = await supabase.rpc("enviar_projeto", {
      p_user_id: conta,
      p_projeto: molde.slug,
      p_nome: molde.nome,
      p_saida: molde.saida,
      p_carga: molde.carga,
      p_gpio: molde.gpio_saida,
      p_num_leds: molde.num_leds ?? 60,
      p_chip: molde.chip_fita ?? "ws2812b",
    });

    if (error) falhas.push(`${molde.nome} (${error.message})`);
    else if (data) criados++;
    else jaTinha++;
  }

  revalidatePath("/contas");

  if (criados === 0 && falhas.length > 0) {
    return { erro: `Nenhum projeto foi enviado: ${falhas.join("; ")}` };
  }

  const partes = [
    criados > 0 && `${criados} ${criados === 1 ? "projeto enviado" : "projetos enviados"}`,
    jaTinha > 0 && `${jaTinha} a conta já tinha`,
    falhas.length > 0 && `${falhas.length} falhou: ${falhas.join("; ")}`,
  ].filter(Boolean);

  return { ok: partes.join(", ") + "." };
}

/** Tira um projeto da conta, apagando o dispositivo junto. */
export async function desfazerEnvio(
  _anterior: EstadoContas,
  dados: FormData,
): Promise<EstadoContas> {
  const guarda = await exigirAdmin();
  if ("erro" in guarda) return { erro: guarda.erro };

  const conta = String(dados.get("conta") ?? "");
  const projeto = String(dados.get("projeto") ?? "");
  if (!conta || !projeto) return { erro: "Faltou a conta ou o projeto." };

  const { error } = await guarda.supabase.rpc("desfazer_envio", {
    p_user_id: conta,
    p_projeto: projeto,
  });

  if (error) return { erro: error.message };

  revalidatePath("/contas");
  return { ok: `${acharMolde(projeto)?.nome ?? projeto} removido da conta.` };
}
