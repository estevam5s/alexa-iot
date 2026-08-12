import Link from "next/link";
import {
  ArrowRight,
  Cable,
  CircuitBoard,
  Cpu,
  Database,
  Gauge,
  History,
  Lightbulb,
  Mic,
  Radio,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Botao } from "@/components/ui";
import { MarcaComNome } from "@/components/marca";

export default async function Landing() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_85%,transparent)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center">
            <MarcaComNome tamanho={30} />
          </Link>
          <nav className="flex items-center gap-1">
            <Link
              href="#como-funciona"
              className="hidden rounded-lg px-3 py-2 text-sm text-[var(--texto-fraco)] hover:text-[var(--texto)] sm:block"
            >
              Como funciona
            </Link>
            <Link
              href="#ligacao"
              className="hidden rounded-lg px-3 py-2 text-sm text-[var(--texto-fraco)] hover:text-[var(--texto)] sm:block"
            >
              Ligação
            </Link>
            {user ? (
              <Link href="/painel">
                <Botao variante="primario">Abrir painel</Botao>
              </Link>
            ) : (
              <>
                <Link href="/entrar">
                  <Botao variante="sutil">Entrar</Botao>
                </Link>
                <Link href="/cadastrar">
                  <Botao variante="primario">Criar conta</Botao>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        {/* ---------------------------------------------------------- capa */}
        <section className="grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <p className="mb-4 flex items-center gap-2 text-sm text-[var(--texto-fraco)]">
              <CircuitBoard size={15} />
              ESP32 Freenove WROOM, relé ou fita endereçável WS2812B
            </p>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              A fita de LED do laboratório,
              <br />
              <span className="text-[var(--acento)]">no comando de voz</span> e no navegador.
            </h1>
            <p className="mt-5 max-w-lg text-[var(--texto-fraco)]">
              Projeto de estágio que liga uma fita de LED a três caminhos de controle ao
              mesmo tempo: a Alexa, este painel e uma API. Os três compartilham o mesmo
              estado, então o que você faz em um aparece nos outros na hora. Com fita
              endereçável, também entram cor, brilho e efeitos.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={user ? "/painel" : "/cadastrar"}>
                <Botao variante="primario">
                  {user ? "Ir para o painel" : "Começar agora"}
                  <ArrowRight size={16} />
                </Botao>
              </Link>
              <Link href="#ligacao">
                <Botao>
                  <Cable size={16} />
                  Ver a ligação
                </Botao>
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--borda)] bg-[var(--superficie)] p-6">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-sm font-medium">Fita de LED</span>
              <span className="flex items-center gap-1.5 text-xs text-[var(--aceso)]">
                <span className="size-2 rounded-full bg-[var(--aceso)] pulsando" />
                online
              </span>
            </div>
            <div className="flex items-center justify-center rounded-xl bg-[var(--superficie-2)] py-10">
              <Lightbulb size={64} className="text-[var(--acento)]" strokeWidth={1.25} />
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              {[
                ["Latência do comando", "menos de 1 s"],
                ["Caminho", "MQTT sobre WebSocket"],
                ["Estado", "persistido no Supabase"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-[var(--texto-fraco)]">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* -------------------------------------------------- como funciona */}
        <section id="como-funciona" className="border-t border-[var(--borda)] py-16">
          <h2 className="text-2xl font-semibold tracking-tight">Três caminhos, um estado</h2>
          <p className="mt-2 max-w-xl text-[var(--texto-fraco)]">
            O ESP32 mantém a conexão aberta de dentro da rede para fora, então nada precisa
            ser exposto no roteador de casa.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                icone: Mic,
                titulo: "Voz pela Alexa",
                texto:
                  "A skill do Sinric Pro entrega o comando na nuvem, que repassa para a placa por WebSocket.",
              },
              {
                icone: Radio,
                titulo: "MQTT em tempo real",
                texto:
                  "O painel publica no broker e o ESP32 recebe na hora. O estado volta retido, então a página abre já sabendo o que está aceso.",
              },
              {
                icone: Database,
                titulo: "Histórico no Supabase",
                texto:
                  "Cada comando, leitura de telemetria e queda de conexão vira uma linha no banco, com RLS por usuário.",
              },
            ].map(({ icone: Icone, titulo, texto }) => (
              <div
                key={titulo}
                className="rounded-xl border border-[var(--borda)] bg-[var(--superficie)] p-5"
              >
                <Icone size={20} className="text-[var(--acento)]" />
                <h3 className="mt-3 font-medium">{titulo}</h3>
                <p className="mt-1.5 text-sm text-[var(--texto-fraco)]">{texto}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------- ligação */}
        <section id="ligacao" className="border-t border-[var(--borda)] py-16">
          <h2 className="text-2xl font-semibold tracking-tight">O que ligar onde</h2>
          <p className="mt-2 max-w-xl text-[var(--texto-fraco)]">
            A pinagem completa, com o motivo de cada escolha, fica dentro do painel. O
            resumo é este.
          </p>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--borda)] text-left text-[var(--texto-fraco)]">
                  <th className="pb-2 pr-4 font-medium">Pino do ESP32</th>
                  <th className="pb-2 pr-4 font-medium">Vai para</th>
                  <th className="pb-2 font-medium">Função</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["GPIO26", "IN do módulo relé", "Aciona o relé"],
                  ["5V (VIN)", "VCC do módulo relé", "Alimenta a bobina"],
                  ["GND", "GND do relé e da fonte", "Referência comum"],
                  ["COM do relé", "Positivo da fonte 12V", "Entrada de potência"],
                  ["NO do relé", "Positivo da fita", "Saída chaveada"],
                ].map(([pino, destino, funcao]) => (
                  <tr key={pino} className="border-b border-[var(--borda)]">
                    <td className="py-2.5 pr-4 font-mono text-[13px]">{pino}</td>
                    <td className="py-2.5 pr-4">{destino}</td>
                    <td className="py-2.5 text-[var(--texto-fraco)]">{funcao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
            <ShieldCheck size={16} className="mt-0.5 shrink-0" />
            Use sempre o contato NO, nunca o NC. Assim a fita fica apagada se o ESP32
            estiver desligado ou reiniciando.
          </p>
        </section>

        {/* ------------------------------------------------------ recursos */}
        <section className="border-t border-[var(--borda)] py-16">
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {[
              { icone: Gauge, t: "Telemetria ao vivo", d: "Sinal Wi-Fi, memória livre e tempo ligado, atualizados pelo próprio dispositivo." },
              { icone: History, t: "Linha do tempo", d: "Todo comando fica registrado com origem: painel, voz, API ou automação." },
              { icone: Wifi, t: "Presença confiável", d: "O Last Will do MQTT avisa o painel mesmo quando a placa cai sem se despedir." },
              { icone: Cpu, t: "Pinagem versionada", d: "A ligação de cada fio vive no banco e aparece no painel, não num papel solto." },
            ].map(({ icone: Icone, t, d }) => (
              <div key={t} className="flex gap-3">
                <Icone size={18} className="mt-0.5 shrink-0 text-[var(--acento)]" />
                <div>
                  <h3 className="font-medium">{t}</h3>
                  <p className="text-sm text-[var(--texto-fraco)]">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--borda)] py-8">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 text-sm text-[var(--texto-fraco)] sm:flex-row sm:justify-between">
          <span>Projeto de estágio, 2026.</span>
          <span>ESP32 Freenove WROOM, Next.js, Supabase e MQTT.</span>
        </div>
      </footer>
    </div>
  );
}
