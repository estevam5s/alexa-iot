import { Linking, ScrollView, View } from "react-native";
import {
  AlertTriangle,
  CircuitBoard,
  Download,
  Info,
  Printer,
  Ruler,
  Sparkles,
  TriangleAlert,
  Wrench,
  Zap,
} from "lucide-react-native";
import { espaco, MONO, raio, useTema } from "../lib/tema";
import { Cartao, Selo, Texto, Titulo } from "../components/ui";
import CenaCaixa from "../components/cena-caixa";
import {
  CAIXA,
  COMPONENTES,
  CUSTO_TOTAL,
  IMPRESSAO,
  LIGACOES,
  PASSOS_SOLDA,
  PECAS,
  POR_QUE_SAIR_DA_PROTOBOARD,
} from "../lib/projeto-final";

/**
 * O projeto na forma definitiva, no celular.
 *
 * Mesma informação do painel, com uma diferença de meio: o celular não é onde
 * alguém abre um fatiador. Os arquivos de impressão abrem no navegador, a
 * partir do repositório, para o download acontecer onde ele serve — no
 * computador que está ligado na impressora.
 */

const BASE_ARQUIVOS =
  "https://github.com/estevam5s/alexa-iot/raw/main/hardware/caixa";

export default function ProjetoFinal() {
  const { cores } = useTema();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{
        padding: espaco.lg,
        paddingBottom: espaco.xxl,
        gap: espaco.xl,
      }}
    >
      <Texto fraco tamanho={14}>
        Placa soldada dentro de uma caixa impressa. A protoboard serviu para descobrir se a
        ideia funcionava; daqui em diante ela é o que impede o projeto de ser um produto.
      </Texto>

      {/* ------------------------------------------------ maquete */}
      <View style={{ gap: espaco.sm }}>
        <Titulo>Como fica montado, por dentro</Titulo>
        <CenaCaixa />
      </View>

      {/* ------------------------------------------------ por que sair */}
      <View style={{ gap: espaco.sm }}>
        <Titulo>
          <Sparkles size={13} color={cores.acento} /> O que muda ao sair da protoboard
        </Titulo>
        {POR_QUE_SAIR_DA_PROTOBOARD.map((p) => (
          <Cartao key={p.titulo} style={{ gap: 4 }}>
            <Texto peso="600" tamanho={14}>
              {p.titulo}
            </Texto>
            <Texto fraco tamanho={13}>
              {p.texto}
            </Texto>
          </Cartao>
        ))}
      </View>

      {/* ------------------------------------------------ medidas */}
      <View style={{ gap: espaco.sm }}>
        <Titulo>
          <Ruler size={13} color={cores.acento} /> Medidas da caixa
        </Titulo>
        <Cartao style={{ gap: espaco.sm }}>
          {[
            {
              r: "Externo",
              v: `${CAIXA.externoLargura} × ${CAIXA.externoProfundidade} × ${CAIXA.alturaFechada} mm`,
            },
            {
              r: "Interno",
              v: `${CAIXA.internoLargura} × ${CAIXA.internoProfundidade} mm`,
            },
            { r: "Altura livre", v: `${CAIXA.alturaLivre} mm acima da placa` },
            { r: "Parede", v: `${CAIXA.parede} mm` },
            { r: "Material", v: `${CAIXA.gramasPla} g de PLA nas duas peças` },
          ].map((m) => (
            <View
              key={m.r}
              style={{ flexDirection: "row", justifyContent: "space-between", gap: espaco.md }}
            >
              <Texto fraco tamanho={13}>
                {m.r}
              </Texto>
              <Texto tamanho={13} peso="600" style={{ flex: 1, textAlign: "right" }}>
                {m.v}
              </Texto>
            </View>
          ))}
        </Cartao>
      </View>

      {/* ------------------------------------------------ arquivos */}
      <View style={{ gap: espaco.sm }}>
        <Titulo>
          <Printer size={13} color={cores.acento} /> Arquivos para a impressora
        </Titulo>

        <Cartao style={{ flexDirection: "row", gap: espaco.sm }}>
          <Info size={15} color={cores.acento} style={{ marginTop: 2 }} />
          <Texto fraco tamanho={13} style={{ flex: 1 }}>
            A impressora não recebe o modelo: ela recebe G-code, que sai do seu fatiador. Estes
            links abrem no navegador para você baixar no computador que está ligado na
            impressora.
          </Texto>
        </Cartao>

        {PECAS.map((p) => (
          <Cartao key={p.arquivo} style={{ gap: espaco.sm }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: espaco.sm,
              }}
            >
              <Texto peso="600" tamanho={15} style={{ flex: 1 }}>
                {p.nome}
              </Texto>
              <Selo tom="alerta">{p.gramas} g</Selo>
            </View>
            <Texto fraco tamanho={13}>
              {p.descricao}
            </Texto>
            <Texto fraco tamanho={12}>
              {p.tempo} de impressão
            </Texto>
            <Texto
              tamanho={13}
              peso="600"
              cor={cores.acento}
              onPress={() => Linking.openURL(`${BASE_ARQUIVOS}/${p.arquivo}`)}
              style={{ marginTop: 2 }}
            >
              <Download size={13} color={cores.acento} /> {p.arquivo}
            </Texto>
          </Cartao>
        ))}

        <Cartao style={{ gap: 6 }}>
          <Texto peso="600" tamanho={14}>
            Ajustes de fatiamento
          </Texto>
          {IMPRESSAO.map((a) => (
            <View key={a.item} style={{ gap: 1 }}>
              <View
                style={{ flexDirection: "row", justifyContent: "space-between", gap: espaco.md }}
              >
                <Texto fraco tamanho={13}>
                  {a.item}
                </Texto>
                <Texto tamanho={13} peso="600" cor={cores.acento}>
                  {a.valor}
                </Texto>
              </View>
              <Texto fraco tamanho={11}>
                {a.nota}
              </Texto>
            </View>
          ))}
        </Cartao>
      </View>

      {/* ------------------------------------------------ circuito */}
      <View style={{ gap: espaco.sm }}>
        <Titulo>
          <Zap size={13} color={cores.acento} /> O circuito definitivo
        </Titulo>
        <Cartao style={{ gap: espaco.sm }}>
          <Texto fraco tamanho={13}>
            Duas diferenças em relação ao protótipo. O regulador tira os 5 V do próprio 12 V da
            fonte, o que elimina o cabo USB; e o buffer entrega o dado em 5 V, que é o nível que
            a WS2811 reconhece com folga em vez de na margem.
          </Texto>
        </Cartao>

        {LIGACOES.map((l, i) => (
          <Cartao key={`${l.de}-${i}`} style={{ gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Texto tamanho={12} style={{ fontFamily: MONO }}>
                {l.de}
              </Texto>
              <Texto fraco tamanho={12}>
                →
              </Texto>
              <Texto tamanho={12} style={{ fontFamily: MONO }}>
                {l.para}
              </Texto>
              {l.grossa && <Selo tom="alerta">fio 20 AWG</Selo>}
            </View>
            <Texto fraco tamanho={12}>
              {l.nota}
            </Texto>
          </Cartao>
        ))}
      </View>

      {/* ------------------------------------------------ componentes */}
      <View style={{ gap: espaco.sm }}>
        <Titulo>
          <CircuitBoard size={13} color={cores.acento} /> Lista de componentes
        </Titulo>
        <Texto fraco tamanho={12}>
          {CUSTO_TOTAL}
        </Texto>
        {COMPONENTES.map((c) => (
          <Cartao key={c.ref} style={{ gap: 6 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: espaco.sm,
              }}
            >
              <Texto peso="600" tamanho={14} style={{ flex: 1 }}>
                {c.item}
              </Texto>
              <Selo>{c.ref}</Selo>
            </View>
            <Texto fraco tamanho={13}>
              {c.papel}
            </Texto>
            {c.atencao && (
              <View style={{ flexDirection: "row", gap: 6 }}>
                <TriangleAlert size={13} color={cores.acento} style={{ marginTop: 2 }} />
                <Texto tamanho={12} cor={cores.acento} style={{ flex: 1 }}>
                  {c.atencao}
                </Texto>
              </View>
            )}
            <Texto fraco tamanho={12}>
              {c.preco}
            </Texto>
          </Cartao>
        ))}
      </View>

      {/* ------------------------------------------------ montagem */}
      <View style={{ gap: espaco.sm }}>
        <Titulo>
          <Wrench size={13} color={cores.acento} /> Montagem, passo a passo
        </Titulo>
        {PASSOS_SOLDA.map((p, i) => (
          <Cartao key={p.titulo} style={{ gap: espaco.sm }}>
            <View style={{ flexDirection: "row", gap: espaco.md }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: p.perigo ? cores.perigo : cores.superficie2,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Texto tamanho={13} peso="700" cor={p.perigo ? "#fff" : cores.texto}>
                  {i + 1}
                </Texto>
              </View>
              <Texto peso="600" tamanho={15} style={{ flex: 1 }}>
                {p.titulo}
              </Texto>
            </View>

            {p.perigo && (
              <View style={{ flexDirection: "row", gap: 6 }}>
                <AlertTriangle size={14} color={cores.perigo} style={{ marginTop: 2 }} />
                <Texto tamanho={13} peso="600" cor={cores.perigo} style={{ flex: 1 }}>
                  Errar aqui custa um componente, não cinco minutos.
                </Texto>
              </View>
            )}

            {p.paragrafos.map((t) => (
              <Texto key={t} fraco tamanho={13} style={{ lineHeight: 20 }}>
                {t}
              </Texto>
            ))}

            {p.comando && (
              <View
                style={{
                  backgroundColor: cores.superficie2,
                  borderRadius: raio.sm,
                  paddingHorizontal: espaco.md,
                  paddingVertical: espaco.sm,
                }}
              >
                <Texto tamanho={12} selectable style={{ fontFamily: MONO }}>
                  {p.comando}
                </Texto>
              </View>
            )}

            {p.confere && (
              <Texto tamanho={12} cor={cores.aceso}>
                Confere: {p.confere}
              </Texto>
            )}
          </Cartao>
        ))}
      </View>

      <Cartao style={{ flexDirection: "row", gap: espaco.sm }}>
        <Info size={15} color={cores.acento} style={{ marginTop: 2 }} />
        <Texto fraco tamanho={13} style={{ flex: 1 }}>
          O firmware não muda: é o mesmo da tela de Ligação. O GPIO continua sendo o 13 e a
          configuração continua chegando pelo painel. O que mudou foi a forma física do que já
          funcionava.
        </Texto>
      </Cartao>
    </ScrollView>
  );
}
