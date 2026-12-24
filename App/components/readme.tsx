import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, TextInput, View } from "react-native";
import { ChevronDown, FileText, Search } from "lucide-react-native";
import { espaco, MONO, raio, useTema } from "../lib/tema";
import { Cartao, Texto } from "./ui";
import { README, type Bloco, type SecaoReadme, type Trecho } from "../lib/readme";

/**
 * O README do repositório, no celular.
 *
 * Mesmo conteúdo do painel, gerado do mesmo arquivo por
 * `scripts/gerar-readme.mjs`. O que muda é o desenho: aqui não existe tabela
 * que role bem numa tela estreita, então cada linha vira um par de rótulo e
 * valor empilhados — que é como a informação seria lida em voz alta de
 * qualquer jeito.
 */

function Trechos({ partes, tamanho = 13 }: { partes: Trecho[]; tamanho?: number }) {
  const { cores } = useTema();
  return (
    <Texto fraco tamanho={tamanho} style={{ lineHeight: tamanho + 7 }}>
      {partes.map((p, i) => {
        if (p.t === "forte")
          return (
            <Texto key={i} tamanho={tamanho} peso="600">
              {p.v}
            </Texto>
          );
        if (p.t === "codigo")
          return (
            <Texto key={i} tamanho={tamanho - 1} style={{ fontFamily: MONO }}>
              {p.v}
            </Texto>
          );
        if (p.t === "link")
          return (
            <Texto
              key={i}
              tamanho={tamanho}
              cor={cores.acento}
              onPress={() => {
                if (/^https?:/.test(p.href)) void Linking.openURL(p.href);
              }}
            >
              {p.v}
            </Texto>
          );
        return (
          <Texto key={i} fraco tamanho={tamanho}>
            {p.v}
          </Texto>
        );
      })}
    </Texto>
  );
}

function Desenhar({ bloco }: { bloco: Bloco }) {
  const { cores } = useTema();

  switch (bloco.tipo) {
    case "subtitulo":
      return (
        <Texto peso="600" tamanho={14} style={{ marginTop: 4 }}>
          {bloco.texto}
        </Texto>
      );

    case "paragrafo":
      return <Trechos partes={bloco.texto} />;

    case "destaque":
      return (
        <View style={{ borderLeftWidth: 2, borderLeftColor: cores.acento, paddingLeft: espaco.md }}>
          <Trechos partes={bloco.texto} />
        </View>
      );

    case "lista":
    case "numerada":
      return (
        <View style={{ gap: 6 }}>
          {bloco.itens.map((item, i) => (
            <View key={i} style={{ flexDirection: "row", gap: espaco.sm }}>
              {bloco.tipo === "numerada" ? (
                <Texto fraco tamanho={12} peso="600" style={{ minWidth: 16 }}>
                  {i + 1}.
                </Texto>
              ) : (
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: cores.acento,
                    marginTop: 8,
                  }}
                />
              )}
              <View style={{ flex: 1 }}>
                <Trechos partes={item} />
              </View>
            </View>
          ))}
        </View>
      );

    case "codigo":
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{
            backgroundColor: cores.superficie2,
            borderRadius: raio.sm,
          }}
          contentContainerStyle={{ padding: espaco.md }}
        >
          <Texto tamanho={12} selectable style={{ fontFamily: MONO }}>
            {bloco.texto}
          </Texto>
        </ScrollView>
      );

    case "tabela":
      // Numa tela estreita, tabela vira par de rótulo e valor: a primeira
      // coluna nomeia, as outras explicam.
      return (
        <View style={{ gap: espaco.sm }}>
          {bloco.linhas.map((linha, i) => (
            <View
              key={i}
              style={{
                backgroundColor: cores.superficie2,
                borderRadius: raio.sm,
                padding: espaco.md,
                gap: 4,
              }}
            >
              {linha.map((celula, j) => (
                <View key={j} style={{ gap: 1 }}>
                  {j > 0 && bloco.cabecalho[j] && (
                    <Texto
                      fraco
                      tamanho={10}
                      peso="600"
                      style={{ textTransform: "uppercase", letterSpacing: 0.6 }}
                    >
                      {bloco.cabecalho[j].map((c) => c.v).join("")}
                    </Texto>
                  )}
                  <Trechos partes={celula} tamanho={j === 0 ? 14 : 13} />
                </View>
              ))}
            </View>
          ))}
        </View>
      );
  }
}

function Secao({ secao }: { secao: SecaoReadme }) {
  const { cores } = useTema();
  const [aberta, setAberta] = useState(false);

  return (
    <Cartao style={{ padding: 0 }}>
      <Pressable
        onPress={() => setAberta((a) => !a)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: espaco.md,
          padding: espaco.lg,
        }}
      >
        <FileText size={16} color={cores.acento} />
        <Texto peso="500" tamanho={15} style={{ flex: 1 }}>
          {secao.titulo}
        </Texto>
        <Texto fraco tamanho={12}>
          {secao.blocos.length}
        </Texto>
        <View style={{ transform: [{ rotate: aberta ? "180deg" : "0deg" }] }}>
          <ChevronDown size={16} color={cores.textoFraco} />
        </View>
      </Pressable>

      {aberta && (
        <View
          style={{
            paddingHorizontal: espaco.lg,
            paddingBottom: espaco.lg,
            gap: espaco.md,
          }}
        >
          {secao.blocos.map((b, i) => (
            <Desenhar key={i} bloco={b} />
          ))}
        </View>
      )}
    </Cartao>
  );
}

function textoDe(secao: SecaoReadme): string {
  const doTrecho = (t: Trecho[]) => t.map((x) => x.v).join(" ");
  const partes = [secao.titulo];
  for (const b of secao.blocos) {
    if (b.tipo === "subtitulo") partes.push(b.texto);
    else if (b.tipo === "paragrafo" || b.tipo === "destaque") partes.push(doTrecho(b.texto));
    else if (b.tipo === "lista" || b.tipo === "numerada")
      partes.push(b.itens.map(doTrecho).join(" "));
    else if (b.tipo === "codigo") partes.push(b.texto);
    else partes.push([...b.cabecalho, ...b.linhas.flat()].map(doTrecho).join(" "));
  }
  return partes.join(" ").toLowerCase();
}

export default function Readme() {
  const { cores } = useTema();
  const [busca, setBusca] = useState("");

  const indice = useMemo(() => README.map((s) => ({ secao: s, texto: textoDe(s) })), []);
  const termo = busca.trim().toLowerCase();
  const visiveis = termo ? indice.filter((x) => x.texto.includes(termo)) : indice;

  return (
    <View style={{ gap: espaco.sm }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: espaco.sm,
          borderWidth: 1,
          borderColor: cores.borda,
          borderRadius: raio.md,
          paddingHorizontal: espaco.md,
        }}
      >
        <Search size={15} color={cores.textoFraco} />
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar: broker, OTA, Sinric, agenda..."
          placeholderTextColor={cores.textoFraco}
          style={{ flex: 1, paddingVertical: espaco.md, color: cores.texto, fontSize: 14 }}
        />
      </View>

      {termo.length > 0 && (
        <Texto fraco tamanho={12}>
          {visiveis.length === 0
            ? "Nenhuma seção com esse termo."
            : `${visiveis.length} de ${README.length} seções`}
        </Texto>
      )}

      {visiveis.map(({ secao }) => (
        <Secao key={secao.id} secao={secao} />
      ))}
    </View>
  );
}
