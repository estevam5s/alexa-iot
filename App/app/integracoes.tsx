import { ScrollView, View } from "react-native";
import {
  Check,
  Coffee,
  Info,
  Lightbulb,
  Lock,
  Palette,
  Plug,
  Puzzle,
  Radar,
  Thermometer,
  Wind,
} from "lucide-react-native";
import { INTEGRACOES, type Integracao } from "../lib/projeto";
import { espaco, useTema } from "../lib/tema";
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
};

const ESTADO: Record<Integracao["estado"], { rotulo: string; tom: "aceso" | "alerta" | "neutro" }> =
  {
    pronta: { rotulo: "funcionando", tom: "aceso" },
    possivel: { rotulo: "dá para fazer", tom: "alerta" },
    estudo: { rotulo: "precisa de estudo", tom: "neutro" },
  };

const SECOES: { titulo: string; descricao: string; estado: Integracao["estado"] }[] = [
  { titulo: "Já funcionando", descricao: "Montado, testado e rodando hoje.", estado: "pronta" },
  { titulo: "Dá para fazer", descricao: "O caminho está claro, falta montar.", estado: "possivel" },
  { titulo: "Precisa de estudo", descricao: "Possível, com decisões antes.", estado: "estudo" },
];

export default function Integracoes() {
  const { cores } = useTema();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{ padding: espaco.lg, paddingBottom: espaco.xxl, gap: espaco.xl }}
    >
      <Texto fraco tamanho={14}>
        O que já está conectado e o que dá para acrescentar ao projeto.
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

            {itens.map((i) => {
              const Icone = ICONES[i.icone] ?? Puzzle;
              const est = ESTADO[i.estado];
              return (
                <Cartao key={i.nome} style={{ gap: espaco.sm }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: espaco.sm,
                    }}
                  >
                    <View
                      style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm, flex: 1 }}
                    >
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

                  <View
                    style={{
                      borderTopWidth: 1,
                      borderTopColor: cores.borda,
                      paddingTop: espaco.sm,
                      gap: 4,
                    }}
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
                </Cartao>
              );
            })}
          </View>
        );
      })}

      <Cartao>
        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          <Info size={15} color={cores.acento} style={{ marginTop: 2 }} />
          <Texto fraco tamanho={13} style={{ flex: 1 }}>
            Cada aparelho novo é um ESP32 a mais, com device próprio no Sinric e namespace
            MQTT próprio. A conta gratuita do Sinric permite três aparelhos.
          </Texto>
        </View>
      </Cartao>
    </ScrollView>
  );
}
