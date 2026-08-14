import { Linking, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Apple, Check, Clock, Download, Monitor, QrCode, Smartphone } from "lucide-react-native";
import { espaco, raio, useTema } from "../lib/tema";
import { Cartao, Selo, Texto, Titulo } from "../components/ui";

/**
 * Onde baixar o app nas outras plataformas.
 *
 * Parece redundante dentro do próprio app, e é para o Android. Mas quem está
 * aqui muitas vezes quer instalar no celular de outra pessoa, ou saber se
 * existe versão para o computador. A rota espelha a do painel web.
 */

const CONTA = "estevam5s";
const PROJETO = "controle-iot";
const BUILD = "87d95785-9b20-4078-a1d3-af629693afdc";

type Plataforma = {
  id: string;
  nome: string;
  detalhe: string;
  estado: "disponivel" | "em-breve" | "indisponivel";
  link?: string;
  icone: typeof Smartphone;
};

const PLATAFORMAS: Plataforma[] = [
  {
    id: "android",
    nome: "Android",
    detalhe:
      "APK para instalar direto, sem passar pela Play Store. O botão abre a página do build, com QR code.",
    estado: "disponivel",
    link: `https://expo.dev/accounts/${CONTA}/projects/${PROJETO}/builds/${BUILD}`,
    icone: Smartphone,
  },
  {
    id: "expo-go",
    nome: "Expo Go",
    detalhe:
      "Para testar no iPhone sem instalar nada permanente. Instale o Expo Go, rode npm start em App/ e aponte a câmera para o QR code.",
    estado: "disponivel",
    link: "https://expo.dev/go",
    icone: QrCode,
  },
  {
    id: "ios",
    nome: "iPhone e iPad",
    detalhe:
      "Build assinado para TestFlight. Depende de uma conta paga no Apple Developer Program, que custa 99 dólares por ano.",
    estado: "em-breve",
    icone: Apple,
  },
  {
    id: "desktop",
    nome: "Windows, Linux e macOS",
    detalhe:
      "Janela própria, com ícone na bandeja e avisos do sistema. Feita com Tauri, então o instalador tem alguns megabytes em vez de centenas. Um arquivo por sistema: .dmg, .msi, .AppImage/.deb/.rpm e PKGBUILD no Arch.",
    estado: "disponivel",
    link: "https://github.com/estevam5s/alexa-iot/releases/latest",
    icone: Monitor,
  },
];

export default function Baixar() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{
        padding: espaco.lg,
        paddingBottom: insets.bottom + espaco.xxl,
        gap: espaco.lg,
      }}
    >
      <Texto fraco tamanho={14}>
        A mesma conta do painel, os mesmos aparelhos. Nada para configurar de novo.
      </Texto>

      {PLATAFORMAS.map((p) => {
        const Icone = p.icone;
        const disponivel = p.estado === "disponivel";
        return (
          <Cartao key={p.id} style={{ gap: espaco.sm, opacity: disponivel ? 1 : 0.75 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: espaco.sm,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm, flex: 1 }}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: raio.sm,
                    backgroundColor: cores.superficie2,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icone size={17} color={disponivel ? cores.acento : cores.textoFraco} />
                </View>
                <Texto peso="600" tamanho={15}>
                  {p.nome}
                </Texto>
              </View>

              {p.estado === "disponivel" && (
                <Selo tom="aceso">
                  <Check size={10} color={cores.aceso} /> disponível
                </Selo>
              )}
              {p.estado === "em-breve" && (
                <Selo tom="alerta">
                  <Clock size={10} color={cores.acento} /> em breve
                </Selo>
              )}
              {p.estado === "indisponivel" && <Selo>ainda não</Selo>}
            </View>

            <Texto fraco tamanho={13}>
              {p.detalhe}
            </Texto>

            {p.link && (
              <Pressable
                onPress={() => Linking.openURL(p.link!)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingVertical: espaco.md,
                  borderRadius: raio.md,
                  borderWidth: 1,
                  borderColor: cores.borda,
                }}
              >
                <Download size={15} color={cores.texto} />
                <Texto peso="600" tamanho={14}>
                  Abrir
                </Texto>
              </Pressable>
            )}
          </Cartao>
        );
      })}

      <View style={{ gap: espaco.sm }}>
        <Titulo>Instalando o APK no Android</Titulo>
        <Cartao style={{ gap: espaco.sm }}>
          {[
            "Baixe o arquivo no próprio celular. Por computador e cabo funciona, mas dá mais trabalho.",
            "Na primeira vez o Android pergunta se aquele navegador pode instalar aplicativos. Autorize e volte.",
            "O Play Protect avisa que o app não veio da loja. É normal para APK assinado por conta própria.",
            "Entre com o mesmo login do painel: aparelhos, agendamentos e histórico já aparecem.",
          ].map((t, i) => (
            <View key={t} style={{ flexDirection: "row", gap: espaco.sm }}>
              <Texto fraco tamanho={13} peso="600">
                {i + 1}.
              </Texto>
              <Texto fraco tamanho={13} style={{ flex: 1 }}>
                {t}
              </Texto>
            </View>
          ))}
        </Cartao>
      </View>
    </ScrollView>
  );
}
