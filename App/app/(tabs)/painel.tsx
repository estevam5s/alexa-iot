import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Activity,
  Cable,
  ChevronRight,
  CircuitBoard,
  Cpu,
  Signal,
  Timer,
  TriangleAlert,
  Wifi,
  WifiOff,
} from "lucide-react-native";
import { Link } from "expo-router";
import { useTelemetria } from "../../lib/dados";
import { useDispositivo } from "../../lib/dispositivo";
import { useSessao } from "../../lib/sessao";
import { espaco, useTema } from "../../lib/tema";
import Controle from "../../components/controle";
import MiniGrafico from "../../components/mini-grafico";
import Cabecalho from "../../components/cabecalho";
import { Cartao, Carregando, Linha, Selo, Texto, Titulo, Vazio } from "../../components/ui";
import { Marca } from "../../components/marca";

function duracao(ms: number | null) {
  if (ms == null) return "-";
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m}min ${s % 60}s`;
  return `${s}s`;
}

function qualidade(rssi: number | null) {
  if (rssi == null) return "-";
  if (rssi >= -55) return `${rssi} dBm, excelente`;
  if (rssi >= -67) return `${rssi} dBm, bom`;
  if (rssi >= -78) return `${rssi} dBm, fraco`;
  return `${rssi} dBm, muito fraco`;
}

export default function Painel() {
  const { cores } = useTema();
  const { nome } = useSessao();
  const insets = useSafeAreaInsets();
  const { dispositivo, efeitos, ultimaLeitura, carregando, erro, recarregar, comandar } =
    useDispositivo();
  const leituras = useTelemetria(dispositivo?.id, 60);
  const [atualizando, setAtualizando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);

  async function puxar() {
    setAtualizando(true);
    await recarregar();
    setAtualizando(false);
  }

  async function enviar(acao: string, ajuste?: Record<string, unknown>) {
    setFalha(null);
    try {
      await comandar(acao, ajuste);
    } catch (e) {
      setFalha(e instanceof Error ? e.message : "o comando não chegou");
    }
  }

  if (carregando) return <Carregando />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{
        padding: espaco.lg,
        paddingTop: insets.top + espaco.md,
        paddingBottom: espaco.xxl,
        gap: espaco.lg,
      }}
      refreshControl={
        <RefreshControl refreshing={atualizando} onRefresh={puxar} tintColor={cores.acento} />
      }
    >
      <Cabecalho
        titulo={`Olá, ${nome}`}
        subtitulo="Controle e telemetria do seu dispositivo."
        acao={<Marca tamanho={36} />}
      />

      {erro && (
        <Cartao>
          <View style={{ flexDirection: "row", gap: espaco.sm }}>
            <TriangleAlert size={16} color={cores.perigo} style={{ marginTop: 2 }} />
            <Texto cor={cores.perigo} tamanho={14} style={{ flex: 1 }}>
              {erro}
            </Texto>
          </View>
        </Cartao>
      )}

      {!dispositivo ? (
        <Cartao>
          <Vazio
            icone={<CircuitBoard size={32} strokeWidth={1.5} color={cores.textoFraco} />}
            titulo="Nenhum dispositivo"
            texto="Cadastre o ESP32 pelo painel web para controlá-lo por aqui."
          />
        </Cartao>
      ) : (
        <>
          <Cartao>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: espaco.md,
              }}
            >
              <View style={{ flex: 1 }}>
                <Texto tamanho={17} peso="600">
                  {dispositivo.nome}
                </Texto>
                <Texto fraco tamanho={13}>
                  {dispositivo.placa}
                </Texto>
              </View>
              {dispositivo.status === "online" ? (
                <Selo tom="aceso">
                  <Wifi size={11} color={cores.aceso} /> online
                </Selo>
              ) : (
                <Selo>
                  <WifiOff size={11} color={cores.textoFraco} /> {dispositivo.status}
                </Selo>
              )}
            </View>
          </Cartao>

          {falha && (
            <Cartao>
              <View style={{ flexDirection: "row", gap: espaco.sm }}>
                <TriangleAlert size={16} color={cores.perigo} style={{ marginTop: 2 }} />
                <Texto cor={cores.perigo} tamanho={14} style={{ flex: 1 }}>
                  {falha}
                </Texto>
              </View>
            </Cartao>
          )}

          <Controle dispositivo={dispositivo} efeitos={efeitos} onComando={enviar} />

          <Link href="/ligacao" asChild>
            <Pressable>
              <Cartao>
                <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.md }}>
                  <Cable size={18} color={cores.acento} />
                  <View style={{ flex: 1 }}>
                    <Texto peso="500" tamanho={15}>
                      Como montar
                    </Texto>
                    <Texto fraco tamanho={12}>
                      Pinagem, passo a passo e o que fazer quando não funciona
                    </Texto>
                  </View>
                  <ChevronRight size={17} color={cores.textoFraco} />
                </View>
              </Cartao>
            </Pressable>
          </Link>

          <Cartao>
            <Titulo>Qualidade do sinal</Titulo>
            <MiniGrafico leituras={leituras} />
          </Cartao>

          <Cartao>
            <Titulo>Telemetria</Titulo>
            <Linha
              rotulo="Sinal Wi-Fi"
              valor={qualidade(ultimaLeitura?.rssi ?? null)}
              icone={<Signal size={14} color={cores.textoFraco} />}
            />
            <Linha
              rotulo="Memória livre"
              valor={
                ultimaLeitura?.heap_livre != null
                  ? `${Math.round(ultimaLeitura.heap_livre / 1024)} KB`
                  : "-"
              }
              icone={<Cpu size={14} color={cores.textoFraco} />}
            />
            <Linha
              rotulo="Ligado há"
              valor={duracao(ultimaLeitura?.uptime_ms ?? null)}
              icone={<Timer size={14} color={cores.textoFraco} />}
            />
            <Linha
              rotulo="IP na rede"
              valor={dispositivo.ip_local ?? "desconhecido"}
              icone={<Activity size={14} color={cores.textoFraco} />}
            />
            <Linha
              rotulo="Último contato"
              valor={
                dispositivo.ultimo_contato
                  ? new Date(dispositivo.ultimo_contato).toLocaleString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "nunca"
              }
            />
          </Cartao>
        </>
      )}
    </ScrollView>
  );
}
