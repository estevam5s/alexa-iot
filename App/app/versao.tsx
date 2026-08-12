import { ScrollView, StyleSheet, View } from "react-native";
import { Cpu } from "lucide-react-native";
import { ATUALIZADO_EM, HISTORICO, PILHA, VERSAO } from "../lib/projeto";
import { espaco, raio, useTema } from "../lib/tema";
import { Cartao, Selo, Texto, Titulo } from "../components/ui";

export default function Versao() {
  const { cores } = useTema();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{ padding: espaco.lg, paddingBottom: espaco.xxl, gap: espaco.xl }}
    >
      <Cartao style={{ alignItems: "center", paddingVertical: espaco.xl }}>
        <Texto tamanho={30} peso="700" cor={cores.acento}>
          {VERSAO}
        </Texto>
        <Texto fraco tamanho={13} style={{ marginTop: 2 }}>
          atualizado em {ATUALIZADO_EM}
        </Texto>
      </Cartao>

      <View style={{ gap: espaco.sm }}>
        <Titulo>O que roda por baixo</Titulo>
        <Cartao style={{ padding: 0 }}>
          {PILHA.map((c, i) => (
            <View
              key={c.nome}
              style={{
                padding: espaco.md,
                borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth * 2,
                borderTopColor: cores.borda,
                gap: 4,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
                <Cpu size={14} color={cores.textoFraco} />
                <Texto peso="500" tamanho={14} style={{ flex: 1 }}>
                  {c.nome}
                </Texto>
                <Selo>{c.versao}</Selo>
              </View>
              <Texto fraco tamanho={12} style={{ marginLeft: 22 }}>
                {c.papel}
              </Texto>
            </View>
          ))}
        </Cartao>
      </View>

      <View style={{ gap: espaco.sm }}>
        <Titulo>O que mudou</Titulo>
        {HISTORICO.map((m, i) => (
          <Cartao key={m.versao} style={{ flexDirection: "row", gap: espaco.md }}>
            {/* Linha do tempo: a bolinha cheia marca a versão em uso. */}
            <View style={{ alignItems: "center" }}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: raio.cheio,
                  backgroundColor: i === 0 ? cores.acento : "transparent",
                  borderWidth: i === 0 ? 0 : 2,
                  borderColor: cores.borda,
                }}
              />
              {i < HISTORICO.length - 1 && (
                <View style={{ width: 1, flex: 1, backgroundColor: cores.borda, marginTop: 4 }} />
              )}
            </View>

            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: espaco.sm,
                  marginBottom: espaco.sm,
                }}
              >
                <Texto peso="600" tamanho={15}>
                  {m.versao}
                </Texto>
                {i === 0 && <Selo tom="aceso">em uso</Selo>}
              </View>

              {m.itens.map((item) => (
                <View key={item} style={{ flexDirection: "row", gap: espaco.sm, paddingVertical: 3 }}>
                  <View
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: cores.textoFraco,
                      marginTop: 7,
                    }}
                  />
                  <Texto tamanho={13} style={{ flex: 1 }}>
                    {item}
                  </Texto>
                </View>
              ))}
            </View>
          </Cartao>
        ))}
      </View>
    </ScrollView>
  );
}
