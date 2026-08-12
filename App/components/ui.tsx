import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from "react-native";
import { espaco, raio, useTema } from "../lib/tema";

export function Cartao({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle | ViewStyle[];
}) {
  const { cores } = useTema();
  return (
    <View
      style={[
        {
          backgroundColor: cores.superficie,
          borderColor: cores.borda,
          borderWidth: StyleSheet.hairlineWidth * 2,
          borderRadius: raio.lg,
          padding: espaco.lg,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Titulo({ children }: { children: ReactNode }) {
  const { cores } = useTema();
  return (
    <Text
      style={{
        color: cores.textoFraco,
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 0.8,
        textTransform: "uppercase",
        marginBottom: espaco.sm,
      }}
    >
      {children}
    </Text>
  );
}

export function Texto({
  children,
  fraco,
  tamanho = 15,
  peso = "400",
  cor,
  style,
  ...resto
}: {
  children: ReactNode;
  fraco?: boolean;
  tamanho?: number;
  peso?: "400" | "500" | "600" | "700";
  cor?: string;
} & TextProps) {
  const { cores } = useTema();
  return (
    <Text
      style={[
        { color: cor ?? (fraco ? cores.textoFraco : cores.texto), fontSize: tamanho, fontWeight: peso },
        style,
      ]}
      {...resto}
    >
      {children}
    </Text>
  );
}

type Variante = "primario" | "neutro" | "sutil";

export function Botao({
  children,
  onPress,
  variante = "neutro",
  desabilitado,
  carregando,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  variante?: Variante;
  desabilitado?: boolean;
  carregando?: boolean;
  style?: ViewStyle;
}) {
  const { cores } = useTema();

  const fundo =
    variante === "primario" ? cores.texto : variante === "sutil" ? "transparent" : cores.superficie;
  const borda = variante === "sutil" ? "transparent" : variante === "primario" ? cores.texto : cores.borda;
  const corTexto = variante === "primario" ? cores.fundo : cores.texto;

  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado || carregando}
      style={({ pressed }) => [
        {
          backgroundColor: fundo,
          borderColor: borda,
          borderWidth: StyleSheet.hairlineWidth * 2,
          borderRadius: raio.md,
          paddingVertical: 14,
          paddingHorizontal: espaco.lg,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: espaco.sm,
          opacity: desabilitado || carregando ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {carregando ? (
        <ActivityIndicator size="small" color={corTexto} />
      ) : (
        <Text style={{ color: corTexto, fontSize: 15, fontWeight: "600" }}>{children}</Text>
      )}
    </Pressable>
  );
}

export function Campo({
  rotulo,
  dica,
  ...resto
}: { rotulo: string; dica?: string } & TextInputProps) {
  const { cores } = useTema();
  return (
    <View style={{ marginBottom: espaco.lg }}>
      <Text style={{ color: cores.texto, fontSize: 14, fontWeight: "500", marginBottom: 6 }}>
        {rotulo}
      </Text>
      <TextInput
        placeholderTextColor={cores.textoFraco}
        style={{
          backgroundColor: cores.fundo,
          borderColor: cores.borda,
          borderWidth: StyleSheet.hairlineWidth * 2,
          borderRadius: raio.md,
          paddingHorizontal: espaco.md,
          paddingVertical: 12,
          fontSize: 15,
          color: cores.texto,
        }}
        {...resto}
      />
      {dica && (
        <Text style={{ color: cores.textoFraco, fontSize: 12, marginTop: 4 }}>{dica}</Text>
      )}
    </View>
  );
}

export function Selo({
  children,
  tom = "neutro",
}: {
  children: ReactNode;
  tom?: "neutro" | "aceso" | "alerta";
}) {
  const { cores } = useTema();
  const fundo =
    tom === "aceso" ? `${cores.aceso}22` : tom === "alerta" ? `${cores.acento}22` : cores.superficie2;
  const corTexto = tom === "aceso" ? cores.aceso : tom === "alerta" ? cores.acento : cores.textoFraco;

  return (
    <View
      style={{
        backgroundColor: fundo,
        borderRadius: raio.sm,
        paddingHorizontal: espaco.sm,
        paddingVertical: 3,
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
      }}
    >
      <Text style={{ color: corTexto, fontSize: 12, fontWeight: "500" }}>{children}</Text>
    </View>
  );
}

export function Linha({
  rotulo,
  valor,
  icone,
}: {
  rotulo: string;
  valor: string;
  icone?: ReactNode;
}) {
  const { cores } = useTema();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 7,
        gap: espaco.md,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm, flexShrink: 1 }}>
        {icone}
        <Text style={{ color: cores.textoFraco, fontSize: 14 }}>{rotulo}</Text>
      </View>
      <Text style={{ color: cores.texto, fontSize: 14, fontWeight: "500" }} numberOfLines={1}>
        {valor}
      </Text>
    </View>
  );
}

export function Vazio({
  icone,
  titulo,
  texto,
}: {
  icone: ReactNode;
  titulo: string;
  texto: string;
}) {
  const { cores } = useTema();
  return (
    <View style={{ alignItems: "center", paddingVertical: espaco.xxl, gap: 6 }}>
      {icone}
      <Text style={{ color: cores.texto, fontSize: 15, fontWeight: "500" }}>{titulo}</Text>
      <Text style={{ color: cores.textoFraco, fontSize: 13, textAlign: "center", maxWidth: 280 }}>
        {texto}
      </Text>
    </View>
  );
}

export function Carregando() {
  const { cores } = useTema();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: cores.fundo }}>
      <ActivityIndicator color={cores.acento} />
    </View>
  );
}
