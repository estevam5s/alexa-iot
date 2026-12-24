import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  Check,
  ChevronDown,
  FileCode2,
  Mic,
  Package,
  TriangleAlert,
  X,
} from "lucide-react-native";
import { acharProduto } from "../../lib/produtos";
import { CAMINHOS, PROTOCOLOS } from "../../lib/ar-condicionado";
import { codigosDe } from "../../lib/codigos-firmware";
import { gruposDeVoz } from "../../lib/comandos-voz";
import { espaco, MONO, raio, useTema } from "../../lib/tema";
import { Cartao, Selo, Texto, Titulo, Vazio } from "../../components/ui";
import { ICONES_PRODUTO } from "./index";

/**
 * Um produto no celular.
 *
 * A tela é a mesma para os três, dirigida por `lib/produtos.ts` — o que muda
 * entre eles é dado, não estrutura. O ar-condicionado ganha duas seções a mais
 * porque tem duas montagens possíveis, e essa escolha precisa ser feita antes
 * de comprar peça.
 */
export default function ProdutoNoCelular() {
  const { cores } = useTema();
  const { produto: slug } = useLocalSearchParams<{ produto: string }>();
  const produto = acharProduto(String(slug));

  if (!produto) {
    return (
      <View style={{ flex: 1, backgroundColor: cores.fundo, padding: espaco.lg }}>
        <Cartao>
          <Vazio
            icone={<Package size={30} color={cores.textoFraco} />}
            titulo="Produto não encontrado"
            texto="Volte para a lista e escolha um dos três."
          />
        </Cartao>
      </View>
    );
  }

  const Icone = ICONES_PRODUTO[produto.icone] ?? Package;
  const codigos = produto.firmware.map(codigosDe).filter((g) => g !== undefined);
  const voz = gruposDeVoz(produto.nome.toLowerCase(), produto.tipoVoz).filter(
    (g) => !g.indisponivel,
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{ padding: espaco.lg, paddingBottom: espaco.xxl, gap: espaco.lg }}
    >
      <View style={{ gap: espaco.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
          <Icone size={20} color={cores.acento} />
          <Titulo>{produto.nome}</Titulo>
        </View>
        <Selo tom={produto.estado === "funcionando" ? "aceso" : "alerta"}>{produto.selo}</Selo>
        <Texto fraco tamanho={14}>
          {produto.chamada}
        </Texto>
      </View>

      {/* ------------------------------------------------------ ficha técnica */}
      <Cartao style={{ gap: espaco.sm }}>
        {produto.numeros.map((n) => (
          <View key={n.rotulo} style={{ flexDirection: "row", gap: espaco.sm }}>
            <Texto fraco tamanho={12} style={{ flex: 1 }}>
              {n.rotulo}
            </Texto>
            <Texto tamanho={12} peso="600">
              {n.valor}
            </Texto>
          </View>
        ))}
      </Cartao>

      {/* -------------------------------------------------------- como funciona */}
      <View style={{ gap: espaco.md }}>
        <Texto peso="600">Como funciona</Texto>
        <Cartao style={{ gap: espaco.sm }}>
          {produto.comoFunciona.map((p) => (
            <Texto key={p} fraco tamanho={13}>
              {p}
            </Texto>
          ))}
        </Cartao>
      </View>

      {/* ------------------------------------------------------------ ressalva */}
      <Cartao style={{ flexDirection: "row", gap: espaco.sm, borderColor: cores.acento }}>
        <TriangleAlert size={16} color={cores.acento} style={{ marginTop: 2 }} />
        <Texto tamanho={13} style={{ flex: 1 }}>
          {produto.ressalva}
        </Texto>
      </Cartao>

      {/* --------------------------------------------- só o ar: dois caminhos */}
      {produto.slug === "ar-condicionado" && (
        <>
          <View style={{ gap: espaco.md }}>
            <Texto peso="600">Dois caminhos, e a escolha vem antes da compra</Texto>
            {CAMINHOS.map((c) => (
              <Cartao key={c.id} style={{ gap: espaco.sm }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
                  <Texto peso="600">{c.nome}</Texto>
                  <Selo tom={c.id === "ir" ? "aceso" : "neutro"}>
                    {c.id === "ir" ? "recomendado" : "limitado"}
                  </Selo>
                </View>
                <Texto fraco tamanho={13}>
                  {c.resumo}
                </Texto>
                {c.controla.map((t) => (
                  <View key={t} style={{ flexDirection: "row", gap: espaco.sm }}>
                    <Check size={14} color={cores.aceso} style={{ marginTop: 2 }} />
                    <Texto tamanho={13} style={{ flex: 1 }}>
                      {t}
                    </Texto>
                  </View>
                ))}
                {c.naoControla.map((t) => (
                  <View key={t} style={{ flexDirection: "row", gap: espaco.sm }}>
                    <X size={14} color={cores.textoFraco} style={{ marginTop: 2 }} />
                    <Texto fraco tamanho={13} style={{ flex: 1 }}>
                      {t}
                    </Texto>
                  </View>
                ))}
                <Texto fraco tamanho={12}>
                  {c.quandoUsar}
                </Texto>
              </Cartao>
            ))}
          </View>

          <View style={{ gap: espaco.md }}>
            <Texto peso="600">O protocolo não vem da marca</Texto>
            <Cartao style={{ gap: espaco.sm }}>
              {PROTOCOLOS.map((p) => (
                <View key={p.nome} style={{ flexDirection: "row", gap: espaco.sm }}>
                  <Texto style={{ fontFamily: MONO, fontSize: 12, width: 110 }}>{p.nome}</Texto>
                  <Texto fraco tamanho={12} style={{ flex: 1 }}>
                    {p.cobre}
                  </Texto>
                </View>
              ))}
            </Cartao>
          </View>
        </>
      )}

      {/* ----------------------------------------------------------- materiais */}
      <View style={{ gap: espaco.md }}>
        <Texto peso="600">O que precisa</Texto>
        <Cartao style={{ gap: espaco.sm }}>
          {produto.materiais.map((m) => (
            <View key={m.item} style={{ gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: m.obrigatorio ? cores.acento : "transparent",
                    borderWidth: m.obrigatorio ? 0 : 1,
                    borderColor: cores.textoFraco,
                  }}
                />
                <Texto tamanho={13}>{m.item}</Texto>
              </View>
              <Texto fraco tamanho={12} style={{ marginLeft: 14 }}>
                {m.detalhe}
              </Texto>
            </View>
          ))}
        </Cartao>
      </View>

      {/* ------------------------------------------------------------ montagem */}
      <View style={{ gap: espaco.md }}>
        <Texto peso="600">Montagem, passo a passo</Texto>
        {produto.passos.map((p, i) => (
          <Cartao key={p.titulo} style={{ gap: espaco.sm }}>
            <Texto peso="600" tamanho={14}>
              {i + 1}. {p.titulo}
            </Texto>
            {p.paragrafos.map((t) => (
              <Texto key={t} fraco tamanho={13}>
                {t}
              </Texto>
            ))}
            {p.comando && (
              <Texto
                style={{
                  fontFamily: MONO,
                  fontSize: 12,
                  backgroundColor: cores.superficie2,
                  borderRadius: raio.sm,
                  paddingHorizontal: espaco.sm,
                  paddingVertical: espaco.xs,
                }}
              >
                {p.comando}
              </Texto>
            )}
            {p.confere && (
              <View style={{ flexDirection: "row", gap: espaco.sm }}>
                <Check size={14} color={cores.aceso} style={{ marginTop: 2 }} />
                <Texto tamanho={12} style={{ flex: 1 }}>
                  {p.confere}
                </Texto>
              </View>
            )}
          </Cartao>
        ))}
      </View>

      {/* ----------------------------------------------------------------- voz */}
      <View style={{ gap: espaco.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
          <Mic size={15} color={cores.acento} />
          <Texto peso="600">O que a Alexa entende</Texto>
        </View>
        <Texto fraco tamanho={12}>
          Precisa de um device do tipo {produto.sinric} no Sinric Pro. Com o tipo errado ela
          responde que não entendeu, e parece problema do aparelho.
        </Texto>
        {voz.map((g) => (
          <Cartao key={g.id} style={{ gap: espaco.xs }}>
            <Texto peso="600" tamanho={13}>
              {g.titulo}
            </Texto>
            {g.frases.slice(0, 4).map((f) => (
              <Texto key={f} fraco tamanho={12}>
                &ldquo;{f}&rdquo;
              </Texto>
            ))}
          </Cartao>
        ))}
      </View>

      {/* -------------------------------------------------------------- código */}
      <View style={{ gap: espaco.md }}>
        <Texto peso="600">O firmware</Texto>
        <Texto
          style={{
            fontFamily: MONO,
            fontSize: 12,
            backgroundColor: cores.superficie2,
            borderRadius: raio.sm,
            paddingHorizontal: espaco.sm,
            paddingVertical: espaco.xs,
          }}
        >
          {produto.gravar}
        </Texto>
        {codigos.flatMap((g) => g.arquivos).map((a) => (
          <Codigo key={a.caminho} nome={a.nome} linhas={a.linhas} codigo={a.codigo} />
        ))}
      </View>

      {/* --------------------------------------------------------- diagnóstico */}
      <View style={{ gap: espaco.md }}>
        <Texto peso="600">Quando não funciona</Texto>
        {produto.sintomas.map((s) => (
          <Cartao key={s.titulo} style={{ gap: espaco.xs }}>
            <Texto peso="600" tamanho={13}>
              {s.titulo}
            </Texto>
            <Texto fraco tamanho={12}>
              Causa provável: {s.causa}
            </Texto>
            <Texto fraco tamanho={12}>
              O que fazer: {s.solucao}
            </Texto>
          </Cartao>
        ))}
      </View>
    </ScrollView>
  );
}

/**
 * Um arquivo de firmware, recolhido.
 *
 * Aberto por padrão empurraria o resto da tela para longe: são centenas de
 * linhas num aparelho de seis polegadas. Rolagem horizontal porque quebrar
 * linha de código no meio atrapalha mais do que ajuda.
 */
function Codigo({ nome, linhas, codigo }: { nome: string; linhas: number; codigo: string }) {
  const { cores } = useTema();
  const [aberto, setAberto] = useState(false);

  return (
    <Cartao style={{ gap: espaco.sm }}>
      <Pressable
        onPress={() => setAberto((v) => !v)}
        style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}
      >
        <FileCode2 size={15} color={cores.acento} />
        <View style={{ flex: 1 }}>
          <Texto style={{ fontFamily: MONO, fontSize: 13 }}>{nome}</Texto>
          <Texto fraco tamanho={11}>
            {linhas} linhas
          </Texto>
        </View>
        <ChevronDown
          size={16}
          color={cores.textoFraco}
          style={{ transform: [{ rotate: aberto ? "180deg" : "0deg" }] }}
        />
      </Pressable>

      {aberto && (
        <ScrollView
          horizontal
          style={{ maxHeight: 380, backgroundColor: cores.superficie2, borderRadius: raio.sm }}
        >
          <ScrollView nestedScrollEnabled style={{ padding: espaco.sm }}>
            <Texto style={{ fontFamily: MONO, fontSize: 11, lineHeight: 16 }}>{codigo}</Texto>
          </ScrollView>
        </ScrollView>
      )}
    </Cartao>
  );
}
