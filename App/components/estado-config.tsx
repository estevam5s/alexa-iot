import { View } from "react-native";
import { Check, Clock, TriangleAlert, WifiOff } from "lucide-react-native";
import { espaco, raio, useTema } from "../lib/tema";
import { Texto } from "./ui";
import type { Dispositivo } from "../lib/tipos";

/**
 * Mostra se a placa já aplicou a configuração salva.
 *
 * Mesma informação do painel web, pela mesma razão: "salvei" e "a placa está
 * usando" não são a mesma coisa, e entre uma e outra existe até um minuto — ou
 * nunca, se o aparelho estiver offline.
 */
export default function EstadoConfig({ dispositivo }: { dispositivo: Dispositivo }) {
  const { cores } = useTema();

  const emDia =
    dispositivo.config_aplicada != null &&
    dispositivo.config_aplicada >= dispositivo.config_versao;
  const online = dispositivo.status === "online";

  const { Icone, texto, cor } = emDia
    ? {
        Icone: Check,
        texto: "A placa está usando esta configuração.",
        cor: cores.aceso,
      }
    : online
      ? {
          Icone: Clock,
          texto: "Salvo. A placa aplica em até um minuto e reinicia sozinha.",
          cor: cores.acento,
        }
      : {
          Icone: WifiOff,
          texto: "Salvo, mas o aparelho está offline. Ele aplica assim que voltar.",
          cor: cores.textoFraco,
        };

  return (
    <View
      style={{
        backgroundColor: cores.superficie2,
        borderRadius: raio.md,
        padding: espaco.md,
        gap: 6,
      }}
    >
      <View style={{ flexDirection: "row", gap: espaco.sm }}>
        <Icone size={15} color={cor} style={{ marginTop: 2 }} />
        <Texto tamanho={13} style={{ flex: 1, color: cor }}>
          {texto}
        </Texto>
      </View>

      <Texto fraco tamanho={11}>
        versão salva {dispositivo.config_versao} · na placa{" "}
        {dispositivo.config_aplicada ?? "nenhuma"}
      </Texto>

      {!emDia && (
        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          <TriangleAlert size={12} color={cores.textoFraco} style={{ marginTop: 2 }} />
          <Texto fraco tamanho={11} style={{ flex: 1 }}>
            Se a rede Wi-Fi nova estiver errada, a placa volta sozinha para a anterior e
            continua alcançável.
          </Texto>
        </View>
      )}
    </View>
  );
}
