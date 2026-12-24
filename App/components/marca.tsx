import { Image, View } from "react-native";
import { Texto } from "./ui";
import { useTema } from "../lib/tema";

/**
 * Marca do projeto.
 *
 * O logo é neon sobre preto: em tema claro ele sumiria. Por isso vive dentro de
 * um quadrado escuro próprio, que funciona nos dois temas sem depender do fundo
 * da tela.
 */
export function Marca({ tamanho = 34 }: { tamanho?: number }) {
  const { cores } = useTema();
  return (
    <View
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: Math.round(tamanho * 0.26),
        overflow: "hidden",
        backgroundColor: "#000",
        borderWidth: 1,
        borderColor: cores.borda,
      }}
    >
      <Image
        source={require("../assets/icon.png")}
        style={{ width: "100%", height: "100%" }}
        resizeMode="cover"
      />
    </View>
  );
}

export function MarcaComNome({ tamanho = 34 }: { tamanho?: number }) {
  const { cores } = useTema();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Marca tamanho={tamanho} />
      <Texto tamanho={17} peso="600">
        Alexa
        <Texto tamanho={17} peso="600" cor={cores.acento}>
          IoT
        </Texto>
      </Texto>
    </View>
  );
}
