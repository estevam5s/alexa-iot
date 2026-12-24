import { NextResponse } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";
import { acharConjunto, buscarConjunto } from "@/lib/analise";
import {
  FORMATOS,
  nomeDoArquivo,
  paraCsv,
  paraExcel,
  paraJson,
  paraXml,
  type Formato,
} from "@/lib/exportar";

/**
 * Baixa um conjunto de dados no formato pedido.
 *
 *   /api/exportar?conjunto=telemetria&formato=xlsx&dias=30
 *
 * A consulta passa pelo cliente do usuário, então a RLS decide o que ele pode
 * ver: um endpoint de exportação com service_role seria a maneira mais rápida
 * de transformar "baixar meus dados" em "baixar os dados de todo mundo".
 */
export const runtime = "nodejs";

export async function GET(req: Request) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "sessão expirada" }, { status: 401 });

  const url = new URL(req.url);
  const conjunto = acharConjunto(url.searchParams.get("conjunto") ?? "");
  const formato = (url.searchParams.get("formato") ?? "csv") as Formato;
  const dias = Math.min(365, Math.max(1, Number(url.searchParams.get("dias") ?? 30) || 30));

  if (!conjunto) {
    return NextResponse.json({ erro: "conjunto desconhecido" }, { status: 400 });
  }
  if (!FORMATOS.some((f) => f.id === formato)) {
    return NextResponse.json({ erro: "formato desconhecido" }, { status: 400 });
  }

  const linhas = await buscarConjunto(supabase, conjunto.id, dias);
  const nome = nomeDoArquivo(conjunto, formato);
  const tipo = FORMATOS.find((f) => f.id === formato)!.tipo;

  const cabecalhos = {
    "Content-Type": tipo,
    // attachment com o nome: sem isto o navegador abre o CSV como texto na aba
    // em vez de baixar, e o Excel nunca entra na história.
    "Content-Disposition": `attachment; filename="${nome}"`,
    "Cache-Control": "no-store",
  };

  if (formato === "xlsx") {
    const buffer = await paraExcel(linhas, conjunto);
    return new NextResponse(new Uint8Array(buffer), { headers: cabecalhos });
  }

  const texto =
    formato === "csv"
      ? paraCsv(linhas, conjunto)
      : formato === "json"
        ? paraJson(linhas, conjunto)
        : paraXml(linhas, conjunto);

  return new NextResponse(texto, { headers: cabecalhos });
}
