import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Slider from "@react-native-community/slider";
import { Lightbulb, LightbulbOff, Palette, Power, Sun } from "lucide-react-native";
import { espaco, raio, useTema } from "../lib/tema";
import type { Dispositivo, Efeito } from "../lib/tipos";
import { Botao, Cartao, Texto, Titulo } from "./ui";

const PRESETS = [
  "#FFFFFF",
  "#FFB74D",
  "#FFE0B2",
  "#EF5350",
  "#EC407A",
  "#AB47BC",
  "#5C6BC0",
  "#29B6F6",
  "#26A69A",
  "#66BB6A",
];

export default function Controle({
  dispositivo,
  efeitos,
  onComando,
}: {
  dispositivo: Dispositivo;
  efeitos: Efeito[];
  onComando: (acao: string, ajuste?: Record<string, unknown>) => Promise<void>;
}) {
  const { cores } = useTema();
  const [enviando, setEnviando] = useState(false);
  const [brilhoLocal, setBrilhoLocal] = useState(dispositivo.brilho);

  useEffect(() => setBrilhoLocal(dispositivo.brilho), [dispositivo.brilho]);

  const ligada = dispositivo.ligado;
  const temCor = dispositivo.saida === "ws2812" && efeitos.length > 0;
  const efeitoAtual = efeitos.find((e) => e.slug === dispositivo.efeito);
  const corAtiva = efeitoAtual?.usa_cor ?? true;

  async function acionar(acao: string, ajuste?: Record<string, unknown>) {
    setEnviando(true);
    try {
      await onComando(acao, ajuste);
    } finally {
      setTimeout(() => setEnviando(false), 300);
    }
  }

  return (
    <View style={{ gap: espaco.lg }}>
      <Cartao>
        <View
          style={{
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: espaco.xxl,
            borderRadius: raio.md,
            borderWidth: StyleSheet.hairlineWidth * 2,
            marginBottom: espaco.lg,
            backgroundColor:
              ligada && temCor ? `${dispositivo.cor_hex}18` : cores.superficie2,
            borderColor: ligada && temCor ? `${dispositivo.cor_hex}70` : cores.borda,
          }}
        >
          {ligada ? (
            <Lightbulb
              size={72}
              strokeWidth={1.25}
              color={temCor ? dispositivo.cor_hex : cores.acento}
            />
          ) : (
            <LightbulbOff size={72} strokeWidth={1.25} color={cores.apagado} />
          )}
          <Texto peso="500" style={{ marginTop: espaco.md }}>
            {ligada ? (temCor ? `Acesa em ${dispositivo.cor_hex}` : "Acesa") : "Apagada"}
          </Texto>
        </View>

        <Botao
          variante="primario"
          onPress={() => acionar("alternar")}
          desabilitado={enviando}
          style={{ marginBottom: espaco.sm }}
        >
          <Power size={17} color={cores.fundo} />
          {ligada ? "Desligar" : "Ligar"}
        </Botao>

        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          <Botao
            onPress={() => acionar("ligar")}
            desabilitado={enviando || ligada}
            style={{ flex: 1 }}
          >
            Ligar
          </Botao>
          <Botao
            onPress={() => acionar("desligar")}
            desabilitado={enviando || !ligada}
            style={{ flex: 1 }}
          >
            Desligar
          </Botao>
        </View>
      </Cartao>

      {temCor && (
        <Cartao>
          <Titulo>
            <Sun size={11} color={cores.textoFraco} /> Brilho
          </Titulo>
          <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.md }}>
            <Slider
              style={{ flex: 1, height: 36 }}
              minimumValue={0}
              maximumValue={100}
              step={1}
              value={brilhoLocal}
              disabled={!ligada || enviando}
              minimumTrackTintColor={cores.acento}
              maximumTrackTintColor={cores.superficie2}
              thumbTintColor={cores.acento}
              onValueChange={setBrilhoLocal}
              // Só avisa o dispositivo quando o dedo sai, senão vira uma
              // enxurrada de mensagens no meio do arraste.
              onSlidingComplete={(v) => acionar("brilho", { brilho: Math.round(v) })}
            />
            <Texto peso="500" style={{ width: 48, textAlign: "right" }}>
              {Math.round(brilhoLocal)}%
            </Texto>
          </View>

          <View style={{ height: espaco.lg }} />

          <Titulo>
            <Palette size={11} color={cores.textoFraco} /> Cor
          </Titulo>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
            {PRESETS.map((hex) => {
              const ativa = dispositivo.cor_hex.toUpperCase() === hex;
              return (
                <Pressable
                  key={hex}
                  disabled={!ligada || !corAtiva || enviando}
                  onPress={() => acionar("cor", { cor: hex })}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: raio.cheio,
                    backgroundColor: hex,
                    borderWidth: ativa ? 3 : StyleSheet.hairlineWidth * 2,
                    borderColor: ativa ? cores.texto : cores.borda,
                    opacity: !ligada || !corAtiva ? 0.4 : 1,
                  }}
                />
              );
            })}
          </View>
          {!corAtiva && (
            <Texto fraco tamanho={12} style={{ marginTop: espaco.sm }}>
              O efeito atual ignora a cor escolhida.
            </Texto>
          )}

          <View style={{ height: espaco.lg }} />

          <Titulo>Efeito</Titulo>
          <View style={{ gap: espaco.sm }}>
            {efeitos.map((e) => {
              const ativo = dispositivo.efeito === e.slug;
              return (
                <Pressable
                  key={e.slug}
                  disabled={!ligada || enviando}
                  onPress={() => acionar("efeito", { efeito: e.slug })}
                  style={{
                    borderRadius: raio.md,
                    borderWidth: StyleSheet.hairlineWidth * 2,
                    borderColor: ativo ? cores.acento : cores.borda,
                    backgroundColor: ativo ? `${cores.acento}14` : "transparent",
                    padding: espaco.md,
                    opacity: !ligada ? 0.5 : 1,
                  }}
                >
                  <Texto peso="500" tamanho={14}>
                    {e.nome}
                  </Texto>
                  <Texto fraco tamanho={12}>
                    {e.descricao}
                  </Texto>
                </Pressable>
              );
            })}
          </View>
        </Cartao>
      )}
    </View>
  );
}
