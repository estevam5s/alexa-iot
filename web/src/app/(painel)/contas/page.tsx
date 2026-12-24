import type { Metadata } from "next";
import Link from "next/link";
import { ShieldOff, Users } from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, TituloSecao, Vazio } from "@/components/ui";
import GerenciarContas, { type Conta } from "@/components/contas";

export const metadata: Metadata = { title: "Contas" };
export const dynamic = "force-dynamic";

export default async function PaginaContas() {
  const supabase = await criarClienteServidor();

  // A checagem é do banco, não daqui. `eh_admin()` lê o `auth.uid()` da sessão,
  // e é a mesma função que as políticas de RLS usam — então esconder o botão e
  // proteger o dado não são duas verdades diferentes.
  const { data: admin } = await supabase.rpc("eh_admin");

  if (!admin) {
    return (
      <div className="space-y-6">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Users size={22} className="text-[var(--acento)]" />
          Contas
        </h1>
        <Cartao>
          <Vazio
            icone={<ShieldOff size={32} strokeWidth={1.5} />}
            titulo="Esta página é de administrador"
            texto="Sua conta não administra o sistema. Se você acha que deveria, peça a quem administra para marcar o seu perfil."
          />
        </Cartao>
      </div>
    );
  }

  // `returns<Conta[]>()` não serve aqui: os tipos gerados não sabem que esta
  // função devolve tabela, e o helper acusa "cannot cast single object to
  // array". A conversão explícita é o mesmo que ele faria, e cabe num lugar só.
  const { data } = await supabase.rpc("listar_contas");
  const contas = (data ?? []) as unknown as Conta[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Users size={22} className="text-[var(--acento)]" />
          Contas
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--texto-fraco)]">
          Crie contas e escolha quais projetos cada uma recebe. Enviar um projeto cria o
          dispositivo na conta da pessoa, com token e endereço MQTT próprios — ela entra, vê o
          projeto dela e grava a placa.
        </p>
      </div>

      <GerenciarContas contas={contas} />

      <section>
        <TituloSecao>O que o envio faz, exatamente</TituloSecao>
        <Cartao className="space-y-2 text-sm text-[var(--texto-fraco)]">
          <p>
            Cria uma linha em <code>devices</code> na conta escolhida, com o pino, o tipo de
            saída e o tipo de carga que o firmware daquele projeto espera. O{" "}
            <code>device_token</code> e o namespace MQTT são sorteados por aparelho: o tópico
            é o endereço da placa no broker, e se fosse previsível qualquer um que soubesse o
            nome do projeto publicaria comandos na casa alheia.
          </p>
          <p>
            O que o envio <span className="font-medium text-[var(--texto)]">não</span> faz é
            gravar placa nenhuma. Quem recebe abre{" "}
            <Link href="/dispositivos" className="underline underline-offset-4">
              Dispositivos
            </Link>
            , gera o <code>secrets.h</code> da placa dela e roda o comando de gravação — que
            aparece no cartão de cada projeto.
          </p>
          <p>
            Remover um projeto apaga o dispositivo junto. Se a pessoa já tiver gravado uma
            placa com aquele token, a placa passa a receber{" "}
            <code>token invalido</code> na telemetria — o que é o comportamento certo, mas
            vale avisar antes.
          </p>
        </Cartao>
      </section>
    </div>
  );
}
