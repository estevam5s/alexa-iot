import { NextResponse } from "next/server";
import { clienteAutenticado } from "@/lib/supabase/api";
import {
  ErroTuya,
  enviarComando,
  lerAparelho,
  listarControles,
  listarTeclas,
  variaveisFaltando,
} from "@/lib/tuya";
import {
  TEMP_MAX_AR,
  TEMP_MIN_AR,
  type ComandoIr,
  type RespostaEstadoIr,
  type RespostaTeclasIr,
} from "@/lib/infravermelho";

/**
 * O controle de infravermelho da Tuya, visto pelo painel.
 *
 *   GET                              estado do aparelho e os controles criados
 *   GET ?controle=ID&categoria=N     as teclas de um controle
 *   POST { controle_id, tipo, ... }  dispara uma tecla
 *
 * SÓ ADMINISTRADOR. Os outros aparelhos do projeto pertencem a uma conta e a
 * RLS decide quem comanda. Este não está no banco: as credenciais são do
 * servidor e valem para um aparelho só, o do dono. Sem a checagem, qualquer
 * conta cadastrada ligaria a TV dele.
 */
export const runtime = "nodejs";

async function barrar(request: Request): Promise<NextResponse | null> {
  const { supabase, userId } = await clienteAutenticado(request);
  if (!userId) return NextResponse.json({ erro: "não autenticado" }, { status: 401 });

  const { data: admin } = await supabase.rpc("eh_admin");
  if (!admin) {
    return NextResponse.json({ erro: "apenas administradores" }, { status: 403 });
  }
  return null;
}

function falha(e: unknown) {
  const mensagem = e instanceof ErroTuya ? e.message : "falha inesperada ao falar com a Tuya";
  if (!(e instanceof ErroTuya)) console.error("[infravermelho]", e);
  return NextResponse.json({ erro: mensagem }, { status: 502 });
}

export async function GET(request: Request) {
  const recusa = await barrar(request);
  if (recusa) return recusa;

  const faltando = variaveisFaltando();
  if (faltando.length > 0) {
    // 200 de propósito: não estar configurado é um estado que a tela desenha,
    // não um erro. O aparelho ainda nem foi comprado.
    return NextResponse.json({ configurado: false, faltando } satisfies RespostaEstadoIr);
  }

  const url = new URL(request.url);
  const controle = url.searchParams.get("controle");

  try {
    if (controle) {
      const categoria = Number(url.searchParams.get("categoria") ?? -1);
      const r: RespostaTeclasIr = await listarTeclas(controle, categoria);
      return NextResponse.json(r);
    }

    const [aparelho, controles] = await Promise.all([lerAparelho(), listarControles()]);
    return NextResponse.json({ configurado: true, aparelho, controles } satisfies RespostaEstadoIr);
  } catch (e) {
    return falha(e);
  }
}

/** O id vai para dentro de um caminho de URL: só o que a Tuya usa em id. */
const ID_VALIDO = /^[A-Za-z0-9_-]{1,64}$/;

function validar(c: Partial<ComandoIr> | null): ComandoIr | null {
  if (!c || typeof c.controle_id !== "string" || !ID_VALIDO.test(c.controle_id)) return null;

  if (c.tipo === "tecla") {
    if (typeof c.chave !== "string" || typeof c.id !== "number" || typeof c.categoria !== "number") {
      return null;
    }
    return { controle_id: c.controle_id, tipo: "tecla", chave: c.chave, id: c.id, categoria: c.categoria };
  }
  if (c.tipo === "diy") {
    if (typeof c.codigo !== "string" || !c.codigo) return null;
    return { controle_id: c.controle_id, tipo: "diy", codigo: c.codigo };
  }
  if (c.tipo === "ar") {
    if (typeof c.valor !== "number" || !Number.isInteger(c.valor)) return null;
    const limites = { power: [0, 1], mode: [0, 4], wind: [0, 3], temp: [TEMP_MIN_AR, TEMP_MAX_AR] };
    const faixa = limites[c.campo as keyof typeof limites];
    if (!faixa || c.valor < faixa[0] || c.valor > faixa[1]) return null;
    return { controle_id: c.controle_id, tipo: "ar", campo: c.campo!, valor: c.valor };
  }
  return null;
}

export async function POST(request: Request) {
  const recusa = await barrar(request);
  if (recusa) return recusa;

  const faltando = variaveisFaltando();
  if (faltando.length > 0) {
    return NextResponse.json({ erro: `faltam variáveis: ${faltando.join(", ")}` }, { status: 503 });
  }

  const comando = validar(await request.json().catch(() => null));
  if (!comando) return NextResponse.json({ erro: "comando inválido" }, { status: 400 });

  try {
    await enviarComando(comando);
    // "enviado", e não "obedecido": infravermelho é de mão única. A Tuya
    // confirma que o aparelho piscou, não que a TV viu.
    return NextResponse.json({ ok: true, enviado: true });
  } catch (e) {
    return falha(e);
  }
}
