import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Globe, Mic, Power, Radio, ScrollText, Terminal, Workflow } from "lucide-react-native";
import { useHistorico } from "../../lib/dados";
import { espaco, useTema } from "../../lib/tema";
import Cabecalho from "../../components/cabecalho";
import { Cartao, Carregando, Selo, Texto, Titulo, Vazio } from "../../components/ui";

const ORIGENS: Record<string, { rotulo: string; icone: typeof Globe }> = {
  web: { rotulo: "painel", icone: Globe },
  alexa: { rotulo: "Alexa", icone: Mic },
  mqtt: { rotulo: "MQTT", icone: Radio },
  api: { rotulo: "app", icone: Terminal },
  automacao: { rotulo: "automação", icone: Workflow },
};

function quando(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Historico() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  const { comandos, eventos, carregando, recarregar } = useHistorico();
  const [atualizando, setAtualizando] = useState(false);

  async function puxar() {
    setAtualizando(true);
    await recarregar();
    setAtualizando(false);
  }

  if (carregando) return <Carregando />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{
        padding: espaco.lg,
        paddingTop: insets.top + espaco.md,
        paddingBottom: espaco.xxl,
        gap: espaco.xl,
      }}
      refreshControl={
        <RefreshControl refreshing={atualizando} onRefresh={puxar} tintColor={cores.acento} />
      }
    >
      <Cabecalho
        titulo="Histórico"
        subtitulo="Tudo que passou pelo dispositivo, com a origem de cada comando."
      />

      <View>
        <Titulo>Comandos</Titulo>
        <Cartao style={{ padding: 0 }}>
          {comandos.length === 0 ? (
            <Vazio
              icone={<Power size={28} strokeWidth={1.5} color={cores.textoFraco} />}
              titulo="Nenhum comando"
              texto="Ligue ou desligue a fita e o registro aparece aqui."
            />
          ) : (
            comandos.map((c, i) => {
              const o = ORIGENS[c.origem] ?? ORIGENS.api;
              const Icone = o.icone;
              return (
                <View
                  key={c.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: espaco.sm,
                    padding: espaco.md,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: cores.borda,
                  }}
                >
                  <Power
                    size={15}
                    color={c.acao === "ligar" ? cores.aceso : cores.textoFraco}
                  />
                  <Texto tamanho={14} style={{ flex: 1, textTransform: "capitalize" }}>
                    {c.acao}
                  </Texto>
                  <Selo>
                    <Icone size={10} color={cores.textoFraco} /> {o.rotulo}
                  </Selo>
                  <Texto fraco tamanho={11}>
                    {quando(c.criado_em)}
                  </Texto>
                </View>
              );
            })
          )}
        </Cartao>
      </View>

      <View>
        <Titulo>Eventos do sistema</Titulo>
        <Cartao style={{ padding: 0 }}>
          {eventos.length === 0 ? (
            <Vazio
              icone={<ScrollText size={28} strokeWidth={1.5} color={cores.textoFraco} />}
              titulo="Sem eventos"
              texto="Conexões, quedas e avisos do firmware aparecem nesta lista."
            />
          ) : (
            eventos.map((e, i) => (
              <View
                key={e.id}
                style={{
                  padding: espaco.md,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: cores.borda,
                  gap: 4,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
                  <Selo tom={e.tipo === "erro" ? "alerta" : "neutro"}>{e.tipo}</Selo>
                  <Texto fraco tamanho={11} style={{ marginLeft: "auto" }}>
                    {quando(e.criado_em)}
                  </Texto>
                </View>
                <Texto tamanho={14}>{e.mensagem}</Texto>
              </View>
            ))
          )}
        </Cartao>
      </View>
    </ScrollView>
  );
}
