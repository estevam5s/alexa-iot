import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CircleHelp,
  ExternalLink,
  Layers,
  Lightbulb,
  Palette,
  Power,
  Sun,
  Thermometer,
  Timer,
  Workflow,
} from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import Frase from "@/components/frase";
import { DIAGNOSTICO, DICAS_DE_NOME, gruposDeVoz } from "@/lib/comandos-voz";
import { useDados } from "../lib/dados";
import { Carregando, Topo } from "../componentes/base";
import { abrirExterno } from "../lib/area-de-trabalho";

/**
 * As frases que a Alexa entende.
 *
 * Difere do painel num ponto: lá a página sempre olhava o primeiro aparelho
 * cadastrado, aqui ela segue o aparelho em foco. Com a cafeteira no projeto,
 * "fita de led" e "cafeteira" respondem a conjuntos diferentes de frases, e
 * mostrar sempre o da fita seria mentira metade do tempo.
 */

const ICONES: Record<string, typeof Power> = {
  power: Power,
  sun: Sun,
  palette: Palette,
  thermometer: Thermometer,
  timer: Timer,
  workflow: Workflow,
  layers: Layers,
};

export default function Alexa() {
  const { dispositivo, carregando } = useDados();
  if (carregando) return <Carregando />;

  const temCor = dispositivo?.saida === "ws2812";
  const nome = dispositivo?.nome.toLowerCase() ?? (temCor ? "fita rgb" : "fita de led");
  const vinculado = Boolean(dispositivo?.sinric_device_id);
  const grupos = gruposDeVoz(nome);

  const total = grupos.reduce((s, g) => s + g.frases.length, 0);
  const disponiveis = grupos
    .filter((g) => !g.precisaCor || temCor)
    .reduce((s, g) => s + g.frases.length, 0);

  return (
    <div className="space-y-8">
      <Topo
        titulo="Falar com a Alexa"
        descricao={`${disponiveis} de ${total} frases funcionam com o hardware atual. Clique para copiar.`}
      />

      {!vinculado && (
        <Cartao className="border-[var(--acento)]">
          <p className="flex items-start gap-2 text-sm">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              Este dispositivo ainda não tem um device do Sinric Pro associado. Sem isso a
              Alexa não tem o que controlar. Cadastre o Device ID em{" "}
              <Link to="/dispositivos" className="underline underline-offset-4">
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
        const indisponivel = g.precisaCor && !temCor;
        return (
          <section key={g.id}>
            <TituloSecao acao={indisponivel ? <Selo>precisa de fita endereçável</Selo> : undefined}>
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

            {indisponivel && (
              <p className="mt-2 text-xs text-[var(--texto-fraco)]">
                Com relé só existe ligar e desligar. Estas frases passam a funcionar depois de
                trocar para a fita WS2812B e mudar o tipo de saída em Ajustes.
              </p>
            )}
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
            <button
              key={l.href}
              type="button"
              onClick={() => abrirExterno(l.href)}
              className="flex items-center gap-2 text-[var(--texto)] underline underline-offset-4"
            >
              <ExternalLink size={14} className="text-[var(--texto-fraco)]" />
              {l.texto}
            </button>
          ))}
          <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-3 text-[var(--texto-fraco)]">
            <Lightbulb size={15} className="mt-0.5 shrink-0" />
            Depois de qualquer mudança de nome ou de tipo, diga "Alexa, procurar dispositivos"
            e espere os 45 segundos da busca.
          </p>
        </Cartao>
      </section>
    </div>
  );
}
