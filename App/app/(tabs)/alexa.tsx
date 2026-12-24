import { useState } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Check,
  CircleHelp,
  Copy,
  ExternalLink,
  Fan,
  Layers,
  Lightbulb,
  Mic,
  Palette,
  Power,
  Quote,
  Sun,
  Thermometer,
  Timer,
  Wind,
  Workflow,
} from "lucide-react-native";
import { useDispositivo } from "../../lib/dispositivo";
import {
  DIAGNOSTICO,
  DICAS_DE_NOME,
  gruposDeVoz,
  TIPO_SINRIC,
  tipoDeVoz,
} from "../../lib/comandos-voz";
import { espaco, raio, useTema } from "../../lib/tema";
import Cabecalho from "../../components/cabecalho";
import { Cartao, Carregando, Selo, Texto, Titulo } from "../../components/ui";

const ICONES: Record<string, typeof Power> = {
  power: Power,
  sun: Sun,
  palette: Palette,
  thermometer: Thermometer,
  timer: Timer,
  workflow: Workflow,
  layers: Layers,
  wind: Wind,
  fan: Fan,
  "circle-help": CircleHelp,
};

function Frase({ texto }: { texto: string }) {
  const { cores } = useTema();
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    await Clipboard.setStringAsync(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1600);
  }

  return (
    <Pressable
      onPress={copiar}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: espaco.sm,
        backgroundColor: cores.superficie,
        borderColor: cores.borda,
        borderWidth: 1,
        borderRadius: raio.md,
        padding: espaco.md,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Quote size={14} color={cores.acento} />
      <Texto tamanho={14} style={{ flex: 1 }}>
        {texto}
      </Texto>
      {copiado ? (
        <Check size={14} color={cores.aceso} />
      ) : (
        <Copy size={14} color={cores.textoFraco} />
      )}
    </Pressable>
  );
}

export default function Alexa() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  const { dispositivo, carregando } = useDispositivo();

  if (carregando) return <Carregando />;

  const tipo = dispositivo ? tipoDeVoz(dispositivo) : "fita";
  const nome = dispositivo?.nome.toLowerCase() ?? "fita de led";

  const grupos = gruposDeVoz(nome, tipo);
  const sinric = TIPO_SINRIC[tipo];
  const total = grupos.reduce((s, g) => s + g.frases.length, 0);
  const disponiveis = grupos
    .filter((g) => !g.indisponivel)
    .reduce((s, g) => s + g.frases.length, 0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{
        padding: espaco.lg,
        paddingTop: insets.top + espaco.md,
        paddingBottom: espaco.xxl,
        gap: espaco.xl,
      }}
    >
      <Cabecalho
        titulo="Falar com a Alexa"
        subtitulo={`${disponiveis} de ${total} frases funcionam com ${dispositivo?.nome ?? "este aparelho"}. Toque para copiar.`}
        acao={<Mic size={20} color={cores.acento} />}
      />

      <Cartao>
        <Titulo>Como ela chama seu dispositivo</Titulo>
        <Texto tamanho={19} peso="600" cor={cores.acento}>
          {nome}
        </Texto>
        <Texto fraco tamanho={13} style={{ marginTop: espaco.sm }}>
          Vale o nome cadastrado no Sinric Pro, não o daqui.
        </Texto>
        <View
          style={{
            marginTop: espaco.md,
            paddingTop: espaco.sm,
            borderTopWidth: 1,
            borderTopColor: cores.borda,
          }}
        >
          <Texto fraco tamanho={11}>
            Tipo no Sinric Pro
          </Texto>
          <Texto tamanho={13} peso="600">
            {sinric.nome}
          </Texto>
          <Texto fraco tamanho={11} style={{ marginTop: 4 }}>
            {sinric.porque}
          </Texto>
        </View>
      </Cartao>

      <Cartao>
        <Titulo>Escolhendo um bom nome</Titulo>
        {DICAS_DE_NOME.map((d) => (
          <View key={d} style={{ flexDirection: "row", gap: espaco.sm, paddingVertical: 4 }}>
            <View
              style={{
                width: 4,
                height: 4,
                borderRadius: 2,
                backgroundColor: cores.acento,
                marginTop: 7,
              }}
            />
            <Texto fraco tamanho={13} style={{ flex: 1 }}>
              {d}
            </Texto>
          </View>
        ))}
      </Cartao>

      {grupos.map((g) => {
        const Icone = ICONES[g.icone] ?? Power;
        const indisponivel = Boolean(g.indisponivel);
        return (
          <View key={g.id} style={{ gap: espaco.sm, opacity: indisponivel ? 0.45 : 1 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Icone size={13} color={cores.textoFraco} />
                <Titulo>{g.titulo}</Titulo>
              </View>
              {indisponivel && <Selo>{g.indisponivel}</Selo>}
            </View>

            <Texto fraco tamanho={12} style={{ marginTop: -6, marginBottom: 2 }}>
              {g.descricao}
            </Texto>

            {g.frases.map((f) => (
              <Frase key={f} texto={f} />
            ))}
          </View>
        );
      })}

      <View style={{ gap: espaco.sm }}>
        <Titulo>Quando ela não responde</Titulo>
        {DIAGNOSTICO.map((p) => (
          <Cartao key={p.sintoma}>
            <View style={{ flexDirection: "row", gap: espaco.sm }}>
              <CircleHelp size={15} color={cores.acento} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Texto peso="500" tamanho={14} style={{ fontStyle: "italic" }}>
                  {p.sintoma}
                </Texto>
                <Texto fraco tamanho={12} style={{ marginTop: 2 }}>
                  {p.causa}
                </Texto>
                <Texto tamanho={13} style={{ marginTop: 3 }}>
                  {p.acao}
                </Texto>
              </View>
            </View>
          </Cartao>
        ))}
      </View>

      <Cartao>
        <Titulo>Links</Titulo>
        {[
          {
            url: "https://www.amazon.com.br/HOME-Sinric-Pro/dp/B07ZT5VDT8",
            texto: "Skill Sinric Pro na Amazon",
          },
          { url: "https://portal.sinric.pro", texto: "Portal do Sinric Pro" },
        ].map((l) => (
          <Pressable
            key={l.url}
            onPress={() => Linking.openURL(l.url)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: espaco.sm,
              paddingVertical: 7,
            }}
          >
            <ExternalLink size={14} color={cores.textoFraco} />
            <Texto tamanho={14} style={{ textDecorationLine: "underline" }}>
              {l.texto}
            </Texto>
          </Pressable>
        ))}
        <View style={{ flexDirection: "row", gap: espaco.sm, marginTop: espaco.sm }}>
          <Lightbulb size={14} color={cores.textoFraco} style={{ marginTop: 2 }} />
          <Texto fraco tamanho={12} style={{ flex: 1 }}>
            Depois de mudar nome ou tipo, diga "Alexa, procurar dispositivos" e espere os 45
            segundos da busca.
          </Texto>
        </View>
      </Cartao>
    </ScrollView>
  );
}
