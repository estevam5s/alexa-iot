import { useState } from "react";
import * as Clipboard from "expo-clipboard";
import { Pressable, ScrollView, View } from "react-native";
import { Check, ChevronDown, Copy, Keyboard, Monitor, TriangleAlert } from "lucide-react-native";
import {
  ARMADILHAS,
  CATEGORIAS,
  PREPARO,
  SCRIPTS,
  type ScriptDigispark,
} from "../lib/digispark";
import { espaco, MONO, raio, useTema } from "../lib/tema";
import { Cartao, Selo, Texto, Titulo } from "../components/ui";

/**
 * Catálogo do Digispark no celular.
 *
 * Sem detecção, e isso é declarado em vez de escondido: o Expo não fala USB, e
 * o celular precisaria de OTG e de um build próprio para tentar. Um botão de
 * detectar que nunca acha nada seria pior que não ter botão.
 *
 * O que o celular faz bem é ser a tela que fica ao lado do computador enquanto
 * você grava — daí o foco no código legível e no copiar.
 */
export default function Automacoes() {
  const { cores } = useTema();
  const [aberto, setAberto] = useState<string | null>(null);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{ padding: espaco.md, gap: espaco.lg, paddingBottom: espaco.xl }}
    >
      <View style={{ gap: espaco.xs }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.xs }}>
          <Keyboard size={20} color={cores.acento} />
          <Titulo>Automações com Digispark</Titulo>
        </View>
        <Texto cor={cores.textoFraco} tamanho={14}>
          O ESP32 deste projeto fala com a nuvem. O Digispark fala com a máquina em que está
          plugado: o computador o enxerga como teclado de verdade. São 6 KB de flash — cabe
          uma automação bem feita, não duas.
        </Texto>
      </View>

      <Cartao>
        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          <Monitor size={16} color={cores.textoFraco} style={{ marginTop: 2 }} />
          <View style={{ flex: 1, gap: 4 }}>
            <Texto tamanho={14} peso="600">
              A detecção da placa fica no aplicativo de computador
            </Texto>
            <Texto cor={cores.textoFraco} tamanho={13}>
              O Digispark não é porta serial: o USB dele é feito em software e ele aparece
              como HID. O celular precisaria de OTG e de um aplicativo com acesso USB nativo,
              que este não é. Todo o resto desta tela funciona aqui.
            </Texto>
          </View>
        </View>
      </Cartao>

      <View style={{ gap: espaco.sm }}>
        <Titulo>Antes do primeiro script</Titulo>
        <Cartao>
          <View style={{ gap: espaco.sm }}>
            <Texto tamanho={14} peso="600">
              Instalar o suporte à placa
            </Texto>
            {PREPARO.passos.map((p, i) => (
              <View key={p} style={{ flexDirection: "row", gap: 6 }}>
                <Texto cor={cores.acento} tamanho={13}>
                  {i + 1}.
                </Texto>
                <Texto cor={cores.textoFraco} tamanho={13} style={{ flex: 1 }}>
                  {p}
                </Texto>
              </View>
            ))}
            <Texto cor={cores.textoFraco} tamanho={11} style={{ fontFamily: MONO }}>
              {PREPARO.indicePlacas}
            </Texto>

            <Texto tamanho={14} peso="600" style={{ marginTop: espaco.sm }}>
              A ordem da gravação é invertida
            </Texto>
            {PREPARO.gravacao.map((p, i) => (
              <View key={p} style={{ flexDirection: "row", gap: 6 }}>
                <Texto cor={cores.acento} tamanho={13}>
                  {i + 1}.
                </Texto>
                <Texto cor={cores.textoFraco} tamanho={13} style={{ flex: 1 }}>
                  {p}
                </Texto>
              </View>
            ))}
          </View>
        </Cartao>
      </View>

      {CATEGORIAS.map((cat) => {
        const desta = SCRIPTS.filter((s) => s.categoria === cat.id);
        if (desta.length === 0) return null;

        return (
          <View key={cat.id} style={{ gap: espaco.sm }}>
            <Titulo>{cat.nome}</Titulo>
            <Texto cor={cores.textoFraco} tamanho={13}>
              {cat.descricao}
            </Texto>
            {desta.map((s) => (
              <Script
                key={s.slug}
                script={s}
                aberto={aberto === s.slug}
                aoAlternar={() => setAberto(aberto === s.slug ? null : s.slug)}
              />
            ))}
          </View>
        );
      })}

      <View style={{ gap: espaco.sm }}>
        <Titulo>O que morde</Titulo>
        {ARMADILHAS.map((a) => (
          <Cartao key={a.titulo}>
            <View style={{ gap: 4 }}>
              <Texto tamanho={14} peso="600">
                {a.titulo}
              </Texto>
              <Texto cor={cores.textoFraco} tamanho={13}>
                {a.texto}
              </Texto>
            </View>
          </Cartao>
        ))}
      </View>
    </ScrollView>
  );
}

function Script({
  script,
  aberto,
  aoAlternar,
}: {
  script: ScriptDigispark;
  aberto: boolean;
  aoAlternar: () => void;
}) {
  const { cores } = useTema();
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    await Clipboard.setStringAsync(script.codigo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1600);
  }

  return (
    <Cartao>
      <Pressable onPress={aoAlternar} style={{ flexDirection: "row", gap: espaco.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <Texto tamanho={15} peso="600">
              {script.nome}
            </Texto>
            {script.precisa.map((p) => (
              <Selo key={p} tom="neutro">
                {p}
              </Selo>
            ))}
          </View>
          <Texto cor={cores.textoFraco} tamanho={13}>
            {script.resumo}
          </Texto>
        </View>
        <ChevronDown
          size={18}
          color={cores.textoFraco}
          style={{ marginTop: 2, transform: [{ rotate: aberto ? "180deg" : "0deg" }] }}
        />
      </Pressable>

      {aberto && (
        <View style={{ gap: espaco.sm, marginTop: espaco.sm }}>
          <Texto cor={cores.textoFraco} tamanho={13}>
            {script.comoFunciona}
          </Texto>

          {script.cuidado && (
            <View
              style={{
                flexDirection: "row",
                gap: 6,
                backgroundColor: cores.superficie2,
                borderRadius: raio.md,
                padding: espaco.sm,
              }}
            >
              <TriangleAlert size={14} color={cores.perigo} style={{ marginTop: 2 }} />
              <Texto cor={cores.perigo} tamanho={13} style={{ flex: 1 }}>
                {script.cuidado}
              </Texto>
            </View>
          )}

          <ScrollView
            horizontal
            style={{
              backgroundColor: cores.superficie2,
              borderRadius: raio.md,
              maxHeight: 320,
            }}
            contentContainerStyle={{ padding: espaco.sm }}
          >
            <Texto tamanho={11} style={{ fontFamily: MONO }}>
              {script.codigo}
            </Texto>
          </ScrollView>

          <Pressable
            onPress={copiar}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              borderRadius: raio.md,
              borderWidth: 1,
              borderColor: cores.borda,
              paddingVertical: espaco.sm,
            }}
          >
            {copiado ? (
              <Check size={15} color={cores.aceso} />
            ) : (
              <Copy size={15} color={cores.textoFraco} />
            )}
            <Texto tamanho={13} cor={copiado ? cores.aceso : cores.textoFraco}>
              {copiado ? "copiado" : "copiar o código"}
            </Texto>
          </Pressable>
        </View>
      )}
    </Cartao>
  );
}
