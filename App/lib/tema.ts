import { Platform, useColorScheme } from "react-native";

/**
 * Mesma paleta do painel web: neutro quente com acento âmbar. O acento aparece
 * só onde significa algo, como fita acesa ou ação primária.
 */
const claro = {
  fundo: "#faf9f7",
  superficie: "#ffffff",
  superficie2: "#f2f0ec",
  borda: "#e5e2db",
  texto: "#1a1815",
  textoFraco: "#7d776b",
  acento: "#c26a05",
  aceso: "#16a34a",
  apagado: "#a39d90",
  perigo: "#b91c1c",
};

const escuro = {
  fundo: "#100f0d",
  superficie: "#1a1815",
  superficie2: "#2a2723",
  borda: "#2a2723",
  texto: "#f2f0ec",
  textoFraco: "#a39d90",
  acento: "#f5a524",
  aceso: "#22c55e",
  apagado: "#5c574e",
  perigo: "#f87171",
};

export type Cores = typeof claro;

export function useTema() {
  const esquema = useColorScheme();
  const cores = esquema === "dark" ? escuro : claro;
  return { cores, escuro: esquema === "dark" };
}

export const espaco = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const raio = {
  sm: 8,
  md: 10,
  lg: 14,
  cheio: 999,
} as const;

/**
 * Fonte monoespaçada de cada plataforma.
 *
 * "Menlo" só existe no iOS: no Android o nome não resolve e o texto cai numa
 * fonte proporcional, desalinhando comando e tópico MQTT.
 */
export const MONO = Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" });
