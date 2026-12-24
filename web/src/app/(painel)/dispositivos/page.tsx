import type { Metadata } from "next";
import { Cpu, Info, TriangleAlert } from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, TituloSecao, Vazio } from "@/components/ui";
import CartaoDispositivo from "./cartao";
import NovoDispositivo from "./novo";
import ReconhecerPlaca from "@/components/reconhecer-placa";
import type { Dispositivo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Dispositivos" };
export const dynamic = "force-dynamic";

// Sem `searchParams`: o `?d=` existia para dizer de qual aparelho era a seção
// de Wi-Fi, e essa seção virou parte do "Configurar" de cada cartão. A página
// mostra todos os aparelhos, então não há mais um "selecionado" aqui.
export default async function PaginaDispositivos() {
  const supabase = await criarClienteServidor();
  await supabase.rpc("marcar_offline", { p_minutos: 3 });

  const { data: dispositivos } = await supabase
    .from("devices")
    .select("*")
    .order("criado_em")
    .returns<Dispositivo[]>();

  const lista = dispositivos ?? [];

  // A varredura de redes saiu daqui junto com a seção: ela agora mora dentro do
  // "Configurar" de cada aparelho, que é onde a pergunta "qual aparelho?" já
  // está respondida. Buscar a lista anterior aqui carregaria, em toda visita à
  // página, uma varredura que só interessa a quem abre a configuração de um
  // aparelho — e que estaria velha de qualquer forma.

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

      <Cartao className="space-y-3">
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            <b className="text-[var(--texto)]">Rede Wi-Fi, credenciais do Sinric e broker
            aplicam sozinhos.</b>{" "}
            A placa pergunta ao banco a cada minuto, grava o que mudou e reinicia. O cartão
            avisa quando ela confirmar que está usando.
          </span>
        </p>

        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <TriangleAlert size={15} className="mt-0.5 shrink-0 text-[var(--perigo)]" />
          <span>
            <b className="text-[var(--texto)]">Cadastre a rede nova antes de trocar de
            roteador.</b>{" "}
            A placa só descobre a rede nova enquanto ainda alcança a internet pela antiga. Se
            a rede cair primeiro, ela abre um Wi-Fi próprio chamado{" "}
            <code className="text-xs">luz-esp32-XXXX</code>: conecte pelo celular e escolha a
            rede por lá.
          </span>
        </p>

        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Cpu size={15} className="mt-0.5 shrink-0" />
          <span>
            O <b className="text-[var(--texto)]">pino de dados</b> é a exceção: a biblioteca
            da fita resolve esse pino na compilação, então trocá-lo exige gerar o secrets.h
            pelo botão do cartão e regravar. O número de LEDs muda sozinho, até o limite
            compilado.
          </span>
        </p>
      </Cartao>
    </div>
  );
}
