import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  CircleHelp,
  ExternalLink,
  Fan,
  Layers,
  Lightbulb,
  Mic,
  Palette,
  Power,
  Sun,
  Thermometer,
  Timer,
  Wind,
  Workflow,
} from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import Frase from "@/components/frase";
import SeletorDeDispositivo from "@/components/seletor-dispositivo";
import {
  DIAGNOSTICO,
  DICAS_DE_NOME,
  gruposDeVoz,
  TIPO_SINRIC,
  tipoDeVoz,
} from "@/lib/comandos-voz";
import type { Dispositivo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Falar com a Alexa" };
export const dynamic = "force-dynamic";

const ICONES: Record<string, typeof Power> = {
  power: Power,
  sun: Sun,
  palette: Palette,
  thermometer: Thermometer,
  timer: Timer,
  workflow: Workflow,
  layers: Layers,
  wind: Wind,
  fan: Fan,
  "circle-help": CircleHelp,
};

export default async function PaginaAlexa({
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

  // As frases dependem do aparelho, e antes esta página mostrava as da fita
  // para os três: um relé não tem cor e um ar não tem brilho, então metade da
  // lista era coisa que a Alexa recusaria.
  const lista = dispositivos ?? [];
  const dispositivo = lista.find((x) => x.id === escolhido) ?? lista[0];
  const tipo = dispositivo ? tipoDeVoz(dispositivo) : "fita";
  // O nome que vale é o do Sinric, e o do painel é o palpite mais próximo dele.
  const nome = (dispositivo?.nome ?? "fita de led").toLowerCase();
  const vinculado = Boolean(dispositivo?.sinric_device_id);
  const grupos = gruposDeVoz(nome, tipo);
  const sinric = TIPO_SINRIC[tipo];

  const total = grupos.reduce((s, g) => s + g.frases.length, 0);
  const disponiveis = grupos
    .filter((g) => !g.indisponivel)
    .reduce((s, g) => s + g.frases.length, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Mic size={22} className="text-[var(--acento)]" />
          Falar com a Alexa
        </h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          {disponiveis} de {total} frases funcionam com {dispositivo?.nome ?? "este aparelho"}.
          Clique para copiar.
        </p>
      </div>

      <SeletorDeDispositivo dispositivos={lista} atual={dispositivo?.id ?? ""} />

      {!vinculado && (
        <Cartao className="border-[var(--acento)]">
          <p className="flex items-start gap-2 text-sm">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              Este dispositivo ainda não tem um device do Sinric Pro associado. Sem isso a
              Alexa não tem o que controlar. Cadastre o Device ID em{" "}
              <Link href="/dispositivos" className="underline underline-offset-4">
                Dispositivos
              </Link>
              .
            </span>
          </p>
        </Cartao>
      )}

      <section>
        <TituloSecao>Como a Alexa chama seu dispositivo</TituloSecao>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <Cartao className="space-y-3">
            <p className="text-sm">
              Vale o nome cadastrado no portal do Sinric Pro, não o usado aqui no painel.
              Hoje ele responde por:
            </p>
            <p className="font-mono text-xl font-medium text-[var(--acento)]">{nome}</p>
            <p className="text-sm text-[var(--texto-fraco)]">
              Para mudar, renomeie no app da Alexa ou no portal do Sinric, e mande procurar
              dispositivos de novo.
            </p>
            <div className="border-t border-[var(--borda)] pt-3">
              <p className="text-xs font-medium text-[var(--texto-fraco)]">
                Tipo no Sinric Pro
              </p>
              <p className="mt-0.5 font-mono text-sm">{sinric.nome}</p>
              <p className="mt-1.5 text-xs text-[var(--texto-fraco)]">{sinric.porque}</p>
            </div>
          </Cartao>

          <Cartao>
            <h3 className="mb-2 text-sm font-medium">Escolhendo um bom nome</h3>
            <ul className="space-y-1.5">
              {DICAS_DE_NOME.map((d) => (
                <li key={d} className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--acento)]" />
                  {d}
                </li>
              ))}
            </ul>
          </Cartao>
        </div>
      </section>

      {grupos.map((g) => {
        const Icone = ICONES[g.icone] ?? Power;
        const indisponivel = Boolean(g.indisponivel);
        return (
          <section key={g.id}>
            <TituloSecao
              acao={indisponivel ? <Selo>{g.indisponivel}</Selo> : undefined}
            >
              <span className="flex items-center gap-1.5">
                <Icone size={13} />
                {g.titulo}
              </span>
            </TituloSecao>

            <p className="mb-3 text-sm text-[var(--texto-fraco)]">{g.descricao}</p>

            <div className={indisponivel ? "opacity-45" : undefined}>
              <div className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
                {g.frases.map((f) => (
                  <Frase key={f} texto={f} />
                ))}
              </div>
            </div>


          </section>
        );
      })}

      <section>
        <TituloSecao>Quando ela não responde</TituloSecao>
        <div className="grid gap-3 2xl:grid-cols-2">
          {DIAGNOSTICO.map((p) => (
            <Cartao key={p.sintoma} className="space-y-2">
              <p className="flex items-start gap-2 font-medium">
                <CircleHelp size={16} className="mt-0.5 shrink-0 text-[var(--acento)]" />
                <span className="italic">{p.sintoma}</span>
              </p>
              <p className="text-sm text-[var(--texto-fraco)]">{p.causa}</p>
              <p className="text-sm">{p.acao}</p>
            </Cartao>
          ))}
        </div>
      </section>

      <section>
        <TituloSecao>Links</TituloSecao>
        <Cartao className="space-y-2 text-sm">
          {[
            {
              href: "https://www.amazon.com.br/HOME-Sinric-Pro/dp/B07ZT5VDT8",
              texto: "Skill Sinric Pro na loja da Amazon",
            },
            { href: "https://portal.sinric.pro", texto: "Portal do Sinric Pro" },
          ].map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-[var(--texto)] underline underline-offset-4"
            >
              <ExternalLink size={14} className="text-[var(--texto-fraco)]" />
              {l.texto}
            </a>
          ))}
          <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-3 text-[var(--texto-fraco)]">
            <Lightbulb size={15} className="mt-0.5 shrink-0" />
            Depois de qualquer mudança de nome ou de tipo, diga "Alexa, procurar
            dispositivos" e espere os 45 segundos da busca.
          </p>
        </Cartao>
      </section>
    </div>
  );
}
