import { createHash, createHmac, randomUUID } from "node:crypto";
import {
  CATEGORIA_AR,
  VARIAVEIS_TUYA,
  type ComandoIr,
  type ControleIr,
  type EstadoAr,
  type TeclaIr,
} from "@/lib/infravermelho";

/**
 * Cliente da API de nuvem da Tuya. SÓ NO SERVIDOR.
 *
 * O `node:crypto` lá em cima não é só conveniência: ele faz este módulo
 * quebrar o build se alguém importá-lo de um componente de navegador, e é isso
 * que se quer. O Access Secret assina todo pedido — dentro de um bundle ele
 * daria controle da conta inteira do Smart Life, não só deste aparelho.
 *
 * ⚠️ ESTADO HONESTO: este código nunca falou com um SRW-004. Ele foi escrito
 * com o aparelho ainda por comprar, a partir da documentação da Tuya. A
 * assinatura e os caminhos seguem o que ela publica; os formatos de resposta
 * são lidos com tolerância (`texto`, `numero`) justamente porque não foram
 * vistos ao vivo. O primeiro teste com o aparelho na mão é o que promove isto
 * de "compila" para "funciona".
 */

/** Centros de dados. Conta brasileira do Smart Life cai em `us`. */
const BASES: Record<string, string> = {
  us: "https://openapi.tuyaus.com",
  "us-e": "https://openapi-ueaz.tuyaus.com",
  eu: "https://openapi.tuyaeu.com",
  "eu-w": "https://openapi-weaz.tuyaeu.com",
  cn: "https://openapi.tuyacn.com",
  in: "https://openapi.tuyain.com",
};

export function variaveisFaltando(): string[] {
  return VARIAVEIS_TUYA.filter((v) => !process.env[v]);
}

export class ErroTuya extends Error {
  constructor(
    mensagem: string,
    public codigo?: number,
  ) {
    super(mensagem);
  }
}

/**
 * Os erros que a Tuya devolve com mais frequência, ditos de um jeito que
 * aponta o que mexer. A mensagem original dela vai junto, porque esta tabela
 * foi montada da documentação e pode não cobrir o caso.
 */
function explicar(codigo: number | undefined, original: string): string {
  const dica: Record<number, string> = {
    1004: "assinatura recusada: confira TUYA_CLIENT_SECRET",
    1010: "token recusado: confira TUYA_CLIENT_ID e TUYA_CLIENT_SECRET",
    1106: "sem permissão para este aparelho: a conta do Smart Life está vinculada ao projeto, e o centro de dados (TUYA_REGIAO) é o da conta?",
    2001: "o aparelho está fora do ar: confira a USB e o Wi-Fi de 2,4 GHz",
    // Visto ao vivo com credencial falsa: a Tuya responde 2009 "clientId is
    // invalid". É o único código desta tabela que já foi observado.
    2009: "a Tuya não reconhece o TUYA_CLIENT_ID neste centro de dados: confira o Access ID e a TUYA_REGIAO",
    28841002: "a assinatura da API venceu: renove o plano de teste em iot.tuya.com",
    28841101: "API não assinada: ative IR Control Hub Open Service no projeto",
    28841105: "o projeto não tem autorização para esta API: ative-a em Service API",
  };
  const achada = codigo !== undefined ? dica[codigo] : undefined;
  return achada ? `${achada} (Tuya ${codigo}: ${original})` : `Tuya ${codigo ?? "?"}: ${original}`;
}

// O token vale cerca de duas horas. Guardar em memória poupa uma ida à Tuya por
// comando; numa função serverless ele dura enquanto a instância durar, e
// perdê-lo custa só um pedido a mais.
let tokenGuardado: { valor: string; expira: number } | null = null;

function assinar(
  metodo: string,
  caminho: string,
  corpo: string,
  token: string,
): Record<string, string> {
  const id = process.env.TUYA_CLIENT_ID!;
  const segredo = process.env.TUYA_CLIENT_SECRET!;
  const t = Date.now().toString();
  const nonce = randomUUID();
  const hashCorpo = createHash("sha256").update(corpo).digest("hex");
  // A linha vazia é a dos cabeçalhos assinados, que não usamos.
  const paraAssinar = [metodo, hashCorpo, "", caminho].join("\n");
  const assinatura = createHmac("sha256", segredo)
    .update(id + token + t + nonce + paraAssinar)
    .digest("hex")
    .toUpperCase();

  return {
    client_id: id,
    sign: assinatura,
    sign_method: "HMAC-SHA256",
    t,
    nonce,
    ...(token ? { access_token: token } : {}),
    "Content-Type": "application/json",
  };
}

async function pedir<T>(metodo: "GET" | "POST", caminho: string, corpo?: unknown, token = ""): Promise<T> {
  const base = BASES[process.env.TUYA_REGIAO || "us"];
  if (!base) throw new ErroTuya(`TUYA_REGIAO desconhecida. Use uma de: ${Object.keys(BASES).join(", ")}`);

  const texto = corpo === undefined ? "" : JSON.stringify(corpo);
  let resposta: Response;
  try {
    resposta = await fetch(base + caminho, {
      method: metodo,
      headers: assinar(metodo, caminho, texto, token),
      body: texto || undefined,
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch {
    throw new ErroTuya("a nuvem da Tuya não respondeu em 10 s");
  }

  const dados = (await resposta.json().catch(() => null)) as {
    success?: boolean;
    result?: T;
    code?: number;
    msg?: string;
  } | null;

  if (!dados?.success) {
    throw new ErroTuya(explicar(dados?.code, dados?.msg ?? `HTTP ${resposta.status}`), dados?.code);
  }
  return dados.result as T;
}

async function token(): Promise<string> {
  if (tokenGuardado && tokenGuardado.expira > Date.now()) return tokenGuardado.valor;
  const r = await pedir<{ access_token: string; expire_time: number }>(
    "GET",
    "/v1.0/token?grant_type=1",
  );
  // Um minuto de folga: token que vence no meio do pedido vira erro de
  // assinatura, que manda procurar o problema no lugar errado.
  tokenGuardado = { valor: r.access_token, expira: Date.now() + (r.expire_time - 60) * 1000 };
  return r.access_token;
}

async function chamar<T>(metodo: "GET" | "POST", caminho: string, corpo?: unknown): Promise<T> {
  try {
    return await pedir<T>(metodo, caminho, corpo, await token());
  } catch (e) {
    // Token invalidado do lado de lá antes do prazo: uma tentativa nova, só uma.
    if (e instanceof ErroTuya && e.codigo === 1010 && tokenGuardado) {
      tokenGuardado = null;
      return pedir<T>(metodo, caminho, corpo, await token());
    }
    throw e;
  }
}

const texto = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const numero = (v: unknown, padrao = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : padrao;
};

const ir = () => `/v2.0/infrareds/${process.env.TUYA_DEVICE_ID}`;

export async function lerAparelho(): Promise<{ nome: string; online: boolean }> {
  const r = await chamar<Record<string, unknown>>("GET", `/v1.0/devices/${process.env.TUYA_DEVICE_ID}`);
  return { nome: texto(r.name) || "SRW-004", online: Boolean(r.online) };
}

export async function listarControles(): Promise<ControleIr[]> {
  const r = await chamar<Record<string, unknown>[]>("GET", `${ir()}/remotes`);
  return (Array.isArray(r) ? r : []).map((c) => ({
    id: texto(c.remote_id),
    nome: texto(c.remote_name) || "Controle sem nome",
    categoria: numero(c.category_id, -1),
    marca: texto(c.brand_name) || null,
  }));
}

/**
 * As teclas de um controle.
 *
 * Controle de marca tem teclas padronizadas; controle DIY tem códigos
 * aprendidos, que vêm de outro caminho. Não dá para saber de antemão qual é
 * qual só pela categoria, então pergunta-se pelos dois e junta-se o que vier:
 * um controle de marca também pode ter teclas ensinadas por cima.
 */
export async function listarTeclas(
  controleId: string,
  categoria: number,
): Promise<{ teclas: TeclaIr[]; ar: EstadoAr | null }> {
  if (categoria === CATEGORIA_AR) {
    const s = await chamar<Record<string, unknown>>("GET", `${ir()}/remotes/${controleId}/ac/status`);
    return {
      teclas: [],
      ar: {
        ligado: numero(s.power) === 1,
        modo: numero(s.mode),
        temp: numero(s.temp, 24),
        vento: numero(s.wind),
      },
    };
  }

  const [padrao, aprendidas] = await Promise.allSettled([
    chamar<{ key_list?: Record<string, unknown>[] }>("GET", `${ir()}/remotes/${controleId}/keys`),
    chamar<Record<string, unknown>[]>("GET", `${ir()}/remotes/${controleId}/learning-codes`),
  ]);

  const teclas: TeclaIr[] = [];
  if (padrao.status === "fulfilled") {
    for (const k of padrao.value?.key_list ?? []) {
      teclas.push({
        tipo: "tecla",
        nome: texto(k.key_name) || texto(k.key),
        chave: texto(k.key),
        id: numero(k.key_id),
      });
    }
  }
  if (aprendidas.status === "fulfilled" && Array.isArray(aprendidas.value)) {
    for (const k of aprendidas.value) {
      const codigo = texto(k.code);
      if (codigo) teclas.push({ tipo: "diy", nome: texto(k.key_name) || texto(k.key), codigo });
    }
  }

  // As duas falharam: o erro da primeira é o que vale mostrar.
  if (teclas.length === 0 && padrao.status === "rejected" && aprendidas.status === "rejected") {
    throw padrao.reason;
  }
  return { teclas, ar: null };
}

export async function enviarComando(c: ComandoIr): Promise<void> {
  if (c.tipo === "ar") {
    await chamar("POST", `${ir()}/air-conditioners/${c.controle_id}/command`, {
      code: c.campo,
      value: c.valor,
    });
  } else if (c.tipo === "diy") {
    await chamar("POST", `${ir()}/remotes/${c.controle_id}/learning-codes`, { code: c.codigo });
  } else {
    await chamar("POST", `${ir()}/remotes/${c.controle_id}/command`, {
      category_id: c.categoria,
      key_id: c.id,
      key: c.chave,
    });
  }
}
