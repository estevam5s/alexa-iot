"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FITAS, acharFita } from "@/lib/fitas";

export type EstadoForm = { erro?: string; ok?: string };

function gerarSlug(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

/** Campos comuns entre criar e editar. Vazio vira null, não string vazia. */
function lerCampos(dados: FormData) {
  const texto = (chave: string) => {
    const v = String(dados.get(chave) ?? "").trim();
    return v === "" ? null : v;
  };
  const numero = (chave: string, padrao: number) => {
    const v = String(dados.get(chave) ?? "").trim();
    const n = Number(v);
    return v === "" || Number.isNaN(n) ? padrao : n;
  };

  return {
    nome: texto("nome"),
    descricao: texto("descricao"),
    placa: texto("placa") ?? "ESP32 Freenove WROOM",
    local: texto("local"),
    observacoes: texto("observacoes"),
    saida: (String(dados.get("saida") ?? "rele") === "ws2812" ? "ws2812" : "rele") as
      | "rele"
      | "ws2812",
    gpio_saida: numero("gpio_saida", 26),
    chip_fita: texto("chip_fita") ?? "ws2812b",
    leds_por_metro: numero("leds_por_metro", 60),
    metros_fita: Number(numero("metros_fita", 1).toFixed(2)),
    // Só as fitas com relógio usam o segundo pino; nas outras a coluna fica nula.
    gpio_relogio: (() => {
      const v = texto("gpio_relogio");
      return v === null ? null : Number(v);
    })(),
    rele_ativo_baixo: dados.get("rele_ativo_baixo") === "on",
    num_leds: numero("num_leds", 60),
    wifi_ssid: texto("wifi_ssid"),
    wifi_senha: texto("wifi_senha"),
    sinric_device_id: texto("sinric_device_id"),
    sinric_app_key: texto("sinric_app_key"),
    sinric_app_secret: texto("sinric_app_secret"),
    mqtt_host: texto("mqtt_host") ?? "213.199.54.69",
    mqtt_porta: numero("mqtt_porta", 1883),
    mqtt_usuario: texto("mqtt_usuario"),
    mqtt_senha: texto("mqtt_senha"),
  };
}

function validar(c: ReturnType<typeof lerCampos>): string | null {
  if (!c.nome || c.nome.length < 2) return "Dê um nome com pelo menos 2 caracteres.";
  if (c.gpio_saida < 0 || c.gpio_saida > 39) return "O GPIO precisa estar entre 0 e 39.";
  // Estes pinos existem, mas travam o boot ou pertencem à memória flash.
  if ([6, 7, 8, 9, 10, 11].includes(c.gpio_saida))
    return "Os GPIOs 6 a 11 são usados pela memória flash e não podem ser saída.";
  if (c.gpio_saida >= 34) return "Os GPIOs 34 a 39 são apenas de entrada.";
  if (c.mqtt_porta < 1 || c.mqtt_porta > 65535) return "Porta MQTT inválida.";

  if (!acharFita(c.chip_fita))
    return `Fita desconhecida. As aceitas são: ${FITAS.map((f) => f.nome).join(", ")}.`;

  if (c.gpio_relogio != null) {
    if (c.gpio_relogio < 0 || c.gpio_relogio > 39)
      return "O GPIO do relógio precisa estar entre 0 e 39.";
    if ([6, 7, 8, 9, 10, 11].includes(c.gpio_relogio))
      return "Os GPIOs 6 a 11 são da memória flash e não servem para o relógio.";
    if (c.gpio_relogio >= 34) return "Os GPIOs 34 a 39 são apenas de entrada.";
    if (c.gpio_relogio === c.gpio_saida)
      return "O relógio precisa de um pino diferente do dado.";
  }
  if (c.saida === "ws2812" && (c.num_leds < 1 || c.num_leds > 1000))
    return "A quantidade de LEDs precisa estar entre 1 e 1000.";
  return null;
}

export async function criarDispositivo(
  _anterior: EstadoForm,
  dados: FormData,
): Promise<EstadoForm> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "Sessão expirada. Entre de novo." };

  const campos = lerCampos(dados);
  const erro = validar(campos);
  if (erro) return { erro };

  const slug = gerarSlug(campos.nome!);
  if (!slug) return { erro: "Use um nome com letras ou números." };

  // Namespace aleatório: sem ele, quem soubesse o nome do tópico poderia
  // publicar comandos no broker.
  const sufixo = crypto.randomUUID().replace(/-/g, "").slice(0, 12);

  const { error } = await supabase.from("devices").insert({
    ...campos,
    user_id: user.id,
    slug,
    mqtt_base: `estagio/${slug}-${sufixo}`,
  });

  if (error) {
    if (error.code === "23505") return { erro: "Já existe um dispositivo com esse nome." };
    return { erro: error.message };
  }

  revalidatePath("/dispositivos");
  revalidatePath("/painel");
  return { ok: `${campos.nome} cadastrado. As credenciais do firmware estão em Ajustes.` };
}

export async function editarDispositivo(
  _anterior: EstadoForm,
  dados: FormData,
): Promise<EstadoForm> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "Sessão expirada. Entre de novo." };

  const id = String(dados.get("id") ?? "");
  if (!id) return { erro: "Dispositivo não informado." };

  const campos = lerCampos(dados);
  const erro = validar(campos);
  if (erro) return { erro };

  // Senha em branco significa "não mexer", não "apagar": o formulário nunca
  // recebe a senha atual de volta, então enviá-la vazia apagaria o que existe.
  const atualizacao: Record<string, unknown> = { ...campos };
  if (!campos.wifi_senha) delete atualizacao.wifi_senha;
  if (!campos.mqtt_senha) delete atualizacao.mqtt_senha;
  if (!campos.sinric_app_secret) delete atualizacao.sinric_app_secret;

  const { error } = await supabase.from("devices").update(atualizacao).eq("id", id);
  if (error) return { erro: error.message };

  await supabase.from("events").insert({
    device_id: id,
    user_id: user.id,
    tipo: "sistema",
    mensagem: "Configuração do dispositivo atualizada pelo painel.",
  });

  revalidatePath("/dispositivos");
  revalidatePath("/painel");
  revalidatePath("/hardware");
  revalidatePath("/configuracoes");
  return {
    ok: "Configuração salva. A placa aplica em até um minuto, sem precisar de cabo.",
  };
}

export async function apagarDispositivo(id: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("devices").delete().eq("id", id);
  if (error) return { erro: error.message };
  revalidatePath("/dispositivos");
  revalidatePath("/painel");
  return { ok: true };
}

/** Monta o secrets.h a partir do que está cadastrado. */
export async function gerarSecrets(id: string): Promise<{ conteudo?: string; erro?: string }> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("gerar_secrets", { p_device: id });
  if (error) return { erro: error.message };
  return { conteudo: data as string };
}

/**
 * Grava a rede escolhida e manda a placa reler a configuração agora.
 *
 * O UPDATE passa pela `trocar_wifi` do banco em vez de ir direto na tabela
 * porque é o gatilho `marcar_config_mudou` que sobe o `config_versao`, e é a
 * versão que faz a placa perceber que há coisa nova. Os dois campos entrando
 * juntos sobem a versão uma vez só.
 *
 * Depois de gravar, um empurrão por MQTT: sem ele a placa levaria até um
 * minuto para consultar o banco por conta própria, e a pessoa ficaria olhando
 * uma tela que parece travada.
 */
export async function trocarWifi(
  _anterior: EstadoForm,
  dados: FormData,
): Promise<EstadoForm> {
  const id = String(dados.get("dispositivo") ?? "");
  const ssid = String(dados.get("ssid") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");

  if (!id) return { erro: "falta o aparelho" };
  if (!ssid) return { erro: "escolha uma rede" };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("trocar_wifi", {
    p_device_id: id,
    p_ssid: ssid,
    p_senha: senha,
  });

  if (error) return { erro: error.message };

  revalidatePath("/dispositivos");
  return {
    ok: `Rede trocada para "${ssid}". A placa aplica e reinicia em alguns segundos.`,
  };
}
