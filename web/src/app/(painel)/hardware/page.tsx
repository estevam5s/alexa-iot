import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Box,
  Cable,
  CircuitBoard,
  Info,
  Package,
  ShoppingCart,
  Terminal,
  UploadCloud,
  Wrench,
  Zap,
} from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Cartao, Selo, TituloSecao, Vazio } from "@/components/ui";
import DiagramaLigacao from "@/components/diagrama";
import Maquete from "@/components/maquete";
import OndeComprar from "@/components/onde-comprar";
import AtualizarPlaca from "@/components/atualizar-placa";
import { Comando, FotoMontagem, Passo, Sintoma } from "@/components/montagem";
import SeletorDeDispositivo from "@/components/seletor-dispositivo";
import {
  MATERIAIS_AR,
  MATERIAIS_CORTINA,
  MATERIAIS_AR_RELE,
  MATERIAIS_RELE,
  MATERIAIS_TOMADA,
  MATERIAIS_WS2811,
  MATERIAIS_WS2812,
  PASSOS_AR,
  PASSOS_CORTINA,
  PASSOS_AR_RELE,
  PASSOS_RELE,
  PASSOS_TOMADA,
  PASSOS_WS2811,
  PASSOS_WS2812,
  SINTOMAS_AR,
  SINTOMAS_CORTINA,
  SINTOMAS_AR_RELE,
  SINTOMAS_RELE,
  SINTOMAS_TOMADA,
  SINTOMAS_WS2812,
} from "@/lib/guia-montagem";
import { acharFita } from "@/lib/fitas";
import type { Dispositivo, Pino } from "@/lib/tipos";

export const metadata: Metadata = { title: "Ligação" };
export const dynamic = "force-dynamic";

const CORES_TIPO: Record<Pino["tipo"], { rotulo: string; cor: "neutro" | "aceso" | "alerta" }> = {
  sinal: { rotulo: "sinal", cor: "neutro" },
  alimentacao: { rotulo: "alimentação", cor: "alerta" },
  terra: { rotulo: "terra", cor: "neutro" },
  potencia: { rotulo: "potência", cor: "alerta" },
};

export default async function PaginaHardware({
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
  const dispositivo = lista.find((x) => x.id === escolhido) ?? lista[0];

  if (!dispositivo) {
    return (
      <Cartao>
        <Vazio
          icone={<CircuitBoard size={32} strokeWidth={1.5} />}
          titulo="Nenhum dispositivo cadastrado"
          texto="A pinagem aparece aqui depois que você cadastrar o ESP32."
        />
      </Cartao>
    );
  }

  const { data: pinos } = await supabase
    .from("device_pins")
    .select("*")
    .eq("device_id", dispositivo.id)
    .eq("saida", dispositivo.saida)
    .order("ordem")
    .returns<Pino[]>();

  const listaPinos = pinos ?? [];
  const ehFita = dispositivo.saida === "ws2812";
  // O ar-condicionado está cadastrado com saída "rele" porque a saída dele é
  // digital, mas a montagem que interessa é a de infravermelho. O slug é o que
  // distingue — e é por ele que a página troca material, passos e maquete.
  const ehAr = dispositivo.slug === "ar-condicionado";
  // A cortina é o mesmo caso do ar: cadastrada como saída "rele" porque o pino
  // é digital, mas a montagem é outra — e a placa também, que é a primeira do
  // projeto que não é ESP32.
  const ehCortina = dispositivo.slug === "cortina";
  // Rede elétrica muda material, passo a passo e diagnóstico: o lado de
  // controle é igual, o de potência não perdoa erro.
  const naRede = dispositivo.carga === "rede_eletrica";

  const materiais = ehCortina
    ? MATERIAIS_CORTINA
    : ehAr
    ? MATERIAIS_AR
    : ehFita
    ? (acharFita(dispositivo.chip_fita)?.tensao ?? 5) >= 12
      ? MATERIAIS_WS2811
      : MATERIAIS_WS2812
    : naRede
      ? MATERIAIS_TOMADA
      : MATERIAIS_RELE;
  const passos = ehCortina
    ? PASSOS_CORTINA
    : ehAr
    ? PASSOS_AR
    : ehFita
    ? (acharFita(dispositivo.chip_fita)?.tensao ?? 5) >= 12
      ? PASSOS_WS2811
      : PASSOS_WS2812
    : naRede
      ? PASSOS_TOMADA
      : PASSOS_RELE;
  const sintomas = ehCortina
    ? SINTOMAS_CORTINA
    : ehAr
    ? SINTOMAS_AR
    : ehFita
      ? SINTOMAS_WS2812
      : naRede
        ? SINTOMAS_TOMADA
        : SINTOMAS_RELE;

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ligação do hardware</h1>
          <p className="mt-1 text-sm text-[var(--texto-fraco)]">
            {dispositivo.nome}: {dispositivo.placa} com{" "}
            {ehCortina
              ? "um relé no fio de fase do motor da cortina"
              : ehAr
              ? "emissor infravermelho, falando a mesma língua do controle remoto"
              : ehFita
                ? "fita WS2812B endereçável"
                : "módulo relé"}
            {!ehAr && naRede ? ", chaveando a rede elétrica" : ""}. Do material à primeira
            frase para a Alexa.
          </p>
        </div>
        <SeletorDeDispositivo dispositivos={lista} atual={dispositivo.id} />
      </div>

      {ehAr && (
        <Cartao className="space-y-3">
          <p className="flex items-start gap-2 text-sm">
            <Info size={16} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              <span className="font-medium">
                Esta montagem não corta a energia do aparelho: ela imita o controle remoto.
              </span>{" "}
              O ESP32 pisca um LED infravermelho com o mesmo código que o controle manda, e o
              ar-condicionado não distingue um do outro. É o que permite mudar temperatura,
              modo e ventilador — coisas que um relé nunca faria.
            </span>
          </p>
          <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
            <Info size={16} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              O primeiro passo não é montar: é descobrir qual protocolo o seu aparelho fala. A
              marca não determina isso.{" "}
              <Link href="/produtos/ar-condicionado" className="underline underline-offset-4">
                A página do projeto do ar
              </Link>{" "}
              tem o código, os comandos de voz e o passo a passo completo.
            </span>
          </p>
        </Cartao>
      )}

      {naRede && !ehAr && (
        <Cartao className="border-[var(--perigo)]">
          <p className="flex items-start gap-2 text-sm">
            <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[var(--perigo)]" />
            <span>
              <span className="font-medium">Este aparelho é ligado na rede elétrica.</span> O
              lado de controle é igual ao da fita e é seguro. O lado de potência tem 127 ou
              220 volts: erro ali causa choque ou incêndio, não um componente queimado. Se
              não se sentir seguro, use uma tomada inteligente pronta e controle a cafeteira
              por ela. O software é o mesmo.
            </span>
          </p>
        </Cartao>
      )}

      {/* ------------------------------------------------ visão geral */}
      <section>
        <TituloSecao>Como o circuito fica montado</TituloSecao>
        <Cartao>
          <FotoMontagem
            src={
              ehCortina
                ? "/setup-cortina.png"
                : ehAr
                ? "/setup-ar-rele.jpg"
                : ehFita
                ? (acharFita(dispositivo.chip_fita)?.tensao ?? 5) >= 12
                  ? "/ligacao-ws2811.jpg"
                  : "/setup-ws2812.jpg"
                : naRede
                  ? "/setup-cafeteira.jpg"
                  : "/setup-rele.jpg"
            }
            alt={
              ehCortina
                ? "Diagrama da cortina motorizada: Alexa, Arduino UNO R4 WiFi, módulo relé, fonte de 5V e o motor no trilho, com as seis ligações identificadas por cor"
                : ehAr
                ? "Ligação do ESP32 a um módulo relé, com o aparelho na tomada"
                : ehFita
                ? dispositivo.chip_fita === "ws2811"
                  ? "Diagrama passo a passo: fonte de 12V, adaptador P4, protoboard, resistor de 330 ohm, ESP32 e fita WS2811"
                  : "Montagem completa: Alexa, ESP32 na protoboard, resistor de 330 ohm, fita WS2812B e fonte de 5V"
                : naRede
                  ? "Montagem completa: Alexa, ESP32, módulo relé chaveando a fase e cafeteira ligada na tomada"
                  : "Montagem completa: Alexa, ESP32, módulo relé, fonte de 12V e fita de LED"
            }
            legenda={
              ehCortina
                ? "Clique para ampliar. As cores dos fios são as mesmas da maquete abaixo. Repare no que passa e no que não passa pelo relé: só a fase — o neutro vai direto ao motor, como na cafeteira e pelo mesmo motivo."
                : ehAr
                ? "Este diagrama é o caminho por relé, o alternativo: dá para ligar e desligar, e nada além. Está aqui porque muita gente começa por ele. O caminho recomendado é o infravermelho, desenhado na maquete abaixo."
                : naRede
                ? "Clique para ampliar. Repare que só o fio de fase passa pelo relé: neutro e terra vão direto para a cafeteira."
                : ehFita && (acharFita(dispositivo.chip_fita)?.tensao ?? 5) >= 12
                  ? "Clique para ampliar. Os números são a ordem de montagem, e a fonte só entra na tomada no último."
                  : "Clique para ampliar e ler as etiquetas de cada ligação."
            }
          />
        </Cartao>
      </section>

      {/* ------------------------------------------------ materiais */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Package size={13} />
            O que você precisa
          </span>
        </TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {materiais.map((m) => (
            <Cartao key={m.item} className="flex items-start gap-3">
              <span
                className={
                  m.obrigatorio
                    ? "mt-1.5 size-2 shrink-0 rounded-full bg-[var(--acento)]"
                    : "mt-1.5 size-2 shrink-0 rounded-full border border-[var(--texto-fraco)]"
                }
              />
              <div className="min-w-0">
                <p className="text-sm font-medium">{m.item}</p>
                <p className="text-xs text-[var(--texto-fraco)]">{m.detalhe}</p>
                {!m.obrigatorio && (
                  <span className="mt-1 inline-block text-[11px] text-[var(--texto-fraco)]">
                    opcional
                  </span>
                )}
              </div>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ maquete 3D */}
      <section>
        <TituloSecao
          acao={
            <span className="text-xs text-[var(--texto-fraco)]">
              arraste para girar, role para aproximar
            </span>
          }
        >
          <span className="flex items-center gap-1.5">
            <Box size={13} />
            Maquete 3D, ligação por ligação
          </span>
        </TituloSecao>
        <Cartao>
          <p className="mb-4 text-sm text-[var(--texto-fraco)]">
            O diagrama abaixo mostra o esquema; aqui você vê o objeto. Gire a cena para
            conferir em que borne cada fio entra de verdade e use a lista para isolar uma
            ligação de cada vez.
            {ehAr &&
              " Repare que a última ligação não é um fio: é o feixe infravermelho, que precisa enxergar a janelinha escura do painel do aparelho."}
            {ehCortina &&
              " Esta é a única montagem numa placa que não é ESP32: os pinos se chamam D0 a D13, e o fio de sinal vai no D7 — quem vier da cafeteira procurando o GPIO 26 não vai achar."}
          </p>
          <Maquete
            saida={dispositivo.saida}
            carga={dispositivo.carga}
            montagem={ehCortina ? "cortina" : ehAr ? "ar" : undefined}
          />
        </Cartao>
      </section>

      {/* ------------------------------------------------ onde comprar */}
      {!naRede && !ehAr && !ehCortina && (
        <section>
          <TituloSecao>
            <span className="flex items-center gap-1.5">
              <ShoppingCart size={13} />
              Qual fita comprar, e onde
            </span>
          </TituloSecao>
          <OndeComprar saida={dispositivo.saida} />
        </section>
      )}

      {/* ------------------------------------------------ diagrama */}
      <section>
        <TituloSecao>Diagrama elétrico</TituloSecao>
        <Cartao>
          {ehAr && (
            <p className="mb-4 text-sm text-[var(--texto-fraco)]">
              O desenho abaixo é o do caminho por relé. Ele continua valendo para quem for
              por ali, e é a mesma ligação da foto no topo. Para o infravermelho, a ligação
              completa está na maquete: quatro fios e um feixe.
            </p>
          )}
          <DiagramaLigacao
            saida={dispositivo.saida}
            carga={dispositivo.carga}
            numLeds={dispositivo.num_leds}
            chip={dispositivo.chip_fita}
          />
        </Cartao>
      </section>

      {/* ------------------------------------------------ passo a passo */}
      <section>
        <TituloSecao
          acao={
            <span className="text-xs text-[var(--texto-fraco)]">
              clique no número para marcar
            </span>
          }
        >
          <span className="flex items-center gap-1.5">
            <Wrench size={13} />
            Montagem passo a passo
          </span>
        </TituloSecao>

        <div className="space-y-3">
          {passos.map((p, i) => (
            <Passo key={p.titulo} numero={i + 1} titulo={p.titulo} confere={p.confere}>
              {p.paragrafos.map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
              {p.comando && <Comando>{p.comando}</Comando>}
            </Passo>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ pinagem */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Cable size={13} />
            Pino a pino
          </span>
        </TituloSecao>
        <div className="grid gap-3 2xl:grid-cols-2">
          {listaPinos.map((p) => (
            <Cartao key={p.id} className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex shrink-0 items-center gap-2 sm:w-40">
                <span className="rounded-md bg-[var(--superficie-2)] px-2 py-1 font-mono text-[13px] font-medium">
                  {p.rotulo}
                </span>
                {!p.obrigatorio && <Selo>opcional</Selo>}
              </div>

              <div className="flex-1 space-y-1.5">
                <p className="font-medium">{p.funcao}</p>

                {p.componente && (
                  <p className="flex items-center gap-1.5 text-sm text-[var(--texto-fraco)]">
                    <Cable size={14} className="shrink-0" />
                    vai para {p.componente}
                    {p.pino_componente && (
                      <>
                        , borne{" "}
                        <span className="font-mono text-[12px]">{p.pino_componente}</span>
                      </>
                    )}
                    {p.cor_fio && <> · fio {p.cor_fio}</>}
                  </p>
                )}

                {p.observacao && (
                  <p className="flex items-start gap-1.5 text-sm text-[var(--texto-fraco)]">
                    <Info size={14} className="mt-0.5 shrink-0" />
                    {p.observacao}
                  </p>
                )}
              </div>

              <div className="shrink-0">
                <Selo cor={CORES_TIPO[p.tipo].cor}>
                  {p.tipo === "potencia" && <Zap size={11} />}
                  {CORES_TIPO[p.tipo].rotulo}
                </Selo>
              </div>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ atualizar a placa */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <UploadCloud size={13} />
            Mudei a configuração: preciso regravar a placa?
          </span>
        </TituloSecao>
        <AtualizarPlaca dispositivo={dispositivo} />
      </section>

      {/* ------------------------------------------------ comandos úteis */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Terminal size={13} />
            Comandos que você vai usar
          </span>
        </TituloSecao>
        <Cartao className="space-y-4">
          {[
            {
              titulo: "Preparar o computador, uma vez só",
              cmd: "./scripts/setup.sh",
              nota: "instala o arduino-cli, o core do ESP32, as bibliotecas e o pyserial",
            },
            {
              titulo: "Configurar a rede Wi-Fi",
              cmd: "./scripts/wifi.sh",
              nota: "pergunta o SSID e a senha, sem exibir a senha na tela",
            },
            {
              titulo: "Gravar o firmware",
              cmd: ehAr
                ? "./scripts/projeto-da-placa.sh ar"
                : ehFita
                  ? "./scripts/gravar.sh rgb"
                  : "./scripts/gravar.sh completo",
              nota: "compila e envia pela USB; segure BOOT se travar em Connecting",
            },
            {
              titulo: "Ver o que a placa está fazendo",
              cmd: "python3 scripts/boot.py",
              nota: "reseta e mostra o boot inteiro com o tempo de cada linha",
            },
            ...(ehAr
              ? [
                  {
                    titulo: "Descobrir o protocolo do seu aparelho",
                    cmd: "./scripts/projeto-da-placa.sh ar-descobrir",
                    nota: "aponte o controle original para o receptor e aperte um botão",
                  },
                  {
                    titulo: "Voltar a placa para a cafeteira",
                    cmd: "./scripts/projeto-da-placa.sh cafeteira",
                    nota: "a mesma placa serve para os dois; o script confirma pelo banner do boot",
                  },
                ]
              : []),
            ...(ehFita || ehAr
              ? []
              : [
                  {
                    titulo: "Testar o relé pelo ouvido",
                    cmd: "node scripts/testar-rele.mjs",
                    nota: "alterna algumas vezes; o clique diz se o controle está bom",
                  },
                ]),
          ].map((c) => (
            <div key={c.titulo}>
              <p className="mb-1.5 text-sm font-medium">{c.titulo}</p>
              <Comando>{c.cmd}</Comando>
              <p className="mt-1 text-xs text-[var(--texto-fraco)]">{c.nota}</p>
            </div>
          ))}
        </Cartao>
      </section>

      {/* ------------------------------------------------ diagnóstico */}
      <section>
        <TituloSecao>Quando não funciona</TituloSecao>
        <Cartao className="py-0">
          {sintomas.map((s) => (
            <Sintoma key={s.titulo} titulo={s.titulo}>
              <p>
                <span className="font-medium text-[var(--texto)]">Causa provável: </span>
                {s.causa}
              </p>
              <p>
                <span className="font-medium text-[var(--texto)]">O que fazer: </span>
                {s.solucao}
              </p>
            </Sintoma>
          ))}
        </Cartao>
      </section>

      {/* ------------------------------------------------ caminho alternativo */}
      {ehAr && (
        <section>
          <TituloSecao>
            <span className="flex items-center gap-1.5">
              <Zap size={13} />
              O caminho alternativo, por relé
            </span>
          </TituloSecao>
          <Cartao className="space-y-4">
            <p className="text-sm text-[var(--texto-fraco)]">
              Existe porque é mais simples de montar, e serve para aparelho de janela sem
              controle remoto, que parte sozinho quando recebe energia. Em ar-condicionado com
              controle ele quase sempre falha: o aparelho volta em modo de espera e fica
              esperando o infravermelho que ninguém mandou. Antes de comprar qualquer coisa,
              faça o teste do primeiro passo.
            </p>

            <div>
              <p className="mb-2 text-sm font-medium">O que precisa</p>
              <ul className="space-y-1">
                {MATERIAIS_AR_RELE.map((m) => (
                  <li key={m.item} className="flex items-start gap-2 text-sm">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--acento)]" />
                    <span>
                      {m.item}
                      <span className="text-[var(--texto-fraco)]"> — {m.detalhe}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              {PASSOS_AR_RELE.map((p, i) => (
                <Passo key={p.titulo} numero={i + 1} titulo={p.titulo} confere={p.confere}>
                  {p.paragrafos.map((texto) => (
                    <p key={texto}>{texto}</p>
                  ))}
                </Passo>
              ))}
            </div>

            <div className="border-t border-[var(--borda)] pt-2">
              {SINTOMAS_AR_RELE.map((s) => (
                <Sintoma key={s.titulo} titulo={s.titulo}>
                  <p>
                    <span className="font-medium text-[var(--texto)]">Causa provável: </span>
                    {s.causa}
                  </p>
                  <p>
                    <span className="font-medium text-[var(--texto)]">O que fazer: </span>
                    {s.solucao}
                  </p>
                </Sintoma>
              ))}
            </div>
          </Cartao>
        </section>
      )}

      {/* ------------------------------------------------ segurança */}
      <section>
        <TituloSecao>Antes de energizar</TituloSecao>
        <Cartao className="space-y-3 text-sm">
          {(ehAr
            ? [
                "O LED infravermelho nunca vai direto no GPIO. O pino entrega uns 12 mA e o LED precisa de 50 a 100 mA: sem o transistor ele funciona na bancada e falha na parede.",
                "O 5V do LED sai do pino VIN, não do 3V3. E com o resistor de 100 Ω em série — 5V direto queima o LED no primeiro pulso longo.",
                "O receptor de descoberta é sensível à pinagem, que muda entre fabricantes. Confira o datasheet antes de ligar o 3V3: invertido, ele queima em silêncio.",
                "Infravermelho é de mão única. Se alguém usar o controle original, o painel fica desatualizado — isso é esperado, não defeito.",
                "Este caminho não toca em rede elétrica em momento nenhum. É a montagem mais segura do projeto inteiro.",
              ]
            : ehFita
            ? [
                "Alimente a fita pela fonte, nunca pelo pino 5V do ESP32. Sessenta LEDs no branco pleno puxam cerca de 3,6 A e a placa não entrega isso.",
                "O GND da fonte precisa ser comum com o GND do ESP32. Sem essa referência o sinal de dados não tem contra quem se medir e a fita acende cores aleatórias.",
                "Resistor de 330 ohm em série com o DIN, o mais perto possível da fita.",
                "Capacitor de 1000 µF entre 5V e GND amortece o pico ao ligar. Respeite a polaridade: perna curta é o negativo.",
                "Ligue a fita pelo lado marcado DIN. WS2812B tem sentido: entrando pelo DOUT nada acende.",
              ]
            : naRede
              ? [
                  "Trabalhe sempre com o plugue fora da tomada. Não existe ajuste rápido com a rede ligada.",
                  "Só a fase passa pelo relé. O neutro vai direto para o aparelho: chavear o neutro deixa a cafeteira energizada por dentro mesmo desligada.",
                  "Nunca interrompa o fio terra. Ele é o que protege a carcaça em caso de falha.",
                  "Use conectores aparafusados ou WAGO. Emenda torcida com fita isolante esquenta, solta com o tempo e é causa comum de incêndio.",
                  "Feche tudo numa caixa antes de energizar. Rede elétrica em protoboard aberta não é aceitável nem para teste.",
                  "Confira a corrente: uma cafeteira de 800 W em 127V puxa 6,3 A. O módulo comum aguenta 10 A, mas com pouca folga. Acima disso, use um contator.",
                  "Ao voltar a energia, o firmware restaura o último estado. Decida se quer que a cafeteira volte ligada sozinha.",
                ]
              : [
                  "Use o contato NO do relé, nunca o NC. Assim a fita fica apagada se o ESP32 estiver desligado ou reiniciando.",
                  "O GND da fonte 12V precisa ser comum com o GND do ESP32. Sem essa referência o relé pode acionar sozinho.",
                  "Não alimente o módulo relé pelo pino de 3.3V. A bobina puxa cerca de 70 mA e o regulador da placa não dá conta.",
                  "Em módulo de 2 canais, o sinal vai no IN1. Confira também o jumper JD-VCC.",
                  "Dimensione a fonte com folga: 5 m de fita 5050 puxam cerca de 70 W, o que pede 12V 7A ou mais.",
                ]
          ).map((texto) => (
            <p key={texto} className="flex items-start gap-2">
              <AlertTriangle
                size={15}
                className={
                  naRede && !ehAr
                    ? "mt-0.5 shrink-0 text-[var(--perigo)]"
                    : "mt-0.5 shrink-0 text-[var(--acento)]"
                }
              />
              {texto}
            </p>
          ))}
        </Cartao>
      </section>

      <Cartao>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            Trocou de hardware? Ajuste o tipo de saída em{" "}
            <Link href="/configuracoes" className="underline underline-offset-4">
              Ajustes
            </Link>{" "}
            e esta página inteira muda: foto, diagrama, pinagem, passo a passo e diagnóstico.
          </span>
        </p>
      </Cartao>
    </div>
  );
}
