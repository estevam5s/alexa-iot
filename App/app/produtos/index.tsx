import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { AirVent, ChevronRight, Coffee, Info, Package, Palette } from "lucide-react-native";
import { PRODUTOS } from "../../lib/produtos";
import { espaco, useTema } from "../../lib/tema";
import { Cartao, Selo, Texto, Titulo } from "../../components/ui";

/** Mesmos três ícones do painel, na biblioteca que o React Native usa. */
export const ICONES_PRODUTO: Record<string, typeof Package> = {
  palette: Palette,
  coffee: Coffee,
  "air-vent": AirVent,
};

export default function Produtos() {
  const { cores } = useTema();
  const router = useRouter();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{ padding: espaco.lg, paddingBottom: espaco.xxl, gap: espaco.lg }}
    >
      <Texto fraco tamanho={14}>
        Os três projetos completos: o que cada um faz, o que precisa comprar, como monta, o
        que a Alexa entende e qual firmware roda.
      </Texto>

      {PRODUTOS.map((p) => {
        const Icone = ICONES_PRODUTO[p.icone] ?? Package;
        return (
          <Pressable key={p.slug} onPress={() => router.push(`/produtos/${p.slug}`)}>
            <Cartao style={{ gap: espaco.sm }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: espaco.sm,
                }}
              >
                <Icone size={20} color={cores.acento} />
                <Titulo>{p.nome}</Titulo>
                <View style={{ flex: 1 }} />
                <ChevronRight size={18} color={cores.textoFraco} />
              </View>

              <Selo tom={p.estado === "funcionando" ? "aceso" : "alerta"}>{p.selo}</Selo>

              <Texto tamanho={13}>{p.resumo}</Texto>
              <Texto fraco tamanho={12}>
                {p.chamada}
              </Texto>

              <View
                style={{
                  borderTopWidth: 1,
                  borderTopColor: cores.borda,
                  paddingTop: espaco.sm,
                  gap: 3,
                }}
              >
                {p.numeros.slice(0, 2).map((n) => (
                  <View key={n.rotulo} style={{ flexDirection: "row", gap: espaco.sm }}>
                    <Texto fraco tamanho={11} style={{ flex: 1 }}>
                      {n.rotulo}
                    </Texto>
                    <Texto tamanho={11}>{n.valor}</Texto>
                  </View>
                ))}
                <View style={{ flexDirection: "row", gap: espaco.sm }}>
                  <Texto fraco tamanho={11} style={{ flex: 1 }}>
                    Na Alexa
                  </Texto>
                  <Texto tamanho={11}>{p.sinric}</Texto>
                </View>
              </View>
            </Cartao>
          </Pressable>
        );
      })}

      <Cartao style={{ flexDirection: "row", gap: espaco.sm }}>
        <Info size={15} color={cores.acento} style={{ marginTop: 2 }} />
        <Texto fraco tamanho={12} style={{ flex: 1 }}>
          Produto é o projeto completo, e não o aparelho ligado agora. A placa da cafeteira
          está gravada com o ar-condicionado desde 21/08/2026, e mesmo assim os dois seguem
          documentados e montáveis. Para ver o que está ligado neste instante, o lugar é o
          Painel.
        </Texto>
      </Cartao>
    </ScrollView>
  );
}
