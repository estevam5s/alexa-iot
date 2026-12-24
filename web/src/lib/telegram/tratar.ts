import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import mqtt from "mqtt";
import { topicos, type Dispositivo } from "../tipos";
import { ambiguos, escolherAparelho } from "./aparelhos";
import { interpretar, type Intencao } from "./intencao";
import { nomeDaCor } from "./cores";
import { AJUDA, enviar, esc, TECLADO } from "./bot";
import { AJUDA_AR, AJUDA_CAFETEIRA, AJUDA_CORTINA, AJUDA_FITA } from "./comandos";
import { CORES, TOTAL_CORES } from "./cores";
import { INTEGRACOES } from "../projeto";

/**
 * O que o bot faz com uma mensagem — sem saber por onde ela chegou.
 *
 * Existe separado da rota porque o mesmo bot roda de dois jeitos: webhook no
 * painel da Vercel e long-polling num contêiner na VPS. Deixar a lógica dentro
 * da rota obrigaria a manter duas cópias, e cópia de lógica diverge — este
 * projeto já perdeu semanas com um espelho que ninguém percebeu ter mudado só
 * de um lado.
 *
 * Roda com service_role: não há sessão de usuário numa mensagem de Telegram. Por
 * isso a PRIMEIRA coisa é descobrir de quem é o chat, e tudo depois disso é
 * filtrado por esse user_id na mão. Um erro aqui não vaza uma página; vaza o
 * controle da casa de outra pessoa.
 */
export function clienteServico(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}

export async function tratar(chatId: number, texto: string, de: Record<string, string> | undefined) {
  const supabase = clienteServico();

  // ---- vínculo -----------------------------------------------------------
  const vincular = texto.match(/^\/vincular\s+(\S+)/i);
  if (vincular) {
    const { data, error } = await supabase.rpc("vincular_telegram", {
      p_codigo: vincular[1],
      p_chat_id: chatId,
      p_nome: [de?.first_name, de?.last_name].filter(Boolean).join(" ") || null,
      p_username: de?.username ?? null,
    });

    if (error || !data?.[0]) {
      return enviar(
        chatId,
        "Código inválido ou expirado. Gere outro em <b>Ajustes</b>, no painel — ele vale 10 minutos.",
      );
    }
    return enviar(
      chatId,
      `Pronto, ${esc(data[0].email)}. Este chat agora controla os seus aparelhos.\n\nMande <code>/ajuda</code> para ver tudo que dá para pedir.`,
      TECLADO,
    );
  }

  // ---- quem é você -------------------------------------------------------
  const { data: donos } = await supabase.rpc("dono_do_chat", { p_chat_id: chatId });
  const dono = donos?.[0];

  if (!dono) {
    return enviar(
      chatId,
      `<b>Este chat ainda não está vinculado a nenhuma conta.</b>\n\n` +
        `1. Abra o painel em <b>Ajustes</b>\n` +
        `2. Gere o código do Telegram\n` +
        `3. Mande aqui: <code>/vincular SEUCODIGO</code>\n\n` +
        `O código nasce do lado autenticado de propósito — assim o bot sabe quem você é ` +
        `sem que a sua senha passe por uma conversa que fica gravada no celular.`,
    );
  }

  if (/^\/(sair|desvincular)/i.test(texto)) {
    await supabase.from("telegram_contas").delete().eq("chat_id", chatId);
    return enviar(chatId, "Vínculo desfeito. Para voltar, gere um código novo no painel.");
  }

  // ---- os aparelhos DESTE usuário ---------------------------------------
  const { data: aparelhos } = await supabase
    .from("devices")
    .select("*")
    .eq("user_id", dono.user_id)
    .order("criado_em")
    .returns<Dispositivo[]>();

  const lista = aparelhos ?? [];
  if (lista.length === 0) {
    return enviar(chatId, "Você ainda não tem aparelhos cadastrados no painel.");
  }

  const intencao = await interpretar(limparComando(texto));
  return executar(chatId, intencao, lista, supabase);
}

/** "/cor azul" e "🎨 Cores" viram texto que o interpretador entende. */
function limparComando(texto: string) {
  const semEmoji = texto.replace(/^[^\p{L}\p{N}/]+/u, "").trim();
  const m = semEmoji.match(/^\/(\w+)(?:@\w+)?\s*(.*)$/);
  if (!m) return semEmoji;
  const [, comando, resto] = m;
  if (comando.toLowerCase() === "start") return "ajuda";
  return `${comando} ${resto}`.trim();
}

async function executar(
  chatId: number,
  i: Intencao,
  lista: Dispositivo[],
  supabase: SupabaseClient,
) {
  // Quem escolhe o aparelho é o `escolherAparelho`, e ele mora à parte porque
  // a regra que estava aqui quebrou em silêncio quando o projeto passou de dois
  // aparelhos: "a cafeteira é a que não é fita" casava também com o
  // ar-condicionado e com a cortina.
  const pedido = i.dispositivo ?? "";
  const alvo = escolherAparelho(lista, pedido);

  // Dois aparelhos do mesmo tipo e nenhum cômodo dito: perguntar é melhor que
  // adivinhar. Numa casa com dois ar-condicionados, "liga o ar" tem duas
  // respostas certas — e escolher uma delas em silêncio é o que faz alguém
  // parar de confiar no bot.
  const duvida = ambiguos(lista, pedido);
  if (duvida.length > 1 && i.acao !== "dispositivos" && i.acao !== "ajuda") {
    return enviar(
      chatId,
      `Você tem ${duvida.length} desses. Qual deles?\n` +
        duvida
          .map((d) => `• <code>${esc(d.nome)}</code>${d.local ? ` — ${esc(d.local)}` : ""}`)
          .join("\n") +
        "\n\nDiga o cômodo junto: <i>liga o ar da sala</i>.",
      duvida.map((d) => [d.local ? `${pedido} d${/^[aeiou]/i.test(d.local) ? "o" : "a"} ${d.local}` : d.nome]),
    );
  }

  if (!alvo) {
    return enviar(chatId, "Você ainda não tem nenhum aparelho cadastrado no painel.");
  }

  switch (i.acao) {
    case "ajuda":
      return enviar(chatId, AJUDA, TECLADO);

    case "conversa":
      return enviar(
        chatId,
        i.resposta ?? "Não entendi. Mande <code>/ajuda</code> para ver o que dá para pedir.",
      );

    case "dispositivos": {
      const linhas = lista.map(
        (d) =>
          `${d.status === "online" ? "🟢" : "⚪️"} <b>${esc(d.nome)}</b>\n` +
          `   ${esc(d.placa ?? "ESP32")} · ${d.saida === "ws2812" ? "fita endereçável" : "relé"}\n` +
          `   IP ${esc(d.ip_local ?? "—")} · config v${d.config_aplicada ?? "?"}/${d.config_versao}`,
      );
      return enviar(chatId, `<b>Seus aparelhos</b>\n\n${linhas.join("\n\n")}`);
    }

    case "diagnostico": {
      const linhas = lista.map((d) => {
        const visto = d.ultimo_contato ? new Date(d.ultimo_contato) : null;
        const min = visto ? Math.round((Date.now() - visto.getTime()) / 60000) : null;
        const quando =
          min == null ? "nunca falou" : min < 2 ? "agora" : min < 60 ? `há ${min} min` : `há ${Math.round(min / 60)} h`;
        // Config aplicada diferente da salva é o sinal de que a placa não pegou
        // a última mudança — vale mais que "online" para saber se ela está sã.
        const emDia = (d.config_aplicada ?? -1) >= d.config_versao;
        return (
          `${d.status === "online" ? "🟢 na internet" : "🔴 fora do ar"} — <b>${esc(d.nome)}</b>\n` +
          `   último contato ${quando}\n` +
          `   configuração ${emDia ? "em dia" : "⚠️ pendente na placa"}`
        );
      });
      return enviar(chatId, `<b>Diagnóstico</b>\n\n${linhas.join("\n\n")}`);
    }

    case "estado": {
      const linhas = lista.map((d) =>
        d.saida === "ws2812"
          ? `<b>${esc(d.nome)}</b>: ${d.ligado ? "acesa" : "apagada"}` +
            (d.ligado ? ` em ${esc(nomeDaCor(d.cor_hex))} (${esc(d.cor_hex)}), ${d.brilho}%, ${esc(d.efeito)}` : "")
          : `<b>${esc(d.nome)}</b>: ${d.ligado ? "ligada" : "desligada"}`,
      );
      return enviar(chatId, `<b>Agora</b>\n\n${linhas.join("\n")}`);
    }

    case "agenda": {
      const { data } = await supabase
        .from("schedules")
        .select("nome, acao, horario, ativo, cor_hex, brilho, efeito")
        .in("device_id", lista.map((d) => d.id))
        .order("horario");

      if (!data?.length) {
        return enviar(
          chatId,
          "Nenhum agendamento. Crie em <b>Agenda</b>, no painel — dá para escolher cor, brilho e efeito.",
        );
      }
      const linhas = data.map(
        (a) =>
          `${a.ativo ? "⏰" : "⏸"} <b>${esc(a.horario.slice(0, 5))}</b> — ${esc(a.nome)}\n` +
          `   ${a.acao}${a.cor_hex ? ` em ${esc(nomeDaCor(a.cor_hex))}` : ""}` +
          `${a.brilho != null ? `, ${a.brilho}%` : ""}${a.efeito && a.efeito !== "solido" ? `, ${esc(a.efeito)}` : ""}`,
      );
      return enviar(chatId, `<b>Agendamentos</b>\n\n${linhas.join("\n\n")}`);
    }

    case "ajuda_fita":
      return enviar(chatId, AJUDA_FITA, TECLADO);

    case "ajuda_cafeteira":
      return enviar(chatId, AJUDA_CAFETEIRA, TECLADO);

    case "ajuda_ar":
      return enviar(chatId, AJUDA_AR, TECLADO);

    case "ajuda_cortina":
      return enviar(chatId, AJUDA_CORTINA, TECLADO);

    case "cores": {
      // Agrupado por família e em colunas: 143 nomes numa lista corrida é um
      // paredão que ninguém lê até o fim.
      const nomes = Object.keys(CORES).filter((n) => !/[À-ÿ]/.test(n));
      const linhas: string[] = [];
      for (let k = 0; k < nomes.length; k += 4) {
        linhas.push("  " + nomes.slice(k, k + 4).join(" · "));
      }
      return enviar(
        chatId,
        `<b>🎨 ${TOTAL_CORES} cores por nome</b>\n\n${linhas.join("\n")}\n\n` +
          `Cada uma aceita <i>claro</i>, <i>escuro</i>, <i>bem escuro</i> e <i>forte</i> — ` +
          `<code>azul bem escuro</code>, <code>verde forte</code>. ` +
          `Hexadecimal também vale: <code>#FF7F50</code>.`,
      );
    }

    case "efeitos": {
      const { data } = await supabase.from("effects").select("*").order("ordem");
      const linhas = (data ?? []).map(
        (e) => `• <code>${esc(e.slug)}</code> — ${esc(e.descricao)}`,
      );
      return enviar(
        chatId,
        `<b>✨ Efeitos</b>\n\n${linhas.join("\n")}\n\n` +
          `Use <code>/efeito fogo</code>, ou fale natural: <i>bota pra piscar</i>.`,
      );
    }

    case "cenas": {
      const { data } = await supabase
        .from("scenes")
        .select("nome, cor_hex, brilho, efeito, ligado")
        .in("device_id", lista.map((d) => d.id))
        .order("ordem");
      if (!data?.length) {
        return enviar(
          chatId,
          "Nenhuma cena salva ainda. Crie em <b>Agenda → Cenas</b>, no painel: " +
            "cor, brilho e efeito juntos, aplicados num toque.",
        );
      }
      const linhas = data.map(
        (c) =>
          `• <b>${esc(c.nome)}</b> — ${esc(nomeDaCor(c.cor_hex))}, ${c.brilho}%` +
          `${c.efeito !== "solido" ? `, ${esc(c.efeito)}` : ""}`,
      );
      return enviar(chatId, `<b>🎬 Cenas salvas</b>\n\n${linhas.join("\n")}`);
    }

    case "projetos": {
      const porEstado = (e: string) => INTEGRACOES.filter((x) => x.estado === e);
      const linha = (x: { nome: string; resumo: string }) =>
        `• <b>${esc(x.nome)}</b> — ${esc(x.resumo)}`;
      return enviar(
        chatId,
        `<b>🔌 O que dá para conectar</b>\n\n` +
          `<b>Funcionando hoje</b>\n${porEstado("pronta").map(linha).join("\n")}\n\n` +
          `<b>Código pronto, esperando a placa</b>\n${porEstado("codigo-pronto").map(linha).join("\n")}\n\n` +
          `<b>Precisa de estudo</b>\n${porEstado("estudo").map(linha).join("\n")}\n\n` +
          `<i>"Código pronto" quer dizer que compila, não que foi testado no fio. ` +
          `A distinção existe porque as duas coisas já foram confundidas aqui.</i>`,
      );
    }

    default: {
      // ---- as que mexem no aparelho ------------------------------------

      // Relé não tem cor. Aceitar em silêncio ligaria a cafeteira e faria o
      // usuário achar que a cor foi aplicada em algum lugar.
      if (alvo.saida !== "ws2812" && (i.cor || i.brilho !== undefined || i.efeito)) {
        const ondeVer =
          alvo.slug === "cortina"
            ? "/cortina"
            : alvo.slug === "ar-condicionado"
              ? "/ar"
              : "/cafeteira";
        return enviar(
          chatId,
          `<b>${esc(alvo.nome)}</b> não aceita cor, brilho nem efeito — isso é da fita.\n\n` +
            `Mande <code>${ondeVer}</code> para ver o que ela aceita, ou <code>/fita</code> ` +
            `para o resto.`,
        );
      }
      // Posição de cortina e temperatura de ar vão no MESMO tópico e no mesmo
      // formato dos outros comandos: o firmware da cortina lê `posicao` do JSON
      // que chega em `<base>/comando`, que é o mesmo caminho do painel. Um
      // caminho novo aqui seria um segundo contrato para manter.
      if (i.acao === "posicao" && i.valor !== undefined) {
        if (alvo.slug !== "cortina") {
          return enviar(
            chatId,
            `<b>${esc(alvo.nome)}</b> não tem posição — isso é da cortina.\n\n` +
              `Mande <code>/cortina</code> para ver o que ela aceita.`,
          );
        }
        await publicar(alvo.mqtt_base, JSON.stringify({ posicao: i.valor }));
        return enviar(
          chatId,
          `🪟 <b>${esc(alvo.nome)}</b> indo para <b>${i.valor}%</b>.\n\n` +
            `<i>A posição sai do tempo de curso, então ela chega perto — não no ponto exato.</i>`,
        );
      }

      if (i.acao === "temperatura" && i.valor !== undefined) {
        if (alvo.slug !== "ar-condicionado") {
          return enviar(
            chatId,
            `<b>${esc(alvo.nome)}</b> não tem temperatura. Isso é do ar-condicionado.`,
          );
        }
        const graus = Math.min(30, Math.max(16, i.valor));
        await publicar(alvo.mqtt_base, JSON.stringify({ ligado: true, temperatura: graus }));
        await supabase.from("devices").update({ ligado: true }).eq("id", alvo.id);
        return enviar(
          chatId,
          `❄️ <b>${esc(alvo.nome)}</b> em <b>${graus} °C</b>.` +
            (graus !== i.valor ? `\n\n<i>A faixa do aparelho é 16 a 30 °C.</i>` : "") +
            `\n\n<i>Infravermelho é de mão única: o comando vai, e o aparelho não responde ` +
            `confirmando. Sem o LED IR soldado, a placa reporta e não comanda.</i>`,
        );
      }

      const carga: Record<string, unknown> = {};
      if (i.acao === "ligar") carga.ligado = true;
      if (i.acao === "desligar") carga.ligado = false;
      if (i.acao === "alternar") carga.ligado = !alvo.ligado;
      if (i.cor) {
        carga.cor = i.cor;
        carga.ligado = true;
      }
      if (i.brilho !== undefined) {
        carga.brilho = i.brilho;
        carga.ligado = true;
      }
      if (i.efeito) {
        carga.efeito = i.efeito;
        carga.ligado = true;
      }

      const publicado = await publicar(alvo.mqtt_base, JSON.stringify(carga));

      // O banco é a fonte que o painel lê. Gravar aqui mantém as duas telas
      // contando a mesma história mesmo se o broker estiver fora.
      const mudanca: Record<string, unknown> = {};
      if (carga.ligado !== undefined) mudanca.ligado = carga.ligado;
      if (i.cor) mudanca.cor_hex = i.cor;
      if (i.brilho !== undefined) mudanca.brilho = i.brilho;
      if (i.efeito) mudanca.efeito = i.efeito;
      if (Object.keys(mudanca).length) {
        await supabase.from("devices").update(mudanca).eq("id", alvo.id);
      }
      await supabase.from("commands").insert({
        device_id: alvo.id,
        user_id: alvo.user_id,
        acao: carga.ligado === false ? "desligar" : "ligar",
        origem: "web",
        payload: { ...carga, via: "telegram", interpretado_por: i.via },
        aplicado: false,
      });

      const partes = [
        i.acao === "desligar" ? "Apaguei" : "Liguei",
        i.cor ? `em ${nomeDaCor(i.cor)} (${i.cor})` : "",
        i.brilho !== undefined ? `a ${i.brilho}%` : "",
        i.efeito && i.efeito !== "solido" ? `com efeito ${i.efeito}` : "",
      ].filter(Boolean);

      const aviso = publicado
        ? ""
        : "\n\n⚠️ O broker não respondeu. Registrei no painel, e a placa aplica quando voltar.";
      const comoEntendi = i.via === "ia" ? "\n<i>interpretado pela IA</i>" : "";

      return enviar(
        chatId,
        `${partes.join(" ")} — <b>${esc(alvo.nome)}</b>.${comoEntendi}${aviso}`,
      );
    }
  }
}

function publicar(base: string, carga: string): Promise<boolean> {
  const url = process.env.MQTT_URL;
  if (!url) return Promise.resolve(false);

  return new Promise((resolve) => {
    const cliente = mqtt.connect(url, {
      clientId: `tg-${Math.random().toString(16).slice(2, 10)}`,
      username: process.env.MQTT_USER,
      password: process.env.MQTT_PASS,
      connectTimeout: 5000,
      reconnectPeriod: 0,
    });
    const fim = (ok: boolean) => {
      cliente.end(true);
      resolve(ok);
    };
    const limite = setTimeout(() => fim(false), 7000);
    cliente.on("connect", () => {
      cliente.publish(topicos(base).comando, carga, { qos: 1 }, (e) => {
        clearTimeout(limite);
        fim(!e);
      });
    });
    cliente.on("error", () => {
      clearTimeout(limite);
      fim(false);
    });
  });
}
