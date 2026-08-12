import { View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { useTema } from "../lib/tema";
import { Texto } from "./ui";
import type { Telemetria } from "../lib/tipos";

/**
 * Área de sinal desenhada à mão em SVG.
 *
 * Recharts não roda em React Native, e trazer uma biblioteca de gráficos
 * inteira para uma faixa de sessenta pontos não se paga. São duas curvas de
 * Bézier e um preenchimento.
 */
export default function MiniGrafico({
  leituras,
  altura = 120,
}: {
  leituras: Telemetria[];
  altura?: number;
}) {
  const { cores } = useTema();
  const pontos = leituras.filter((l) => l.rssi != null).map((l) => l.rssi as number);

  if (pontos.length < 3) {
    return (
      <View style={{ height: altura, alignItems: "center", justifyContent: "center" }}>
        <Texto fraco tamanho={13}>
          Aguardando leituras para desenhar o gráfico
        </Texto>
      </View>
    );
  }

  const L = 320;
  const A = altura;
  const margem = 8;

  const min = Math.min(...pontos) - 3;
  const max = Math.max(...pontos) + 3;
  const faixa = max - min || 1;

  const x = (i: number) => (i / (pontos.length - 1)) * L;
  const y = (v: number) => margem + (1 - (v - min) / faixa) * (A - margem * 2);

  // Curva suave: cada segmento usa pontos de controle no meio do caminho, o que
  // evita os bicos de uma polilinha simples sem precisar de spline de verdade.
  let d = `M ${x(0)} ${y(pontos[0])}`;
  for (let i = 1; i < pontos.length; i++) {
    const xm = (x(i - 1) + x(i)) / 2;
    d += ` C ${xm} ${y(pontos[i - 1])}, ${xm} ${y(pontos[i])}, ${x(i)} ${y(pontos[i])}`;
  }

  const area = `${d} L ${L} ${A} L 0 ${A} Z`;
  const media = Math.round(pontos.reduce((s, v) => s + v, 0) / pontos.length);

  return (
    <View>
      <Svg width="100%" height={A} viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={cores.acento} stopOpacity="0.32" />
            <Stop offset="1" stopColor={cores.acento} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        <Path d={area} fill="url(#grad)" />
        <Path d={d} stroke={cores.acento} strokeWidth={2} fill="none" />
      </Svg>

      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
        <Texto fraco tamanho={11}>
          {pontos.length} leituras
        </Texto>
        <Texto fraco tamanho={11}>
          média {media} dBm · pior {Math.min(...pontos)} dBm
        </Texto>
      </View>
    </View>
  );
}
