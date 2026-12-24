import { ScrollView, View } from "react-native";
import {
  Blinds,
  Camera,
  Check,
  Coffee,
  Cpu,
  DoorOpen,
  Droplets,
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
} from "lucide-react-native";
import { INTEGRACOES, type Integracao } from "../lib/projeto";
import { espaco, MONO, raio, useTema } from "../lib/tema";
import { Cartao, Selo, Texto, Titulo } from "../components/ui";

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

const ESTADO: Record<Integracao["estado"], { rotulo: string; tom: "aceso" | "alerta" | "neutro" }> =
  {
    pronta: { rotulo: "funcionando", tom: "aceso" },
    "codigo-pronto": { rotulo: "código pronto", tom: "alerta" },
    estudo: { rotulo: "precisa de estudo", tom: "neutro" },
  };

const SECOES: { titulo: string; descricao: string; estado: Integracao["estado"] }[] = [
  { titulo: "Já funcionando", descricao: "Montado, testado e rodando hoje.", estado: "pronta" },
  {
    titulo: "Código pronto, esperando a placa",
    descricao:
      "Firmware escrito e compilando, gravável por um comando. Falta comprar o hardware — e o primeiro teste no fio, que compilar não substitui.",
    estado: "codigo-pronto",
  },
  { titulo: "Precisa de estudo", descricao: "Possível, com decisões antes.", estado: "estudo" },
];

function CartaoIntegracao({ i }: { i: Integracao }) {
  const { cores } = useTema();
  const Icone = ICONES[i.icone] ?? Puzzle;
  const est = ESTADO[i.estado];

  return (
    <Cartao style={{ gap: espaco.sm }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: espaco.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm, flex: 1 }}>
          <Icone size={18} color={cores.acento} />
          <Texto peso="500" tamanho={15} style={{ flex: 1 }}>
            {i.nome}
          </Texto>
        </View>
        <Selo tom={est.tom}>
          {i.estado === "pronta" && <Check size={10} color={cores.aceso} />}
          {est.rotulo}
        </Selo>
      </View>

      <Texto tamanho={14}>{i.resumo}</Texto>
      <Texto fraco tamanho={13}>
        {i.comoFunciona}
      </Texto>

      {i.cuidado && (
        <View
          style={{
            flexDirection: "row",
            gap: espaco.sm,
            backgroundColor: cores.superficie2,
            borderRadius: raio.sm,
            padding: espaco.md,
          }}
        >
          <TriangleAlert size={14} color={cores.acento} style={{ marginTop: 2 }} />
          <Texto tamanho={12} style={{ flex: 1, lineHeight: 18 }}>
            {i.cuidado}
          </Texto>
        </View>
      )}

      <View
        style={{ borderTopWidth: 1, borderTopColor: cores.borda, paddingTop: espaco.sm, gap: 4 }}
      >
        <Texto fraco tamanho={11} peso="500">
          O QUE PRECISA
        </Texto>
        {i.precisa.map((p) => (
          <View key={p} style={{ flexDirection: "row", gap: espaco.sm }}>
            <View
              style={{
                width: 4,
                height: 4,
                borderRadius: 2,
                backgroundColor: cores.acento,
                marginTop: 6,
              }}
            />
            <Texto fraco tamanho={12} style={{ flex: 1 }}>
              {p}
            </Texto>
          </View>
        ))}
      </View>

      {(i.placas || i.alexa) && (
        <View style={{ gap: 4 }}>
          {i.placas && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Cpu size={13} color={cores.textoFraco} />
              <Texto fraco tamanho={12}>
                {i.placas.join(", ")}
              </Texto>
            </View>
          )}
          {i.alexa && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Mic size={13} color={cores.textoFraco} />
              <Texto fraco tamanho={12}>
                {i.alexa} no Sinric
              </Texto>
            </View>
          )}
        </View>
      )}

      {i.gravar && (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Terminal size={13} color={cores.textoFraco} />
            <Texto fraco tamanho={11} style={{ flex: 1, fontFamily: MONO }}>
              {i.pasta}
            </Texto>
          </View>
          <View
            style={{
              backgroundColor: cores.superficie2,
              borderRadius: raio.sm,
              paddingVertical: espaco.sm,
              paddingHorizontal: espaco.md,
            }}
          >
            <Texto tamanho={12} selectable style={{ fontFamily: MONO }}>
              {i.gravar}
            </Texto>
          </View>
        </View>
      )}
    </Cartao>
  );
}

export default function Integracoes() {
  const { cores } = useTema();
  const prontos = INTEGRACOES.filter((i) => i.gravar).length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{ padding: espaco.lg, paddingBottom: espaco.xxl, gap: espaco.xl }}
    >
      <Texto fraco tamanho={14}>
        O que já está conectado e o que dá para acrescentar ao projeto. {prontos} aparelhos têm
        firmware pronto no repositório.
      </Texto>

      {SECOES.map((s) => {
        const itens = INTEGRACOES.filter((i) => i.estado === s.estado);
        if (itens.length === 0) return null;

        return (
          <View key={s.estado} style={{ gap: espaco.sm }}>
            <Titulo>{s.titulo}</Titulo>
            <Texto fraco tamanho={12} style={{ marginTop: -6, marginBottom: 4 }}>
              {s.descricao}
            </Texto>

            {itens.map((i) => (
              <CartaoIntegracao key={i.nome} i={i} />
            ))}
          </View>
        );
      })}

      <Cartao style={{ gap: espaco.md }}>
        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          <Info size={15} color={cores.acento} style={{ marginTop: 2 }} />
          <Texto fraco tamanho={13} style={{ flex: 1 }}>
            Os aparelhos novos compartilham a biblioteca AlexaIotBase: Wi-Fi, MQTT, telemetria e
            gravação pela rede vêm prontos, e cada sketch fica só com o que muda. Nenhum deles
            altera o firmware das placas que já estão gravadas.
          </Texto>
        </View>
        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          <Info size={15} color={cores.acento} style={{ marginTop: 2 }} />
          <Texto fraco tamanho={13} style={{ flex: 1 }}>
            Cada aparelho novo é uma placa a mais, com device próprio no Sinric e namespace MQTT
            próprio. A conta gratuita do Sinric permite três aparelhos, e a fita e a cafeteira já
            ocupam dois — sem device id os sketches funcionam igual, só sem voz.
          </Texto>
        </View>
      </Cartao>
    </ScrollView>
  );
}
