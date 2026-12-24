import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import {
  CalendarClock,
  ChevronDown,
  Cpu,
  Database,
  KeyRound,
  Radio,
  ShieldCheck,
  Timer,
  UploadCloud,
} from "lucide-react-native";
import { espaco, raio, useTema } from "../lib/tema";
import { Cartao, Texto, Titulo } from "../components/ui";
import Readme from "../components/readme";

const SECOES = [
  {
    titulo: "Como o comando chega no aparelho",
    icone: Radio,
    paragrafos: [
      "Existem três formas de controlar, e as três terminam no mesmo lugar. Pela voz, a Alexa entrega o comando na nuvem do Sinric Pro, que mantém um WebSocket aberto com o ESP32. Pelo painel ou pelo app, a requisição vai para a API na Vercel, que publica no broker MQTT da VPS.",
      "Nenhum desses caminhos exige abrir porta no roteador: em todos, quem inicia a conexão é a placa, de dentro para fora.",
      "A volta é o Realtime do Supabase. O firmware grava telemetria em até 2,5 segundos após cada mudança, e o app escuta essa alteração.",
    ],
  },
  {
    titulo: "Por que o app não fala MQTT direto",
    icone: ShieldCheck,
    paragrafos: [
      "Seria mais rápido, mas a credencial do broker precisaria estar no bundle, e bundle de app é tão inspecionável quanto o de um site.",
      "Quem publica é o servidor, com a senha guardada nas variáveis de ambiente. Consequência prática: o app precisa de internet mesmo estando na mesma rede da placa.",
    ],
  },
  {
    titulo: "Como os agendamentos rodam sozinhos",
    icone: CalendarClock,
    paragrafos: [
      "Quem executa é o banco, com um cron a cada minuto. Vale com o app fechado e o celular desligado.",
      "O cron chama a API, que publica no broker. Como MQTT não garante entrega, existe uma segunda camada: junto de cada telemetria o firmware pergunta se ficou algum comando para trás.",
      "Comandos com mais de dez minutos são descartados, para um agendamento antigo não acender a luz de madrugada.",
    ],
  },
  {
    titulo: "O que protege o quê",
    icone: ShieldCheck,
    paragrafos: [
      "Toda tabela tem RLS ligada. A chave que vai no app não abre nada sozinha: sem usuário autenticado, as consultas voltam vazias.",
      "O firmware não carrega a chave de serviço. Ele usa um token próprio, e se vazar o estrago é um aparelho, não a base.",
      "O broker exige usuário e senha, com ACL por tópico.",
    ],
  },
  {
    titulo: "O que o banco guarda",
    icone: Database,
    paragrafos: [
      "Nove tabelas: perfil, aparelhos, pinagem, comandos, telemetria, eventos, efeitos, agendamentos e cenas.",
      "Realtime está ligado em quatro delas, respeitando as mesmas policies: cada usuário recebe só os eventos dos próprios aparelhos.",
    ],
  },
  {
    titulo: "Os firmwares",
    icone: Cpu,
    paragrafos: [
      "luz-completo é o principal para relé. cafeteira é o mesmo desenho em outra placa. luz-rgb troca o relé pela fita WS2812B e acrescenta cor e efeitos.",
      "diagnostico-rele não controla nada: varre os GPIOs para descobrir onde o fio está ligado quando o relé não responde.",
      "O core do ESP32 está fixado na versão 2.0.17, não na 3.x, por espaço em disco. A SinricPro 4.x usa std::variant, que é C++17, então os scripts forçam -std=gnu++17.",
    ],
  },
  {
    titulo: "Por que quase nada pede cabo",
    icone: UploadCloud,
    paragrafos: [
      "Rede Wi-Fi, credenciais do Sinric, broker, GPIO de saída e número de LEDs não vivem no firmware: ficam no banco. A placa consulta a cada minuto passando o token e a versão que tem, e se houver versão maior ela grava na memória interna e reinicia.",
      "Campo em branco significa 'não informado', nunca 'apagar'. Isso importa na senha do Wi-Fi, que o formulário nunca recebe de volta preenchida.",
      "Trocar de Wi-Fi tem rede de segurança: a rede nova entra em teste e, se a placa não conectar, ela volta para a anterior e marca a configuração como recusada. Uma senha errada não deixa a placa inalcançável.",
      "O que ainda precisa de gravação é o código do firmware, e mesmo isso vai pela rede com o comando de OTA.",
    ],
  },
  {
    titulo: "Quanto tempo cada coisa leva",
    icone: Timer,
    paragrafos: [
      "Comando pelo app em produção: cerca de um segundo, porque quem publica no broker é o servidor e não o celular.",
      "Comando por voz: de um a três segundos, entre reconhecimento na Amazon, repasse ao Sinric e entrega pelo WebSocket.",
      "Confirmação de volta na tela: até 2,5 segundos, que é o intervalo em que o firmware grava telemetria.",
      "Agendamento: até 60 segundos do horário marcado, porque o cron do banco acorda a cada minuto. Configuração salva: também até 60 segundos.",
    ],
  },
  {
    titulo: "Trocar de conta do Sinric Pro",
    icone: KeyRound,
    paragrafos: [
      "Mudam três valores: App Key e App Secret, que são da conta, e o Device ID, que é de cada aparelho. Os três são editáveis em Ajustes, sem mexer em arquivo, e a placa aplica sozinha.",
      "Não muda nada em Wi-Fi, broker, Supabase, agendamentos, cenas, histórico ou firmware compilado.",
      "Falta a parte que o painel não alcança: no aplicativo da Alexa, desative a skill do Sinric Pro, vincule de novo com o e-mail da conta nova e mande procurar dispositivos.",
      "O roteiro completo, com os comandos e o que fazer quando dá errado, está em docs/trocar-conta-sinric.md no repositório.",
    ],
  },
];

function Secao({
  titulo,
  icone: Icone,
  paragrafos,
}: {
  titulo: string;
  icone: typeof Radio;
  paragrafos: string[];
}) {
  const { cores } = useTema();
  const [aberta, setAberta] = useState(false);

  return (
    <Cartao style={{ padding: 0 }}>
      <Pressable
        onPress={() => setAberta((a) => !a)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: espaco.md,
          padding: espaco.lg,
        }}
      >
        <Icone size={18} color={cores.acento} />
        <Texto peso="500" tamanho={15} style={{ flex: 1 }}>
          {titulo}
        </Texto>
        <View style={{ transform: [{ rotate: aberta ? "180deg" : "0deg" }] }}>
          <ChevronDown size={17} color={cores.textoFraco} />
        </View>
      </Pressable>

      {aberta && (
        <View style={{ paddingHorizontal: espaco.lg, paddingBottom: espaco.lg, gap: espaco.sm }}>
          {paragrafos.map((p) => (
            <Texto key={p.slice(0, 30)} fraco tamanho={13} style={{ lineHeight: 20 }}>
              {p}
            </Texto>
          ))}
        </View>
      )}
    </Cartao>
  );
}

export default function Documentacao() {
  const { cores } = useTema();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{ padding: espaco.lg, paddingBottom: espaco.xxl, gap: espaco.md }}
    >
      <Texto fraco tamanho={14} style={{ marginBottom: espaco.sm }}>
        Como o projeto funciona por dentro. Toque para abrir cada tópico.
      </Texto>

      {SECOES.map((s) => (
        <Secao key={s.titulo} titulo={s.titulo} icone={s.icone} paragrafos={s.paragrafos} />
      ))}

      <View style={{ gap: espaco.sm, marginTop: espaco.md }}>
        <Titulo>O README, na íntegra</Titulo>
        <Texto fraco tamanho={12}>
          É o mesmo README.md do repositório, convertido na hora do build. Mudar o arquivo muda
          esta tela, então as duas nunca divergem.
        </Texto>
        <Readme />
      </View>

      <Cartao style={{ marginTop: espaco.md }}>
        <Texto fraco tamanho={12} style={{ lineHeight: 18 }}>
          O guia de montagem, com pinagem e diagnóstico, está na tela Ligação. Os comandos de
          terminal ficam no README do repositório.
        </Texto>
      </Cartao>
    </ScrollView>
  );
}
