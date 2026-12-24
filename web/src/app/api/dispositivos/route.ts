import { NextResponse } from "next/server";
import { clienteAutenticado } from "@/lib/supabase/api";
import type { Dispositivo } from "@/lib/tipos";

/** Lista os dispositivos do usuário logado, sem expor o token do firmware. */
export async function GET(request: Request) {
  const { supabase, userId } = await clienteAutenticado(request);

  if (!userId) {
    return NextResponse.json({ erro: "não autenticado" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("devices")
    .select("id, nome, slug, descricao, placa, mqtt_base, status, ligado, ultimo_contato, ip_local")
    .order("criado_em")
    .returns<Partial<Dispositivo>[]>();

  if (error) {
    return NextResponse.json({ erro: error.message }, { status: 500 });
  }

  return NextResponse.json({ dispositivos: data ?? [] });
}
