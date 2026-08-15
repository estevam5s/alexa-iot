import { View } from "react-native";
import { Cpu, Info, MapPin, Usb, Wifi, WifiOff } from "lucide-react-native";
import { espaco, MONO, raio, useTema } from "../lib/tema";
import { Cartao, Linha, Texto, Titulo } from "./ui";
import type { Dispositivo } from "../lib/tipos";

/**
 * Onde a placa está, visto do celular.
 *
 * O painel e o aplicativo de computador reconhecem a placa pela USB: um pelo
 * diálogo da Web Serial, o outro lendo as portas direto do sistema. O celular
 * não tem nem uma coisa nem outra — no iOS não existe serial para aplicativo
 * comum, e no Android o USB host não passa pelo Expo Go.
 *
 * Fingir que dá seria pior que dizer que não dá. O que esta tela mostra é o que
 * o celular realmente sabe, e sabe bem: em que rede a placa entrou, com que IP,
 * com que sinal e há quanto tempo falou. Para a maioria das dúvidas — "ela
 * pegou a rede nova?" — isso responde melhor que ver a porta USB, porque
 * responde de qualquer lugar.
 */

function forcaDoSinal(rssi: number | null): { rotulo: string; detalhe: string } {
  if (rssi === null) return { rotulo: "sem leitura", detalhe: "a placa ainda não reportou" };
  if (rssi >= -55) return { rotulo: "ótimo", detalhe: `${rssi} dBm` };
  if (rssi >= -67) return { rotulo: "bom", detalhe: `${rssi} dBm` };
  if (rssi >= -75) return { rotulo: "fraco", detalhe: `${rssi} dBm, quedas são esperadas` };
  return { rotulo: "muito fraco", detalhe: `${rssi} dBm, aproxime do roteador` };
}

export default function ReconhecerPlaca({
  dispositivo,
  rssi = null,
}: {
  dispositivo: Dispositivo;
  /** Último RSSI da telemetria, quando a tela já tiver carregado. */
  rssi?: number | null;
}) {
  const { cores } = useTema();
  const online = dispositivo.status === "online";
  const sinal = forcaDoSinal(rssi);

  return (
    <Cartao style={{ gap: espaco.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
        {online ? (
          <Wifi size={17} color={cores.aceso} />
        ) : (
          <WifiOff size={17} color={cores.textoFraco} />
        )}
        <Titulo>Onde a placa está</Titulo>
      </View>

      <Linha
        rotulo="Rede"
        valor={dispositivo.wifi_ssid ?? "não informada"}
        icone={<Wifi size={14} color={cores.textoFraco} />}
      />
      <Linha
        rotulo="IP na rede"
        valor={dispositivo.ip_local ?? "sem contato"}
        icone={<MapPin size={14} color={cores.textoFraco} />}
      />
      <Linha
        rotulo="Sinal"
        valor={`${sinal.rotulo} · ${sinal.detalhe}`}
        icone={<Cpu size={14} color={cores.textoFraco} />}
      />

      {dispositivo.ip_local && (
        <View
          style={{
            backgroundColor: cores.superficie2,
            borderRadius: raio.sm,
            padding: espaco.md,
            gap: 4,
          }}
        >
          <Texto fraco tamanho={11} peso="500">
            GRAVAR PELA REDE, DE UM COMPUTADOR
          </Texto>
          <Texto tamanho={12} selectable style={{ fontFamily: MONO }}>
            {`./scripts/gravar.sh ${dispositivo.saida === "ws2812" ? "rgb" : "completo"} ota ${dispositivo.ip_local}`}
          </Texto>
        </View>
      )}

      <View style={{ flexDirection: "row", gap: espaco.sm }}>
        <Usb size={14} color={cores.acento} style={{ marginTop: 2 }} />
        <Texto fraco tamanho={12} style={{ flex: 1, lineHeight: 18 }}>
          Reconhecer a placa pelo cabo é coisa de computador: no iPhone não existe porta serial
          para aplicativo comum, e no Android o acesso USB não passa pelo Expo Go. Essa parte
          fica no painel e no aplicativo de computador.
        </Texto>
      </View>

      <View style={{ flexDirection: "row", gap: espaco.sm }}>
        <Info size={14} color={cores.acento} style={{ marginTop: 2 }} />
        <Texto fraco tamanho={12} style={{ flex: 1, lineHeight: 18 }}>
          Trocar de rede não precisa de cabo nenhum: mude o nome e a senha aqui embaixo e a
          placa aplica sozinha em até um minuto. Se a senha estiver errada, ela volta para a
          rede anterior em vez de sumir.
        </Texto>
      </View>
    </Cartao>
  );
}
