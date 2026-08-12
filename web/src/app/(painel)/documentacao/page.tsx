import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  Cable,
  CalendarClock,
  Cpu,
  Database,
  ExternalLink,
  Mic,
  Radio,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Cartao, TituloSecao } from "@/components/ui";
import { Comando } from "@/components/montagem";

export const metadata: Metadata = { title: "Documentação" };

/** Cada bloco responde uma pergunta que alguém faria olhando o projeto. */
const SECOES = [
  {
    id: "caminhos",
    titulo: "Como o comando chega no aparelho",
    icone: Radio,
    paragrafos: [
      "Existem três formas de controlar, e as três terminam no mesmo lugar. Pela voz, a Alexa entrega o comando na nuvem do Sinric Pro, que mantém um WebSocket aberto com o ESP32. Pelo painel ou pelo app, a requisição vai para a API na Vercel, que publica no broker MQTT da VPS, e a placa recebe.",
      "Nenhum desses caminhos exige abrir porta no roteador: em todos, quem inicia a conexão é a placa, de dentro para fora.",
      "A volta é o Realtime do Supabase. O firmware grava telemetria no banco em até 2,5 segundos após cada mudança, e o painel escuta essa alteração. Por isso o estado aparece atualizado sem você recarregar a página.",
    ],
  },
  {
    id: "porque-servidor",
    titulo: "Por que o navegador não fala MQTT direto",
    icone: ShieldCheck,
    paragrafos: [
      "Seria mais rápido, e em desenvolvimento é assim que funciona. Mas a credencial do broker precisaria estar no bundle da página, e bundle é público mesmo em rota protegida: qualquer pessoa baixaria o arquivo e teria como publicar comandos.",
      "Em produção quem publica é o servidor, com a senha guardada nas variáveis de ambiente da Vercel. O custo é cerca de um segundo a mais, que a interface disfarça aplicando a intenção na hora e corrigindo quando a confirmação chega.",
    ],
  },
  {
    id: "agenda",
    titulo: "Como os agendamentos rodam sozinhos",
    icone: CalendarClock,
    paragrafos: [
      "Quem executa é o próprio banco, com pg_cron rodando a cada minuto. Isso vale com o navegador fechado, o app encerrado e o celular desligado.",
      "O cron registra o comando e chama a API, que publica no broker. Só que MQTT não garante entrega: numa das verificações o broker aceitou a publicação, respondeu 200, e mesmo assim a placa não recebeu, porque a assinatura tinha caído sem ela perceber.",
      "Por isso existe uma segunda camada. Junto de cada telemetria o firmware pergunta se ficou algum comando de automação para trás e aplica o mais recente. Comandos com mais de dez minutos são descartados: ninguém quer a luz acendendo sozinha porque um agendamento antigo ficou pendurado.",
    ],
  },
  {
    id: "seguranca",
    titulo: "O que protege o quê",
    icone: ShieldCheck,
    paragrafos: [
      "Toda tabela tem RLS ligada, e as policies filtram por dono. A chave anon que vai para o navegador e para o app não abre nada sozinha: sem um usuário autenticado, as consultas voltam vazias.",
      "O firmware não carrega a chave de serviço. Ele se identifica por um device_token e escreve através de funções security definer. Se esse token vazar, o estrago é um aparelho, não a base inteira.",
      "O broker exige usuário e senha, com ACL por tópico. O usuário do painel só alcança os tópicos do projeto, então mesmo com a credencial em mãos ninguém chega aos outros aparelhos da VPS.",
    ],
  },
  {
    id: "banco",
    titulo: "O que o banco guarda",
    icone: Database,
    paragrafos: [
      "São nove tabelas. profiles espelha o usuário; devices tem um registro por aparelho, com namespace MQTT e token próprios; device_pins guarda a pinagem de cada tipo de montagem; commands registra tudo que foi pedido, com a origem; telemetry acumula sinal, memória e tempo ligado; events guarda conexões e avisos do firmware; effects lista os efeitos da fita; schedules e scenes cuidam da automação.",
      "Realtime está habilitado em devices, telemetry, events e commands, e respeita as mesmas policies: cada usuário recebe apenas os eventos dos próprios aparelhos.",
    ],
  },
  {
    id: "firmwares",
    titulo: "Os firmwares e quando usar cada um",
    icone: Cpu,
    paragrafos: [
      "luz-completo é o principal para relé: Alexa, MQTT e telemetria juntos. cafeteira é o mesmo desenho em outra placa, mudando só as credenciais. luz-rgb troca o relé pela fita WS2812B e acrescenta cor, brilho e efeitos.",
      "luz-sinric e luz-alexa são versões mais simples, mantidas como referência: a primeira só fala com a Alexa, e a segunda funciona sem nuvem nenhuma, emulando uma ponte Philips Hue na rede local.",
      "diagnostico-rele não controla nada: varre os GPIOs anunciando cada um, para descobrir onde o fio de sinal está ligado quando o relé não responde.",
    ],
  },
];

const COMANDOS = [
  { titulo: "Preparar o computador", cmd: "./scripts/setup.sh" },
  { titulo: "Configurar a rede Wi-Fi", cmd: "./scripts/wifi.sh" },
  { titulo: "Gravar o firmware da fita", cmd: "./scripts/gravar.sh completo" },
  { titulo: "Gravar o firmware da cafeteira", cmd: "PORTA=/dev/cu.usbserial-10 ./scripts/gravar.sh cafeteira" },
  { titulo: "Ver o boot com tempos", cmd: "python3 scripts/boot.py" },
  { titulo: "Descobrir o pino do relé", cmd: "./scripts/gravar.sh diagnostico" },
  { titulo: "Aplicar mudanças no banco", cmd: "./scripts/supabase.sh aplicar" },
  { titulo: "Rodar o painel local", cmd: "cd web && npm run dev" },
  { titulo: "Rodar o aplicativo", cmd: "cd App && npm run dev" },
];

export default function PaginaDocumentacao() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <BookOpen size={22} className="text-[var(--acento)]" />
          Documentação
        </h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          Como o projeto funciona por dentro, e por que cada decisão foi tomada.
        </p>
      </div>

      {/* Índice: a página é longa, e pular direto ao assunto ajuda. */}
      <Cartao>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--texto-fraco)]">
          Nesta página
        </p>
        <div className="flex flex-wrap gap-2">
          {SECOES.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-lg border border-[var(--borda)] px-2.5 py-1.5 text-xs text-[var(--texto-fraco)] transition-colors hover:border-[var(--texto-fraco)] hover:text-[var(--texto)]"
            >
              {s.titulo}
            </a>
          ))}
        </div>
      </Cartao>

      {SECOES.map((s) => {
        const Icone = s.icone;
        return (
          <section key={s.id} id={s.id} className="scroll-mt-20">
            <TituloSecao>
              <span className="flex items-center gap-1.5">
                <Icone size={13} />
                {s.titulo}
              </span>
            </TituloSecao>
            <Cartao className="space-y-3">
              {s.paragrafos.map((p) => (
                <p key={p.slice(0, 40)} className="text-sm leading-relaxed">
                  {p}
                </p>
              ))}
            </Cartao>
          </section>
        );
      })}

      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Terminal size={13} />
            Comandos do dia a dia
          </span>
        </TituloSecao>
        <div className="grid gap-3 lg:grid-cols-2">
          {COMANDOS.map((c) => (
            <Cartao key={c.titulo}>
              <p className="mb-1.5 text-sm font-medium">{c.titulo}</p>
              <Comando>{c.cmd}</Comando>
            </Cartao>
          ))}
        </div>
      </section>

      <section>
        <TituloSecao>Onde continuar</TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/hardware", rotulo: "Guia de montagem", icone: Cable },
            { href: "/alexa", rotulo: "Comandos de voz", icone: Mic },
            { href: "/dispositivos", rotulo: "Cadastrar aparelho", icone: Cpu },
            { href: "/integracoes", rotulo: "O que dá para conectar", icone: Database },
          ].map((l) => {
            const Icone = l.icone;
            return (
              <Link key={l.href} href={l.href}>
                <Cartao className="flex items-center gap-3 transition-colors hover:border-[var(--texto-fraco)]">
                  <Icone size={17} className="shrink-0 text-[var(--acento)]" />
                  <span className="text-sm font-medium">{l.rotulo}</span>
                </Cartao>
              </Link>
            );
          })}
        </div>
      </section>

      <Cartao>
        <a
          href="https://github.com/estevam5s"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 text-sm text-[var(--texto-fraco)] underline underline-offset-4 hover:text-[var(--texto)]"
        >
          <ExternalLink size={14} />
          O README do repositório traz a mesma informação em formato de arquivo
        </a>
      </Cartao>
    </div>
  );
}
