import type { Metadata } from "next";
import { Check, CircuitBoard, Cpu, Minus, Terminal, TriangleAlert } from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { Comando } from "@/components/montagem";
import {
  ARQUITETURAS_COMPILADAS,
  CAPACIDADES,
  COMO_ACRESCENTAR,
  PLATAFORMAS,
  PLATAFORMAS_COMPILADAS,
  ROTULO_SUPORTE,
  type Plataforma,
  type SuporteDePlaca,
} from "@/lib/plataformas";

export const metadata: Metadata = { title: "Placas" };

const COR_DO_SELO: Record<SuporteDePlaca, "aceso" | "alerta" | "neutro" | "apagado"> = {
  em_producao: "aceso",
  gravada: "alerta",
  compila: "neutro",
  prevista: "neutro",
  sem_rede: "apagado",
};

/**
 * O que roda em qual placa.
 *
 * Esta página existe porque a resposta mudou. Durante quase todo o projeto ela
 * era "ESP32", e estava certa: era a única placa da gaveta. Quando um Arduino
 * UNO R4 WiFi apareceu na mesa, ficou claro que a dependência não era do
 * projeto — era de umas quinze linhas espalhadas pela biblioteca comum, que
 * chamavam a API da Espressif no meio da lógica de MQTT.
 *
 * A tabela abaixo é a mesma distinção que a rota `/integracoes` faz entre
 * "compila" e "funciona", aplicada a placa em vez de aparelho. Um "sim" aqui
 * quer dizer que existe binário; o selo de cima é que diz se alguém já ligou.
 */
export default function Placas() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 text-xl font-semibold">
          <CircuitBoard size={20} className="text-[var(--acento)]" />
          Placas
        </h1>
        <p className="max-w-3xl text-sm text-[var(--texto-fraco)]">
          O aparelho não é o chip. Painel, aplicativo, broker e banco nunca souberam qual placa
          está do outro lado — quem sabia era a biblioteca comum do firmware, e isso virou um
          arquivo só. Hoje o mesmo aparelho compila para{" "}
          <strong className="text-[var(--texto)]">
            {ARQUITETURAS_COMPILADAS.length} arquiteturas
          </strong>{" "}
          diferentes, e o que cada placa deixa de fazer está escrito aqui em vez de descoberto
          depois.
        </p>
      </header>

      <section>
        <TituloSecao>As placas</TituloSecao>
        <div className="grid gap-4 lg:grid-cols-2">
          {PLATAFORMAS.map((p) => (
            <CartaoDePlaca key={p.slug} placa={p} />
          ))}
        </div>
      </section>

      <section>
        <TituloSecao>O que funciona em cada uma</TituloSecao>
        <Cartao className="overflow-x-auto p-0">
          <table className="w-full min-w-[46rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--borda)]">
                <th className="p-3 text-left font-medium">Capacidade</th>
                {PLATAFORMAS_COMPILADAS.map((p) => (
                  <th key={p.slug} className="p-3 text-left font-medium">
                    {p.nome.split(" (")[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CAPACIDADES.map((c) => (
                <tr key={c.chave} className="border-b border-[var(--borda)] last:border-0">
                  <td className="p-3 align-top">
                    <p className="font-medium">{c.nome}</p>
                    <p className="mt-0.5 max-w-xs text-xs text-[var(--texto-fraco)]">
                      {c.explica}
                    </p>
                  </td>
                  {PLATAFORMAS_COMPILADAS.map((p) => (
                    <td key={p.slug} className="p-3 align-top">
                      {p[c.chave] ? (
                        <Check size={16} className="text-[var(--aceso)]" />
                      ) : (
                        <Minus size={16} className="text-[var(--texto-fraco)]" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Cartao>
        <p className="mt-2 text-xs text-[var(--texto-fraco)]">
          A tabela só lista as placas para as quais já saiu binário aqui. As previstas
          aparecem nos cartões acima com o selo delas — uma coluna de &quot;sim&quot; para
          quem ninguém compilou prometeria com a mesma confiança de quem está em produção.
        </p>
        <p className="mt-1.5 text-xs text-[var(--texto-fraco)]">
          Os dois traços do UNO R4 WiFi não são trabalho por fazer. A SinricPro, que leva a voz
          direto ao firmware, declara suportar esp8266, esp32 e rp2040 — e o ArduinoOTA vem no
          core do ESP. Nas duas, o que falta é do lado da biblioteca de terceiros, não do lado
          desta placa. O comando pelo painel continua igual, porque esse caminho é MQTT.
        </p>
      </section>

      <section>
        <TituloSecao>Acrescentar uma placa</TituloSecao>
        <div className="grid gap-4 md:grid-cols-2">
          {COMO_ACRESCENTAR.map((c, i) => (
            <Cartao key={c.passo} className="space-y-1.5">
              <p className="flex items-center gap-2 text-sm font-medium">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--superficie-2)] text-xs">
                  {i + 1}
                </span>
                {c.passo}
              </p>
              <p className="text-xs leading-relaxed text-[var(--texto-fraco)]">{c.detalhe}</p>
            </Cartao>
          ))}
        </div>
        <Cartao className="mt-4 space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Terminal size={15} className="text-[var(--acento)]" />
            Onde mexer
          </p>
          <Comando>firmware/integracoes/biblioteca/AlexaIotBase/src/placas.h</Comando>
          <p className="text-xs text-[var(--texto-fraco)]">
            O teste de que a separação está certa é este: se você precisar abrir a{" "}
            <code className="rounded bg-[var(--superficie-2)] px-1 py-0.5 font-mono">
              AlexaIotBase.h
            </code>{" "}
            para acrescentar uma placa, a separação está errada.
          </p>
        </Cartao>
      </section>
    </div>
  );
}

function CartaoDePlaca({ placa }: { placa: Plataforma }) {
  const semRede = placa.suporte === "sem_rede";

  return (
    <Cartao className={semRede ? "space-y-3 opacity-75" : "space-y-3"}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 font-medium">
            <Cpu size={16} className="shrink-0 text-[var(--texto-fraco)]" />
            {placa.nome}
          </h3>
          <p className="mt-1 text-xs text-[var(--texto-fraco)]">{placa.mcu}</p>
        </div>
        <Selo cor={COR_DO_SELO[placa.suporte]}>{ROTULO_SUPORTE[placa.suporte]}</Selo>
      </div>

      <p className="text-sm leading-relaxed text-[var(--texto-fraco)]">{placa.situacao}</p>

      {placa.forte && (
        <p className="text-sm leading-relaxed">
          <span className="font-medium">O que ela tem de bom: </span>
          <span className="text-[var(--texto-fraco)]">{placa.forte}</span>
        </p>
      )}

      {placa.limite && (
        <p className="flex gap-2 text-sm leading-relaxed text-[var(--texto-fraco)]">
          <TriangleAlert size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>{placa.limite}</span>
        </p>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-[var(--borda)] pt-3 text-xs">
        <div className="flex justify-between gap-2">
          <dt className="text-[var(--texto-fraco)]">RAM</dt>
          <dd className="font-mono">{placa.ramKb} KB</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[var(--texto-fraco)]">arquitetura</dt>
          <dd className="font-mono">{placa.arquitetura}</dd>
        </div>
      </dl>

      {!semRede && placa.fqbn && (
        <div className="space-y-1">
          <p className="text-xs text-[var(--texto-fraco)]">FQBN</p>
          <Comando>{placa.fqbn}</Comando>
        </div>
      )}

      {placa.onde && (
        <p className="font-mono text-xs text-[var(--texto-fraco)]">{placa.onde}</p>
      )}
    </Cartao>
  );
}
