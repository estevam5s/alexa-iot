import { Linking, Pressable, View } from "react-native";
import { Check, CircleAlert, ExternalLink, Star } from "lucide-react-native";
import { CONFERIR_ANTES_DE_COMPRAR, LOJAS_FITA, OPCOES_FITA } from "../lib/compra";
import { espaco, MONO, raio, useTema } from "../lib/tema";
import { Cartao, Selo, Texto } from "./ui";

/**
 * Qual fita comprar e onde.
 *
 * A escolha errada só aparece semanas depois, quando a fita chega e não é a
 * que o firmware controla. Mesma informação do painel web.
 */
export default function OndeComprar({ saida }: { saida: "rele" | "ws2812" }) {
  const { cores } = useTema();

  return (
    <View style={{ gap: espaco.lg }}>
      {OPCOES_FITA.map((o) => {
        const atual = saida === "ws2812" ? o.id === "ws2812" : o.id === "monocromatica";
        return (
          <Cartao
            key={o.id}
            style={{
              gap: espaco.sm,
              borderColor: o.recomendada ? cores.acento : cores.borda,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: espaco.sm,
              }}
            >
              <Texto peso="600" tamanho={15} style={{ flex: 1 }}>
                {o.nome}
              </Texto>
              <View style={{ gap: 4, alignItems: "flex-end" }}>
                {o.recomendada && (
                  <Selo tom="alerta">
                    <Star size={10} color={cores.acento} /> recomendada
                  </Selo>
                )}
                {atual && (
                  <Selo tom="aceso">
                    <Check size={10} color={cores.aceso} /> a sua
                  </Selo>
                )}
              </View>
            </View>

            <Texto fraco tamanho={13}>
              {o.resumo}
            </Texto>

            <View
              style={{
                backgroundColor: cores.superficie2,
                borderRadius: raio.sm,
                padding: espaco.md,
              }}
            >
              <Texto tamanho={13}>
                <Texto fraco tamanho={13}>
                  Faixa de preço:{" "}
                </Texto>
                {o.preco}
              </Texto>
            </View>

            <Texto fraco tamanho={11} peso="600" style={{ letterSpacing: 0.6 }}>
              PROCURE POR
            </Texto>
            {o.procurePor.map((t) => (
              <Texto key={t} tamanho={12} selectable style={{ fontFamily: MONO }}>
                {t}
              </Texto>
            ))}

            {o.vantagens.map((v) => (
              <View key={v} style={{ flexDirection: "row", gap: 6 }}>
                <Check size={13} color={cores.aceso} style={{ marginTop: 2 }} />
                <Texto tamanho={13} style={{ flex: 1 }}>
                  {v}
                </Texto>
              </View>
            ))}
            {o.limites.map((l) => (
              <View key={l} style={{ flexDirection: "row", gap: 6 }}>
                <CircleAlert size={13} color={cores.textoFraco} style={{ marginTop: 2 }} />
                <Texto fraco tamanho={13} style={{ flex: 1 }}>
                  {l}
                </Texto>
              </View>
            ))}
          </Cartao>
        );
      })}

      <View style={{ gap: espaco.sm }}>
        <Texto peso="600" tamanho={14}>
          Onde comprar
        </Texto>
        {LOJAS_FITA.map((loja) => (
          <Pressable
            key={loja.nome}
            onPress={() => Linking.openURL(loja.busca)}
            style={{
              borderWidth: 1,
              borderColor: cores.borda,
              borderRadius: raio.md,
              padding: espaco.md,
              gap: 2,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Texto peso="600" tamanho={14}>
                {loja.nome}
              </Texto>
              <ExternalLink size={13} color={cores.textoFraco} />
            </View>
            <Texto fraco tamanho={11} style={{ textTransform: "uppercase", letterSpacing: 0.6 }}>
              {loja.tipo}
            </Texto>
            <Texto fraco tamanho={13}>
              {loja.nota}
            </Texto>
          </Pressable>
        ))}
        <Texto fraco tamanho={11}>
          Os links abrem a busca da loja, não um anúncio: anúncio sai do ar, busca não.
        </Texto>
      </View>

      <View style={{ gap: espaco.sm }}>
        <Texto peso="600" tamanho={14}>
          Confira no anúncio antes de fechar
        </Texto>
        {CONFERIR_ANTES_DE_COMPRAR.map((c) => (
          <Cartao key={c.titulo} style={{ gap: 4 }}>
            <Texto peso="600" tamanho={13}>
              {c.titulo}
            </Texto>
            <Texto fraco tamanho={13}>
              {c.texto}
            </Texto>
          </Cartao>
        ))}
      </View>
    </View>
  );
}
