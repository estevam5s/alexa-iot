import type { Metadata } from "next";
import { CalendarClock, CircuitBoard, Info, Sparkles } from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, TituloSecao, Vazio } from "@/components/ui";
import SeletorDeDispositivo from "@/components/seletor-dispositivo";
import FormAgendamento from "./form-agendamento";
import ListaAgendamentos from "./lista-agendamentos";
import Cenas from "./cenas";
import type { Agendamento, Cena, Dispositivo, Efeito } from "@/lib/tipos";

export const metadata: Metadata = { title: "Agenda" };
export const dynamic = "force-dynamic";

export default async function PaginaAgenda({
  searchParams,
}: {
  searchParams: Promise<{ d?: string }>;
}) {
  const { d: escolhido } = await searchParams;
  const supabase = await criarClienteServidor();

  const { data: dispositivos } = await supabase
    .from("devices")
    .select("*")
    .order("criado_em")
    .returns<Dispositivo[]>();

  const lista = dispositivos ?? [];
  // Antes esta página pegava `dispositivos[0]` e pronto: quem tinha três
  // aparelhos só conseguia agendar o primeiro, e nada na tela dizia isso. A
  // agenda no banco sempre soube de qualquer device_id — era a tela que
  // decidia por conta própria.
  const dispositivo = lista.find((x) => x.id === escolhido) ?? lista[0];

  if (!dispositivo) {
    return (
      <Cartao>
        <Vazio
          icone={<CircuitBoard size={32} strokeWidth={1.5} />}
          titulo="Nenhum dispositivo"
          texto="Cadastre o ESP32 para poder agendar e criar cenas."
        />
      </Cartao>
    );
  }

  const [{ data: agendamentos }, { data: cenas }, { data: efeitos }] = await Promise.all([
    supabase
      .from("schedules")
      .select("*")
      .eq("device_id", dispositivo.id)
      .order("horario")
      .returns<Agendamento[]>(),
    supabase
      .from("scenes")
      .select("*")
      .eq("device_id", dispositivo.id)
      .order("ordem")
      .returns<Cena[]>(),
    supabase.from("effects").select("*").order("ordem").returns<Efeito[]>(),
  ]);

  const temCor = dispositivo.saida === "ws2812";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <CalendarClock size={22} className="text-[var(--acento)]" />
          Agenda e cenas
        </h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          Horários em que {dispositivo.nome} liga sozinho, e ajustes salvos para aplicar num
          toque. Cada aparelho tem a agenda dele.
        </p>
      </div>

      <SeletorDeDispositivo dispositivos={lista} atual={dispositivo.id} />

      <section>
        <TituloSecao>Cenas</TituloSecao>
        <Cenas
          dispositivo={dispositivo}
          cenas={cenas ?? []}
          efeitos={efeitos ?? []}
          temCor={temCor}
        />
      </section>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section>
          <TituloSecao>Agendamentos</TituloSecao>
          <ListaAgendamentos agendamentos={agendamentos ?? []} />
        </section>

        <section>
          <TituloSecao>Novo agendamento</TituloSecao>
          <Cartao>
            <FormAgendamento
              dispositivoId={dispositivo.id}
              temCor={temCor}
              efeitos={efeitos ?? []}
            />
          </Cartao>
        </section>
      </div>

      <Cartao className="space-y-2">
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          Quem executa os agendamentos é o banco, com um cron que roda a cada minuto. Eles
          valem mesmo com o navegador fechado e o celular desligado. O horário é o de
          Brasília.
        </p>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          Cenas são aplicadas na hora, do navegador. Elas não disparam sozinhas: para isso,
          crie um agendamento.
        </p>
      </Cartao>
    </div>
  );
}
