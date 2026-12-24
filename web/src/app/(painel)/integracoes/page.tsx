import type { Metadata } from "next";
import Link from "next/link";
import {
  Blinds,
  Camera,
  Check,
  Coffee,
  Cpu,
  DoorOpen,
  Droplets,
  FileCode2,
  Flame,
  Gauge,
  Info,
  Lightbulb,
  Lock,
  Mic,
  Palette,
  Plug,
  PlugZap,
  Puzzle,
  Radar,
  Router,
  Terminal,
  Thermometer,
  TriangleAlert,
  Tv,
  Wind,
} from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { Comando } from "@/components/montagem";
import CodigoFonte from "@/components/codigo-fonte";
import { CODIGOS_FIRMWARE, codigosDe } from "@/lib/codigos-firmware";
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
  camera: Camera,
  "plug-zap": PlugZap,
  flame: Flame,
  router: Router,
  tv: Tv,
  "door-open": DoorOpen,
  gauge: Gauge,
  blinds: Blinds,
  droplets: Droplets,
};

const ESTADO: Record<Integracao["estado"], { rotulo: string; cor: "aceso" | "alerta" | "neutro" }> =
  {
    pronta: { rotulo: "funcionando", cor: "aceso" },
    "codigo-pronto": { rotulo: "código pronto", cor: "alerta" },
    estudo: { rotulo: "precisa de estudo", cor: "neutro" },
  };

const SECOES: { titulo: string; descricao: string; estado: Integracao["estado"] }[] = [
  {
    titulo: "Já funcionando",
    descricao: "Montado, testado e rodando hoje.",
    estado: "pronta",
  },
  {
    titulo: "Código pronto, esperando a placa",
    descricao:
      "Firmware escrito, compilando e gravável por um comando. Falta comprar o hardware — e o primeiro teste no fio, que compilar não substitui.",
    estado: "codigo-pronto",
  },
  {
    titulo: "Precisa de estudo",
    descricao: "Tecnicamente possível, mas com decisões a tomar antes.",
    estado: "estudo",
  },
];

function CartaoIntegracao({ i }: { i: Integracao }) {
  const Icone = ICONES[i.icone] ?? Puzzle;
  const est = ESTADO[i.estado];
  // O código vem do módulo gerado no build, não do disco: em produção a pasta
  // do firmware não é publicada, e ler em tempo de execução daria uma página
  // cheia de "não consegui ler" justamente para quem só tem o site.
  const grupo = i.pasta ? codigosDe(i.pasta) : undefined;

  return (
    <Cartao className="flex flex-col gap-3">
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

      {i.cuidado && (
        <p className="flex items-start gap-2 rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] p-3 text-xs leading-relaxed">
          <TriangleAlert size={14} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>{i.cuidado}</span>
        </p>
      )}

      <div className="border-t border-[var(--borda)] pt-3">
        <p className="mb-1.5 text-xs font-medium text-[var(--texto-fraco)]">O que precisa</p>
        <ul className="space-y-1">
          {i.precisa.map((p) => (
            <li key={p} className="flex items-start gap-2 text-xs text-[var(--texto-fraco)]">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--acento)]" />
              {p}
            </li>
          ))}
        </ul>
      </div>

      {(i.placas || i.alexa) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[var(--texto-fraco)]">
          {i.placas && (
            <span className="flex items-center gap-1.5">
              <Cpu size={13} className="shrink-0" />
              {i.placas.join(", ")}
            </span>
          )}
          {i.alexa && (
            <span className="flex items-center gap-1.5">
              <Mic size={13} className="shrink-0" />
              {i.alexa} no Sinric
            </span>
          )}
        </div>
      )}

      {i.gravar && (
        <div className="mt-auto space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs text-[var(--texto-fraco)]">
            <Terminal size={13} className="shrink-0" />
            {i.pasta}
          </p>
          <Comando>{i.gravar}</Comando>
          {grupo?.arquivos.map((a) => (
            <CodigoFonte
              key={a.caminho}
              titulo={a.nome}
              caminho={a.caminho}
              codigo={a.codigo}
              linhas={a.linhas}
              redigido={a.redigido}
            />
          ))}
        </div>
      )}
    </Cartao>
  );
}

export default function PaginaIntegracoes() {
  const prontos = INTEGRACOES.filter((i) => i.gravar).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Puzzle size={22} className="text-[var(--acento)]" />
          Integrações
        </h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          O que já está conectado e o que dá para acrescentar ao projeto. {prontos} aparelhos
          têm firmware pronto no repositório.
        </p>
      </div>

      {SECOES.map((s) => {
        const itens = INTEGRACOES.filter((i) => i.estado === s.estado);
        if (itens.length === 0) return null;

        return (
          <section key={s.estado}>
            <TituloSecao>{s.titulo}</TituloSecao>
            <p className="mb-3 text-sm text-[var(--texto-fraco)]">{s.descricao}</p>

            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {itens.map((i) => (
                <CartaoIntegracao key={i.nome} i={i} />
              ))}
            </div>
          </section>
        );
      })}

      <section>
        <TituloSecao
          acao={
            <span className="text-xs text-[var(--texto-fraco)]">
              {CODIGOS_FIRMWARE.reduce((n, g) => n + g.arquivos.length, 0)} arquivos
            </span>
          }
        >
          <span className="flex items-center gap-1.5">
            <FileCode2 size={13} />
            Todos os códigos de ligação
          </span>
        </TituloSecao>
        <p className="mb-3 text-sm text-[var(--texto-fraco)]">
          O firmware inteiro do projeto, sketch por sketch, incluindo os dois diagnósticos e
          as versões antigas que ficaram por histórico. Estes arquivos são copiados do
          repositório na hora do build — o que você lê aqui é o que compila e vai para a
          placa. As senhas foram apagadas: elas moram no <code>secrets.h</code>, que não
          entra em bundle nenhum.
        </p>

        <div className="space-y-5">
          {CODIGOS_FIRMWARE.map((g) => (
            <div key={g.pasta}>
              <p className="text-sm font-medium">{g.titulo}</p>
              {g.resumo && (
                <p className="mb-2 text-xs text-[var(--texto-fraco)]">{g.resumo}</p>
              )}
              <div className="space-y-2">
                {g.arquivos.map((a) => (
                  <CodigoFonte
                    key={a.caminho}
                    titulo={a.nome}
                    caminho={a.caminho}
                    codigo={a.codigo}
                    linhas={a.linhas}
                    redigido={a.redigido}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <Cartao className="space-y-3">
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            Os aparelhos novos compartilham a biblioteca{" "}
            <code className="rounded bg-[var(--superficie-2)] px-1 py-0.5 font-mono text-[0.9em]">
              AlexaIotBase
            </code>
            : Wi-Fi, MQTT, telemetria e gravação pela rede vêm prontos, e cada sketch fica só
            com o que muda. Nenhum deles altera o firmware das placas que já estão gravadas.
          </span>
        </p>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            Cada aparelho novo é uma placa a mais, com device próprio no Sinric e namespace
            MQTT próprio. O banco, o painel e o app já lidam com vários: aparecem lado a lado
            no seletor do{" "}
            <Link href="/painel" className="underline underline-offset-4">
              Painel
            </Link>
            .
          </span>
        </p>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            A conta gratuita do Sinric Pro permite três aparelhos, e a fita e a cafeteira já
            ocupam dois. Acima disso é assinar, ou deixar o device id em branco: os sketches
            funcionam sem ele, só sem voz.
          </span>
        </p>
      </Cartao>
    </div>
  );
}
