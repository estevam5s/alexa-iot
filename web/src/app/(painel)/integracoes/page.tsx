import type { Metadata } from "next";
import Link from "next/link";
import {
  Check,
  Coffee,
  Info,
  Lightbulb,
  Lock,
  Palette,
  Plug,
  Puzzle,
  Radar,
  Thermometer,
  Wind,
} from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { INTEGRACOES, type Integracao } from "@/lib/projeto";

export const metadata: Metadata = { title: "Integrações" };

const ICONES: Record<string, typeof Lightbulb> = {
  lightbulb: Lightbulb,
  palette: Palette,
  coffee: Coffee,
  wind: Wind,
  thermometer: Thermometer,
  plug: Plug,
  lock: Lock,
  radar: Radar,
};

const ESTADO: Record<
  Integracao["estado"],
  { rotulo: string; cor: "aceso" | "alerta" | "neutro" }
> = {
  pronta: { rotulo: "funcionando", cor: "aceso" },
  possivel: { rotulo: "dá para fazer", cor: "alerta" },
  estudo: { rotulo: "precisa de estudo", cor: "neutro" },
};

export default function PaginaIntegracoes() {
  const porEstado = (e: Integracao["estado"]) => INTEGRACOES.filter((i) => i.estado === e);

  const secoes: { titulo: string; descricao: string; estado: Integracao["estado"] }[] = [
    {
      titulo: "Já funcionando",
      descricao: "Montado, testado e rodando hoje.",
      estado: "pronta",
    },
    {
      titulo: "Dá para fazer",
      descricao: "O caminho está claro, falta montar o hardware.",
      estado: "possivel",
    },
    {
      titulo: "Precisa de estudo",
      descricao: "Tecnicamente possível, mas com decisões a tomar antes.",
      estado: "estudo",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Puzzle size={22} className="text-[var(--acento)]" />
          Integrações
        </h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          O que já está conectado e o que dá para acrescentar ao projeto.
        </p>
      </div>

      {secoes.map((s) => {
        const itens = porEstado(s.estado);
        if (itens.length === 0) return null;

        return (
          <section key={s.estado}>
            <TituloSecao>{s.titulo}</TituloSecao>
            <p className="mb-3 text-sm text-[var(--texto-fraco)]">{s.descricao}</p>

            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {itens.map((i) => {
                const Icone = ICONES[i.icone] ?? Puzzle;
                const est = ESTADO[i.estado];
                return (
                  <Cartao key={i.nome} className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <Icone size={19} className="shrink-0 text-[var(--acento)]" />
                        <span className="font-medium">{i.nome}</span>
                      </span>
                      <Selo cor={est.cor}>
                        {i.estado === "pronta" && <Check size={11} />}
                        {est.rotulo}
                      </Selo>
                    </div>

                    <p className="text-sm">{i.resumo}</p>
                    <p className="text-sm text-[var(--texto-fraco)]">{i.comoFunciona}</p>

                    <div className="mt-auto border-t border-[var(--borda)] pt-3">
                      <p className="mb-1.5 text-xs font-medium text-[var(--texto-fraco)]">
                        O que precisa
                      </p>
                      <ul className="space-y-1">
                        {i.precisa.map((p) => (
                          <li
                            key={p}
                            className="flex items-start gap-2 text-xs text-[var(--texto-fraco)]"
                          >
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--acento)]" />
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Cartao>
                );
              })}
            </div>
          </section>
        );
      })}

      <Cartao className="space-y-3">
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            Cada aparelho novo é um ESP32 a mais, com device próprio no Sinric e namespace
            MQTT próprio. O banco, o painel e o app já lidam com vários: aparecem lado a
            lado no seletor do{" "}
            <Link href="/painel" className="underline underline-offset-4">
              Painel
            </Link>
            .
          </span>
        </p>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            A conta gratuita do Sinric Pro permite três aparelhos. Acima disso é preciso
            assinar, ou controlar os extras só pelo painel e pelo app, sem voz.
          </span>
        </p>
      </Cartao>
    </div>
  );
}
