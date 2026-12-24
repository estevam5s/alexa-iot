import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  Cable,
  CalendarClock,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  HelpCircle,
  Info,
  KeyRound,
  Languages,
  Mic,
  Radio,
  Server,
  ShieldCheck,
  Terminal,
  Timer,
  UploadCloud,
} from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { Comando, Sintoma } from "@/components/montagem";
import Readme from "@/components/readme";
import { README } from "@/lib/readme";

export const metadata: Metadata = { title: "Documentação" };

/** Cada bloco responde uma pergunta que alguém faria olhando o projeto. */
const SECOES = [
  {
    id: "caminhos",
    titulo: "Como o comando chega no aparelho",
    icone: Radio,
    paragrafos: [
      "Existem três formas de controlar, e as três terminam no mesmo lugar. Pela voz, a Alexa entrega o comando na nuvem do Sinric Pro, que mantém um WebSocket aberto com o ESP32. Pelo painel ou pelo app, a requisição vai para a API na Vercel, que publica no broker MQTT da VPS, e a placa recebe.",
      "Nenhum desses caminhos exige abrir porta no roteador: em todos, quem inicia a conexão é a placa, de dentro para fora. É por isso que o projeto funciona de qualquer lugar sem IP fixo, sem DDNS e sem redirecionamento de porta.",
      "A volta é o Realtime do Supabase. O firmware grava telemetria no banco em até 2,5 segundos após cada mudança, e o painel escuta essa alteração. Por isso o estado aparece atualizado sem você recarregar a página.",
      "Os três caminhos são independentes de propósito. Se a nuvem do Sinric estiver fora do ar, o painel continua funcionando; se a Vercel estiver fora, a voz continua funcionando. Só o Wi-Fi da placa é ponto único de falha.",
    ],
  },
  {
    id: "porque-servidor",
    titulo: "Por que o navegador não fala MQTT direto",
    icone: ShieldCheck,
    paragrafos: [
      "Seria mais rápido, e em desenvolvimento é assim que funciona. Mas a credencial do broker precisaria estar no bundle da página, e bundle é público mesmo em rota protegida: qualquer pessoa baixaria o arquivo e teria como publicar comandos.",
      "Em produção quem publica é o servidor, com a senha guardada nas variáveis de ambiente da Vercel. O custo é cerca de um segundo a mais, que a interface disfarça aplicando a intenção na hora e corrigindo quando a confirmação chega.",
      "Esse padrão tem nome: atualização otimista. O botão muda de estado antes da confirmação porque a chance de falha é baixa; se a placa responder outra coisa, o Realtime sobrescreve e o botão volta. É melhor errar em um caso raro do que deixar todo mundo esperando um segundo olhando para um botão parado.",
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
      "A entrega dupla trouxe um problema próprio: o comando chegava pelo MQTT e de novo pela consulta, e o aparelho piscava. A correção foi marcar o comando como entregue assim que qualquer um dos dois caminhos o aplica, e a consulta passar a ignorar o que já foi marcado.",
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
      "As diretivas de segurança do Mosquitto precisam vir antes dos blocos listener no arquivo de configuração. Postas depois, o broker sobe, aceita a conexão e ignora a ACL em silêncio, sem nenhum erro no log. A confirmação de que está valendo é a linha que anuncia o plugin registrado para eventos acl-check.",
      "Nenhuma credencial do broker aparece no bundle do painel. Isso foi verificado baixando os arquivos JavaScript de produção e procurando pelos valores, não só confiando na configuração.",
    ],
  },
  {
    id: "banco",
    titulo: "O que o banco guarda",
    icone: Database,
    paragrafos: [
      "São nove tabelas. profiles espelha o usuário; devices tem um registro por aparelho, com namespace MQTT e token próprios; device_pins guarda a pinagem de cada tipo de montagem; commands registra tudo que foi pedido, com a origem; telemetry acumula sinal, memória e tempo ligado; events guarda conexões e avisos do firmware; effects lista os efeitos da fita; schedules e scenes cuidam da automação.",
      "Realtime está habilitado em devices, telemetry, events e commands, e respeita as mesmas policies: cada usuário recebe apenas os eventos dos próprios aparelhos.",
      "O esquema é versionado em arquivos numerados, de 01-schema.sql a 14-config-remota.sql, aplicados em ordem. Nunca edite um arquivo já aplicado: crie o próximo número. Um deles existe justamente para consertar isso — 08-corrige-sobrecarga.sql remove uma assinatura antiga de função que ficou convivendo com a nova e fazia o PostgREST responder 300 Multiple Choices, derrubando a telemetria inteira.",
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
      "O core do ESP32 está fixado na versão 2.0.17, não na 3.x. Não é preferência: a 3.x ocupa alguns gigabytes a mais e o disco desta máquina não comporta. A SinricPro 4.x usa std::variant, que é C++17, e o core 2.0.17 compila em C++11 por padrão — daí a flag -std=gnu++17 nos scripts.",
      "O luz-rgb usa o esquema de partição min_spiffs. FastLED somada a SinricPro e TLS passa de 1,3 MB e não cabe na partição padrão; o min_spiffs dá 1,9 MB para a aplicação e ainda deixa espaço para o OTA.",
    ],
  },
  {
    id: "config-remota",
    titulo: "Configuração remota: por que quase nada pede cabo",
    icone: UploadCloud,
    paragrafos: [
      "Rede Wi-Fi, credenciais do Sinric, broker, GPIO de saída, número de LEDs e a lógica invertida do relé não vivem no firmware. Ficam no banco, e a placa consulta a cada minuto passando o token e a versão que tem. Se o banco responder com uma versão maior, ela grava na memória interna, confirma e reinicia.",
      "Campo em branco no painel significa 'não informado', nunca 'apagar'. Isso importa na senha do Wi-Fi: o formulário nunca recebe a senha atual de volta, então tratar vazio como apagar deixaria a placa tentando conectar sem senha depois de qualquer edição.",
      "Trocar de Wi-Fi tem rede de segurança. A rede nova entra em teste; se a placa não conseguir conectar, ela volta para a última que funcionava, marca a configuração como recusada no painel e para de tentar. Sem isso, uma senha digitada errada tornaria a placa inalcançável e exigiria cabo.",
      "O que ainda precisa de gravação é o código: efeito novo, correção de lógica, biblioteca atualizada. E mesmo isso vai pela rede, com o comando de OTA, desde que a placa esteja ligada e no mesmo Wi-Fi que o computador.",
    ],
  },
];

/** Quanto tempo cada caminho leva. Números medidos, não estimados. */
const LATENCIAS = [
  {
    caminho: "Painel ou app em produção",
    tempo: "cerca de 1 s",
    detalhe: "requisição para a Vercel, publicação no broker, entrega na placa",
  },
  {
    caminho: "Painel em desenvolvimento",
    tempo: "quase instantâneo",
    detalhe: "o navegador publica direto no broker por WebSocket, sem passar pelo servidor",
  },
  {
    caminho: "Voz pela Alexa",
    tempo: "1 a 3 s",
    detalhe: "reconhecimento na Amazon, repasse ao Sinric, WebSocket até a placa",
  },
  {
    caminho: "Confirmação de volta no painel",
    tempo: "até 2,5 s",
    detalhe: "a placa grava telemetria e o Realtime avisa a tela",
  },
  {
    caminho: "Agendamento",
    tempo: "até 60 s do horário",
    detalhe: "o pg_cron acorda a cada minuto; não há resolução menor que isso",
  },
  {
    caminho: "Configuração salva no painel",
    tempo: "até 60 s",
    detalhe: "a placa consulta a cada minuto e reinicia ao aplicar",
  },
];

/** A API é pequena, e documentá-la evita ter que ler o código para integrar. */
const ROTAS_API = [
  {
    metodo: "POST",
    rota: "/api/comando",
    quem: "painel e app, com sessão",
    corpo: "dispositivo_id, acao, ajuste, origem",
    resposta: "401 sem sessão; registra em commands e publica no broker",
  },
  {
    metodo: "POST",
    rota: "/api/automacao",
    quem: "pg_cron, com segredo",
    corpo: "segredo, dispositivo_id, acao, cor, brilho, efeito",
    resposta: "401 com segredo errado; é a rota que os agendamentos usam",
  },
  {
    metodo: "POST",
    rota: "/api/telemetria",
    quem: "firmware, com device_token",
    corpo: "token, ligado, rssi, heap, uptime, ip",
    resposta: "401 com token inválido; devolve comando pendente, se houver",
  },
  {
    metodo: "GET",
    rota: "/api/dispositivos",
    quem: "painel e app, com sessão",
    corpo: "sem corpo",
    resposta: "lista os aparelhos do usuário autenticado",
  },
];

const VARIAVEIS = [
  {
    nome: "NEXT_PUBLIC_SUPABASE_URL",
    onde: "navegador e servidor",
    nota: "endereço público do projeto; pode aparecer no bundle",
  },
  {
    nome: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    onde: "navegador e servidor",
    nota: "não abre nada sozinha: a RLS exige um usuário autenticado",
  },
  {
    nome: "SUPABASE_SERVICE_ROLE_KEY",
    onde: "só no servidor",
    nota: "ignora a RLS inteira. Nunca prefixe com NEXT_PUBLIC",
  },
  {
    nome: "MQTT_HOST, MQTT_PORTA",
    onde: "só no servidor",
    nota: "o broker na VPS, porta 1883 para o servidor",
  },
  {
    nome: "MQTT_USUARIO, MQTT_SENHA",
    onde: "só no servidor",
    nota: "é isto que não pode ir para o bundle de jeito nenhum",
  },
  {
    nome: "API_SEGREDO",
    onde: "só no servidor e no banco",
    nota: "o que o pg_cron apresenta para chamar /api/automacao",
  },
];

const COMANDOS = [
  { titulo: "Preparar o computador, uma vez só", cmd: "./scripts/setup.sh" },
  { titulo: "Configurar a rede Wi-Fi no secrets.h", cmd: "./scripts/wifi.sh" },
  { titulo: "Gravar o firmware do relé", cmd: "./scripts/gravar.sh completo" },
  { titulo: "Gravar o firmware da fita WS2812B", cmd: "./scripts/gravar.sh rgb" },
  {
    titulo: "Gravar a cafeteira, que está na outra porta",
    cmd: "PORTA=/dev/cu.usbserial-10 ./scripts/gravar.sh cafeteira",
  },
  {
    titulo: "Enviar firmware pela rede, sem cabo",
    cmd: "./scripts/gravar.sh completo ota 192.168.0.50",
  },
  { titulo: "Ver o boot com o tempo de cada linha", cmd: "python3 scripts/boot.py" },
  { titulo: "Descobrir em que pino o relé está", cmd: "./scripts/gravar.sh diagnostico" },
  { titulo: "Testar o relé pelo ouvido", cmd: "node scripts/testar-rele.mjs" },
  { titulo: "Aplicar as migrações no banco", cmd: "./scripts/supabase.sh aplicar" },
  { titulo: "Procurar segredos antes de commitar", cmd: "./scripts/verificar-segredos.sh" },
  { titulo: "Rodar o painel local", cmd: "cd web && npm run dev" },
  { titulo: "Rodar o aplicativo", cmd: "cd App && npm run dev" },
  { titulo: "Publicar uma atualização do app", cmd: "cd App && npm run publicar" },
];

/** Perguntas que voltaram mais de uma vez durante a construção. */
const DUVIDAS = [
  {
    titulo: "Mudei o Wi-Fi no painel. Preciso plugar o cabo?",
    solucao:
      "Não. Rede, senha, credenciais do Sinric, broker, GPIO e número de LEDs vêm do banco. A placa aplica em até um minuto e reinicia sozinha. Cabo só para trocar o código do firmware, e mesmo isso vai pela rede com o comando de OTA.",
  },
  {
    titulo: "O painel demora quase um minuto para ligar em produção",
    solucao:
      "Isso foi um firmware desatualizado na placa. A correção que envia telemetria imediatamente após cada mudança tinha sido escrita e não gravada. Regrave a placa e confira em Dispositivos se a versão aplicada bateu com a salva.",
  },
  {
    titulo: "O agendamento não disparou",
    solucao:
      "Confira primeiro se ele está ativo e não pausado, e se o horário passou hoje. Se sim, veja no Histórico se o comando foi registrado: registrado e não aplicado é falha de entrega, que a consulta junto da telemetria resolve no minuto seguinte. Não registrado é o pg_cron, e aí o problema está no banco.",
  },
  {
    titulo: "A fita acende cores aleatórias",
    solucao:
      "Quase sempre é terra. O GND da fonte precisa ser comum com o GND do ESP32; sem essa referência o sinal de dados não tem contra quem se medir. Confira também se o fio entrou pelo lado DIN, e não pelo DOUT.",
  },
  {
    titulo: "O ESP32 não aparece como porta serial",
    solucao:
      "Na enorme maioria das vezes é cabo só de carga, que alimenta a placa e não tem os fios de dados. Troque o cabo antes de suspeitar da placa. Se aparecer mais de uma porta, o script se recusa a adivinhar: passe PORTA=/dev/cu.xxx na frente do comando.",
  },
  {
    titulo: "O app não abre no Expo Go do iPhone",
    solucao:
      "O Expo Go publicado na App Store é o da versão 54, e um projeto em SDK mais novo simplesmente não abre nele. O projeto está fixado no SDK 54 por isso. Subir de SDK antes do Expo Go acompanhar quebra o teste no celular.",
  },
  {
    titulo: "Vou trocar de conta do Sinric Pro. O que muda?",
    solucao:
      "App Key, App Secret e o Device ID de cada aparelho. Os três são editáveis em Ajustes, sem mexer em arquivo, e a placa aplica sozinha. O roteiro completo, incluindo o que fazer do lado da Alexa, está no arquivo docs/trocar-conta-sinric.md do repositório.",
  },
  {
    titulo: "Dá para acrescentar um terceiro aparelho?",
    solucao:
      "Sim, e o desenho já prevê isso. Cadastre em Dispositivos, gere o secrets.h, grave numa placa nova e crie o aparelho correspondente no portal do Sinric. Nada no banco nem no painel supõe que exista um aparelho só.",
  },
];

/** Termos que aparecem o tempo todo e não são óbvios para quem chega agora. */
const GLOSSARIO = [
  {
    termo: "GPIO",
    texto:
      "Pino de uso geral do microcontrolador. Neste projeto, o 26 comanda o relé e o 13 leva o dado para a fita.",
  },
  {
    termo: "Relé",
    texto:
      "Chave acionada por eletroímã. Um sinal fraco do ESP32 fecha um contato que aguenta uma corrente muito maior, e os dois lados ficam eletricamente isolados.",
  },
  {
    termo: "NO e NC",
    texto:
      "Normalmente aberto e normalmente fechado. Use o NO: assim a carga fica desligada quando o ESP32 está sem energia.",
  },
  {
    termo: "WS2812B",
    texto:
      "Fita de LED em que cada ponto tem um controlador próprio, endereçado por um único fio de dados. É o que permite cor por LED e efeitos.",
  },
  {
    termo: "MQTT",
    texto:
      "Protocolo de mensagens por tópicos, feito para aparelhos pequenos. Quem envia publica num tópico e quem quiser assina, sem os dois se conhecerem.",
  },
  {
    termo: "Broker",
    texto:
      "O servidor que recebe as publicações e as distribui aos assinantes. Aqui é o Mosquitto, rodando na VPS.",
  },
  {
    termo: "OTA",
    texto:
      "Over the air: gravar o firmware pela rede, sem cabo. Quem recebe é o firmware que já está rodando, então uma placa travada não aceita OTA.",
  },
  {
    termo: "RLS",
    texto:
      "Row level security. A regra de quem pode ver cada linha fica no banco, não na aplicação, e vale para qualquer caminho de acesso.",
  },
  {
    termo: "NVS",
    texto:
      "A área de memória não volátil do ESP32. É onde a configuração vinda do painel é gravada para sobreviver ao reinício.",
  },
  {
    termo: "Sinric Pro",
    texto:
      "O serviço que faz a ponte entre a Alexa e um aparelho caseiro, poupando o trabalho de publicar uma skill na Amazon.",
  },
];

export default function PaginaDocumentacao() {
  return (
    <div className="space-y-10">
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
          {[
            ...SECOES.map((s) => ({ id: s.id, titulo: s.titulo })),
            { id: "arquitetura", titulo: "Arquitetura em uma tela" },
            { id: "latencia", titulo: "Quanto tempo cada coisa leva" },
            { id: "api", titulo: "A API" },
            { id: "variaveis", titulo: "Variáveis de ambiente" },
            { id: "deploy", titulo: "Como o deploy acontece" },
            { id: "comandos", titulo: "Comandos do dia a dia" },
            { id: "duvidas", titulo: "Dúvidas frequentes" },
            { id: "glossario", titulo: "Glossário" },
            { id: "readme", titulo: "O README, na íntegra" },
          ].map((s) => (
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

      {/* ------------------------------------------------------ arquitetura */}
      <section id="arquitetura" className="scroll-mt-20">
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Server size={13} />
            Arquitetura em uma tela
          </span>
        </TituloSecao>
        <div className="grid gap-3 lg:grid-cols-3">
          {[
            {
              titulo: "Quem manda",
              itens: [
                "Alexa e Echo, por voz",
                "Painel Next.js na Vercel",
                "App React Native com Expo",
                "pg_cron, para o que roda sozinho",
              ],
            },
            {
              titulo: "Por onde passa",
              itens: [
                "Sinric Pro, WebSocket com a placa",
                "API na Vercel, que publica",
                "Mosquitto na VPS Contabo",
                "Supabase, banco e Realtime",
              ],
            },
            {
              titulo: "Quem executa",
              itens: [
                "ESP32 da fita, GPIO 13, WS2812B",
                "ESP32 da cafeteira, GPIO 26, relé",
                "Memória NVS guarda a configuração",
                "ArduinoOTA recebe firmware novo",
              ],
            },
          ].map((coluna) => (
            <Cartao key={coluna.titulo} className="space-y-2">
              <p className="text-sm font-medium">{coluna.titulo}</p>
              {coluna.itens.map((i) => (
                <p key={i} className="flex items-start gap-2 text-[13px] text-[var(--texto-fraco)]">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--acento)]" />
                  {i}
                </p>
              ))}
            </Cartao>
          ))}
        </div>
      </section>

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

      {/* --------------------------------------------------------- latência */}
      <section id="latencia" className="scroll-mt-20">
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Timer size={13} />
            Quanto tempo cada coisa leva
          </span>
        </TituloSecao>
        <Cartao className="py-0">
          {LATENCIAS.map((l, i) => (
            <div
              key={l.caminho}
              className={
                i === 0
                  ? "flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-4"
                  : "flex flex-col gap-1 border-t border-[var(--borda)] py-3 sm:flex-row sm:items-baseline sm:gap-4"
              }
            >
              <span className="w-full text-sm font-medium sm:w-64">{l.caminho}</span>
              <span className="w-28 shrink-0 text-sm tabular-nums text-[var(--acento)]">
                {l.tempo}
              </span>
              <span className="flex-1 text-[13px] text-[var(--texto-fraco)]">{l.detalhe}</span>
            </div>
          ))}
        </Cartao>
      </section>

      {/* -------------------------------------------------------------- API */}
      <section id="api" className="scroll-mt-20">
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Terminal size={13} />
            A API
          </span>
        </TituloSecao>
        <div className="grid gap-3 2xl:grid-cols-2">
          {ROTAS_API.map((r) => (
            <Cartao key={r.rota} className="space-y-2">
              <p className="flex items-center gap-2">
                <Selo cor={r.metodo === "GET" ? "neutro" : "alerta"}>{r.metodo}</Selo>
                <code className="font-mono text-[13px] font-medium">{r.rota}</code>
              </p>
              <dl className="space-y-1 text-[13px]">
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-[var(--texto-fraco)]">chama</dt>
                  <dd>{r.quem}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-[var(--texto-fraco)]">corpo</dt>
                  <dd className="font-mono text-[12px]">{r.corpo}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-[var(--texto-fraco)]">resposta</dt>
                  <dd className="text-[var(--texto-fraco)]">{r.resposta}</dd>
                </div>
              </dl>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------- variáveis */}
      <section id="variaveis" className="scroll-mt-20">
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <KeyRound size={13} />
            Variáveis de ambiente
          </span>
        </TituloSecao>
        <Cartao className="space-y-3">
          <p className="text-sm text-[var(--texto-fraco)]">
            No Next.js, tudo que começa com NEXT_PUBLIC vai para o bundle e é público. O resto
            fica no servidor. Trocar essa fronteira de lugar é como um segredo vaza sem ninguém
            perceber.
          </p>
          <div className="space-y-2">
            {VARIAVEIS.map((v) => (
              <div
                key={v.nome}
                className="flex flex-col gap-1 rounded-lg bg-[var(--superficie-2)] px-3 py-2.5 sm:flex-row sm:items-baseline sm:gap-3"
              >
                <code className="shrink-0 font-mono text-[12px] font-medium sm:w-72">
                  {v.nome}
                </code>
                <span className="shrink-0 text-[11px] uppercase tracking-wide text-[var(--texto-fraco)] sm:w-32">
                  {v.onde}
                </span>
                <span className="flex-1 text-[13px] text-[var(--texto-fraco)]">{v.nota}</span>
              </div>
            ))}
          </div>
        </Cartao>
      </section>

      {/* ----------------------------------------------------------- deploy */}
      <section id="deploy" className="scroll-mt-20">
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <GitBranch size={13} />
            Como o deploy acontece
          </span>
        </TituloSecao>
        <Cartao className="space-y-3 text-sm leading-relaxed">
          <p>
            O repositório é privado no GitHub e está ligado à Vercel. Todo push para a branch
            principal dispara um deploy de produção; o diretório raiz do projeto na Vercel é{" "}
            <code className="font-mono text-[12px]">web</code>, então o app React Native no
            mesmo repositório não interfere.
          </p>
          <p>
            Um hook de pre-commit roda a busca por segredos antes de cada commit. Ele procura
            formatos de credencial, não valores específicos: uma chave rotacionada continuaria
            passando por uma lista fixa de valores conhecidos.
          </p>
          <p>
            O aplicativo tem dois caminhos. Mudança só de JavaScript vai por atualização over
            the air e chega em quem já tem o app instalado, sem passar por loja. Mudança de
            dependência nativa ou de SDK exige um build novo. Publique nos dois canais, preview
            e production: um APK gerado no preview não recebe atualização publicada só no
            production.
          </p>
          <p>
            O banco não tem deploy automático de propósito. As migrações são aplicadas à mão,
            em ordem, porque uma alteração errada de esquema em produção não tem desfazer fácil.
          </p>
        </Cartao>
      </section>

      {/* --------------------------------------------------------- comandos */}
      <section id="comandos" className="scroll-mt-20">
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

      {/* ---------------------------------------------------------- dúvidas */}
      <section id="duvidas" className="scroll-mt-20">
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <HelpCircle size={13} />
            Dúvidas frequentes
          </span>
        </TituloSecao>
        <Cartao className="py-0">
          {DUVIDAS.map((d) => (
            <Sintoma key={d.titulo} titulo={d.titulo}>
              <p>{d.solucao}</p>
            </Sintoma>
          ))}
        </Cartao>
      </section>

      {/* -------------------------------------------------------- glossário */}
      <section id="glossario" className="scroll-mt-20">
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Languages size={13} />
            Glossário
          </span>
        </TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {GLOSSARIO.map((g) => (
            <Cartao key={g.termo}>
              <p className="text-sm font-medium">{g.termo}</p>
              <p className="mt-1 text-[13px] text-[var(--texto-fraco)]">{g.texto}</p>
            </Cartao>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------- README */}
      <section id="readme" className="scroll-mt-20">
        <TituloSecao
          acao={
            <span className="text-xs text-[var(--texto-fraco)]">
              {README.length} seções, geradas do arquivo
            </span>
          }
        >
          <span className="flex items-center gap-1.5">
            <FileText size={13} />O README, na íntegra
          </span>
        </TituloSecao>
        <Cartao className="mb-3">
          <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
            <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            É o mesmo <code className="font-mono text-[12px]">README.md</code> do repositório,
            convertido na hora do build. Não é cópia: mudar o arquivo muda esta tela, e por isso
            as duas nunca divergem.
          </p>
        </Cartao>
        <Readme />
      </section>

      <section>
        <TituloSecao>Onde continuar</TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/hardware", rotulo: "Guia de montagem", icone: Cable },
            { href: "/alexa", rotulo: "Comandos de voz", icone: Mic },
            { href: "/dispositivos", rotulo: "Cadastrar aparelho", icone: Cpu },
            { href: "/baixar", rotulo: "Baixar o aplicativo", icone: Download },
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
