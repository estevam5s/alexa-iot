import { useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarClock, Check, Info, Power, Sparkles, Trash2 } from "lucide-react-native";
import { useAgenda } from "../../lib/dados";
import { useDispositivo } from "../../lib/dispositivo";
import { espaco, raio, useTema } from "../../lib/tema";
import Cabecalho from "../../components/cabecalho";
import { FormAgendamento, FormCena } from "../../components/form-agenda";
import { Cartao, Carregando, Selo, Texto, Titulo, Vazio } from "../../components/ui";
import { descreverDias, type Cena } from "../../lib/tipos";

export default function Agenda() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  const { dispositivo, efeitos, comandar, carregando: carregandoDisp } = useDispositivo();
  const { agendamentos, cenas, carregando, recarregar, alternar, apagar } = useAgenda(
    dispositivo?.id,
  );
  const [atualizando, setAtualizando] = useState(false);
  const [aplicando, setAplicando] = useState<string | null>(null);
  const [novoAgendamento, setNovoAgendamento] = useState(false);
  const [novaCena, setNovaCena] = useState(false);

  const temCor = dispositivo?.saida === "ws2812";

  async function puxar() {
    setAtualizando(true);
    await recarregar();
    setAtualizando(false);
  }

  async function aplicarCena(c: Cena) {
    setAplicando(c.id);
    try {
      await comandar(c.ligado ? "ligar" : "desligar", {
        ligado: c.ligado,
        ...(temCor ? { cor: c.cor_hex, brilho: c.brilho, efeito: c.efeito } : {}),
      });
    } catch (e) {
      Alert.alert("Não deu certo", e instanceof Error ? e.message : "tente de novo");
    } finally {
      setTimeout(() => setAplicando(null), 500);
    }
  }

  function confirmarApagar(id: string, nome: string) {
    Alert.alert("Apagar agendamento", `"${nome}" será removido.`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Apagar", style: "destructive", onPress: () => void apagar(id) },
    ]);
  }

  if (carregandoDisp || carregando) return <Carregando />;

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
        titulo="Agenda e cenas"
        subtitulo="Horários que o aparelho liga sozinho e ajustes salvos."
        acao={<CalendarClock size={20} color={cores.acento} />}
      />

      <View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Titulo>Cenas</Titulo>
          {dispositivo && (
            <Pressable onPress={() => setNovaCena(true)} hitSlop={8}>
              <Texto tamanho={13} peso="500" cor={cores.acento}>
                + nova
              </Texto>
            </Pressable>
          )}
        </View>
        {cenas.length === 0 ? (
          <Cartao>
            <Vazio
              icone={<Sparkles size={28} strokeWidth={1.5} color={cores.textoFraco} />}
              titulo="Nenhuma cena salva"
              texto="Toque em nova para salvar uma combinação e aplicá-la num toque."
            />
          </Cartao>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
            {cenas.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => aplicarCena(c)}
                disabled={aplicando !== null}
                style={{
                  width: "48%",
                  borderRadius: raio.lg,
                  borderWidth: StyleSheet.hairlineWidth * 2,
                  borderColor: cores.borda,
                  backgroundColor: cores.superficie,
                  padding: espaco.md,
                  opacity: aplicando !== null && aplicando !== c.id ? 0.5 : 1,
                }}
              >
                <View
                  style={{
                    height: 52,
                    borderRadius: raio.md,
                    marginBottom: espaco.sm,
                    backgroundColor: c.ligado ? c.cor_hex : cores.superficie2,
                    opacity: c.ligado ? Math.max(0.35, c.brilho / 100) : 1,
                  }}
                />
                <Texto peso="500" tamanho={14} numberOfLines={1}>
                  {c.nome}
                </Texto>
                <Texto fraco tamanho={12}>
                  {c.ligado
                    ? temCor
                      ? `${c.brilho}% · ${efeitos.find((e) => e.slug === c.efeito)?.nome ?? c.efeito}`
                      : "acesa"
                    : "apagada"}
                </Texto>
                {aplicando === c.id && (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                    <Check size={12} color={cores.aceso} />
                    <Texto tamanho={11} cor={cores.aceso}>
                      aplicando
                    </Texto>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Titulo>Agendamentos</Titulo>
          {dispositivo && (
            <Pressable onPress={() => setNovoAgendamento(true)} hitSlop={8}>
              <Texto tamanho={13} peso="500" cor={cores.acento}>
                + novo
              </Texto>
            </Pressable>
          )}
        </View>
        {agendamentos.length === 0 ? (
          <Cartao>
            <Vazio
              icone={<CalendarClock size={28} strokeWidth={1.5} color={cores.textoFraco} />}
              titulo="Nenhum agendamento"
              texto="Toque em novo para o aparelho ligar e desligar sozinho."
            />
          </Cartao>
        ) : (
          <View style={{ gap: espaco.sm }}>
            {agendamentos.map((a) => (
              <Cartao key={a.id} style={{ opacity: a.ativo ? 1 : 0.55 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
                  <Power
                    size={17}
                    color={a.acao === "ligar" ? cores.aceso : cores.textoFraco}
                  />
                  <View style={{ flex: 1 }}>
                    <Texto peso="500" tamanho={15}>
                      {a.nome}
                    </Texto>
                    <Texto fraco tamanho={13}>
                      {a.horario.slice(0, 5)} · {descreverDias(a.dias)} · {a.acao}
                    </Texto>
                  </View>

                  {a.cor_hex && (
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: raio.cheio,
                        backgroundColor: a.cor_hex,
                        borderWidth: 1,
                        borderColor: cores.borda,
                      }}
                    />
                  )}

                  <Pressable onPress={() => alternar(a.id, !a.ativo)} hitSlop={6}>
                    <Selo tom={a.ativo ? "aceso" : "neutro"}>{a.ativo ? "ativo" : "pausado"}</Selo>
                  </Pressable>

                  <Pressable onPress={() => confirmarApagar(a.id, a.nome)} hitSlop={6}>
                    <Trash2 size={16} color={cores.textoFraco} />
                  </Pressable>
                </View>
              </Cartao>
            ))}
          </View>
        )}
      </View>

      <Cartao>
        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          <Info size={15} color={cores.acento} style={{ marginTop: 2 }} />
          <Texto fraco tamanho={13} style={{ flex: 1 }}>
            Quem executa os agendamentos é o banco, com um cron que roda a cada minuto. Eles
            valem mesmo com o app fechado e o celular desligado. O horário é o de Brasília.
          </Texto>
        </View>
      </Cartao>
      {dispositivo && (
        <>
          <FormAgendamento
            visivel={novoAgendamento}
            deviceId={dispositivo.id}
            temCor={Boolean(temCor)}
            aoFechar={() => setNovoAgendamento(false)}
            aoSalvar={recarregar}
          />
          <FormCena
            visivel={novaCena}
            deviceId={dispositivo.id}
            temCor={Boolean(temCor)}
            efeitos={efeitos}
            aoFechar={() => setNovaCena(false)}
            aoSalvar={recarregar}
          />
        </>
      )}
    </ScrollView>
  );
}
