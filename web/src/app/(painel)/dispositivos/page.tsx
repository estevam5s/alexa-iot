import type { Metadata } from "next";
import { Cpu, Info } from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, TituloSecao, Vazio } from "@/components/ui";
import CartaoDispositivo from "./cartao";
import NovoDispositivo from "./novo";
import ReconhecerPlaca from "@/components/reconhecer-placa";
import type { Dispositivo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Dispositivos" };
export const dynamic = "force-dynamic";

export default async function PaginaDispositivos() {
  const supabase = await criarClienteServidor();
  await supabase.rpc("marcar_offline", { p_minutos: 3 });

  const { data: dispositivos } = await supabase
    .from("devices")
    .select("*")
    .order("criado_em")
    .returns<Dispositivo[]>();

  const lista = dispositivos ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dispositivos</h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          Cadastre, configure a rede e as credenciais, e gere o secrets.h sem editar arquivo
          à mão.
        </p>
      </div>

      {lista.length === 0 ? (
        <Cartao>
          <Vazio
            icone={<Cpu size={32} strokeWidth={1.5} />}
            titulo="Nenhum dispositivo"
            texto="Cadastre o primeiro abaixo para gerar as credenciais do firmware."
          />
        </Cartao>
      ) : (
        <section>
          <TituloSecao>Cadastrados</TituloSecao>
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {lista.map((d) => (
              <CartaoDispositivo key={d.id} dispositivo={d} />
            ))}
          </div>
        </section>
      )}

      <section>
        <TituloSecao>Reconhecer a placa</TituloSecao>
        <ReconhecerPlaca />
      </section>

      <NovoDispositivo />

      <Cartao>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            O que você salva aqui é a configuração desejada. O firmware continua com a cópia
            que está gravada na placa: depois de mudar a rede ou as credenciais, gere o
            secrets.h pelo botão do cartão e regrave.
          </span>
        </p>
      </Cartao>
    </div>
  );
}
