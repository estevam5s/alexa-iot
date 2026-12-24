import { Pressable, ScrollView, View } from "react-native";
import { Lightbulb, Zap } from "lucide-react-native";
import { useDispositivo } from "../lib/dispositivo";
import { espaco, raio, useTema } from "../lib/tema";
import { Texto } from "./ui";

/**
 * Troca o aparelho em foco.
 *
 * Some quando só existe um cadastrado: uma fileira com um botão só é ruído.
 * Aparece a partir do segundo, que foi quando a cafeteira entrou no projeto.
 */
export default function SeletorDeDispositivo() {
  const { dispositivos, dispositivo, selecionar } = useDispositivo();
  const { cores } = useTema();

  if (dispositivos.length < 2) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: espaco.sm, paddingRight: espaco.lg }}
    >
      {dispositivos.map((d) => {
        const ativo = d.id === dispositivo?.id;
        const Icone = d.saida === "ws2812" ? Lightbulb : Zap;
        return (
          <Pressable
            key={d.id}
            onPress={() => selecionar(d.id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: espaco.md,
              paddingVertical: espaco.sm,
              borderRadius: raio.md,
              borderWidth: 1,
              borderColor: ativo ? cores.acento : cores.borda,
              backgroundColor: ativo ? cores.superficie2 : "transparent",
            }}
          >
            <Icone size={13} color={ativo ? cores.acento : cores.textoFraco} />
            <Texto tamanho={13} peso={ativo ? "600" : "400"}>
              {d.nome}
            </Texto>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: d.status === "online" ? cores.aceso : cores.apagado,
              }}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
