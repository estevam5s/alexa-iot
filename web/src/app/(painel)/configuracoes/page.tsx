import type { Metadata } from "next";
import { Cpu, KeyRound, Radio, ShieldAlert } from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, TituloSecao, Vazio } from "@/components/ui";
import Segredo from "@/components/segredo";
import SeletorDeSaida from "./saida";
import CredenciaisSinric from "./sinric";
import Perfil from "./perfil";
import Telegram from "./telegram";
import type { Dispositivo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Ajustes" };
export const dynamic = "force-dynamic";

export default async function PaginaConfiguracoes() {
  const supabase = await criarClienteServidor();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: perfil }, { data: dispositivos }, { data: vinculos }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single(),
    supabase.from("devices").select("*").order("criado_em").returns<Dispositivo[]>(),
    supabase
      .from("telegram_contas")
      .select("chat_id, nome, username")
      .order("vinculado_em"),
  ]);

  const brokerNavegador = process.env.NEXT_PUBLIC_MQTT_URL ?? "não configurado";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          Conta, credenciais do firmware e configuração do broker.
        </p>
      </div>

      <section>
        <TituloSecao>Conta</TituloSecao>
        <div className="space-y-4">
          <Perfil
            id={user!.id}
            nome={perfil?.nome ?? null}
            email={perfil?.email ?? user!.email ?? ""}
            avatarUrl={perfil?.avatar_url ?? null}
          />

          <Cartao>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--texto-fraco)]">Conta criada em</dt>
                <dd className="tabular-nums">
                  {perfil?.criado_em
                    ? new Date(perfil.criado_em).toLocaleDateString("pt-BR")
                    : "-"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--texto-fraco)]">Identificador</dt>
                <dd className="font-mono text-xs">{user!.id}</dd>
              </div>
            </dl>
          </Cartao>
        </div>
      </section>

      <section>
        <TituloSecao>Telegram</TituloSecao>
        <Telegram
          usuario={perfil?.email ?? user!.email ?? ""}
          vinculos={vinculos ?? []}
        />
      </section>

      <section>
        <TituloSecao>Alexa</TituloSecao>
        <CredenciaisSinric dispositivos={dispositivos ?? []} />
      </section>

      <section>
        <TituloSecao>Broker MQTT</TituloSecao>
        <Cartao className="space-y-3">
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2 text-[var(--texto-fraco)]">
                <Radio size={14} />
                Navegador
              </dt>
              <dd className="truncate font-mono text-[12px]">{brokerNavegador}</dd>
            </div>
          </dl>
          <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-3 text-sm text-[var(--texto-fraco)]">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            O broker é o Mosquitto da sua VPS, com usuário, senha e ACL por tópico. Em
            produção o navegador não fala MQTT: quem publica é o servidor, para a senha do
            broker não acabar no bundle da página. O endereço de cada aparelho fica em
            Dispositivos.
          </p>
        </Cartao>
      </section>

      <section>
        <TituloSecao>Credenciais do firmware</TituloSecao>
        {dispositivos && dispositivos.length > 0 ? (
          <div className="space-y-4">
            {dispositivos.map((d) => (
              <Cartao key={d.id} className="space-y-3">
                <h3 className="flex items-center gap-2 font-medium">
                  <Cpu size={16} className="text-[var(--acento)]" />
                  {d.nome}
                </h3>

                <div className="border-b border-[var(--borda)] pb-4">
                  <SeletorDeSaida dispositivoId={d.id} atual={d.saida} slug={d.slug} nome={d.nome} />
                </div>

                <div className="space-y-2.5">
                  <Segredo rotulo="Namespace MQTT" valor={d.mqtt_base} publico />
                  <Segredo rotulo="Token do dispositivo" valor={d.device_token} />
                  <Segredo rotulo="ID interno" valor={d.id} publico />
                  {d.sinric_device_id && (
                    <Segredo rotulo="Device ID no Sinric" valor={d.sinric_device_id} publico />
                  )}
                </div>

                <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-3 text-xs text-[var(--texto-fraco)]">
                  <KeyRound size={13} className="mt-0.5 shrink-0" />
                  O token vai no firmware e serve para gravar telemetria sem expor a chave de
                  serviço. Se vazar, gere outro com{" "}
                  <code className="font-mono">./scripts/supabase.sh</code> e regrave a placa.
                </p>
              </Cartao>
            ))}
          </div>
        ) : (
          <Cartao>
            <Vazio
              icone={<Cpu size={28} strokeWidth={1.5} />}
              titulo="Nenhum dispositivo"
              texto="Cadastre um dispositivo para gerar as credenciais."
            />
          </Cartao>
        )}
      </section>
    </div>
  );
}
