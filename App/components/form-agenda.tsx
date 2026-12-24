import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, Plus, X } from "lucide-react-native";
import { supabase } from "../lib/supabase";
import { useSessao } from "../lib/sessao";
import { espaco, raio, useTema } from "../lib/tema";
import { Botao, Campo, Texto, Titulo } from "./ui";
import { DIAS_SEMANA, type Efeito } from "../lib/tipos";

const PRESETS = [
  "#FFFFFF", "#FFB74D", "#EF5350", "#EC407A",
  "#AB47BC", "#29B6F6", "#26A69A", "#66BB6A",
];

const ATALHOS = [
  { rotulo: "Todo dia", dias: [0, 1, 2, 3, 4, 5, 6] },
  { rotulo: "Dias úteis", dias: [1, 2, 3, 4, 5] },
  { rotulo: "Fim de semana", dias: [0, 6] },
];

/** Base do modal, para os dois formulários terem o mesmo comportamento. */
function Folha({
  visivel,
  titulo,
  aoFechar,
  children,
}: {
  visivel: boolean;
  titulo: string;
  aoFechar: () => void;
  children: React.ReactNode;
}) {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visivel} animationType="slide" transparent onRequestClose={aoFechar}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
        <View
          style={{
            backgroundColor: cores.fundo,
            borderTopLeftRadius: raio.lg * 1.6,
            borderTopRightRadius: raio.lg * 1.6,
            maxHeight: "92%",
            paddingBottom: insets.bottom + espaco.lg,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              padding: espaco.lg,
              borderBottomWidth: StyleSheet.hairlineWidth * 2,
              borderBottomColor: cores.borda,
            }}
          >
            <Texto tamanho={17} peso="600">
              {titulo}
            </Texto>
            <Pressable onPress={aoFechar} hitSlop={10}>
              <X size={20} color={cores.textoFraco} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: espaco.lg, gap: espaco.md }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function FormAgendamento({
  visivel,
  deviceId,
  temCor,
  aoFechar,
  aoSalvar,
}: {
  visivel: boolean;
  deviceId: string;
  temCor: boolean;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const { cores } = useTema();
  const { sessao } = useSessao();
  const [nome, setNome] = useState("");
  const [acao, setAcao] = useState<"ligar" | "desligar">("ligar");
  const [hora, setHora] = useState("18");
  const [minuto, setMinuto] = useState("30");
  const [dias, setDias] = useState<number[]>([1, 2, 3, 4, 5]);
  const [cor, setCor] = useState("#FFB74D");
  const [salvando, setSalvando] = useState(false);

  function alternarDia(n: number) {
    setDias((d) => (d.includes(n) ? d.filter((x) => x !== n) : [...d, n]));
  }

  function limpar() {
    setNome("");
    setAcao("ligar");
    setHora("18");
    setMinuto("30");
    setDias([1, 2, 3, 4, 5]);
  }

  async function salvar() {
    const h = Number(hora);
    const m = Number(minuto);

    if (!nome.trim()) return Alert.alert("Falta o nome", "Dê um nome ao agendamento.");
    if (Number.isNaN(h) || h < 0 || h > 23) return Alert.alert("Hora inválida", "Use de 0 a 23.");
    if (Number.isNaN(m) || m < 0 || m > 59) return Alert.alert("Minuto inválido", "Use de 0 a 59.");
    if (dias.length === 0) return Alert.alert("Falta o dia", "Escolha pelo menos um dia.");

    const horario = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;

    setSalvando(true);
    const { error } = await supabase.from("schedules").insert({
      device_id: deviceId,
      user_id: sessao?.user?.id,
      nome: nome.trim(),
      acao,
      horario,
      dias,
      // Cor só faz sentido quando o agendamento liga o aparelho.
      cor_hex: acao === "ligar" && temCor ? cor : null,
    });
    setSalvando(false);

    if (error) return Alert.alert("Não deu certo", error.message);

    limpar();
    aoSalvar();
    aoFechar();
  }

  return (
    <Folha visivel={visivel} titulo="Novo agendamento" aoFechar={aoFechar}>
      <Campo
        rotulo="Nome"
        value={nome}
        onChangeText={setNome}
        placeholder="Acender ao anoitecer"
      />

      <View>
        <Texto peso="500" tamanho={14} style={{ marginBottom: 6 }}>
          Ação
        </Texto>
        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          {(["ligar", "desligar"] as const).map((a) => (
            <Pressable
              key={a}
              onPress={() => setAcao(a)}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: raio.md,
                borderWidth: StyleSheet.hairlineWidth * 2,
                borderColor: acao === a ? cores.acento : cores.borda,
                backgroundColor: acao === a ? `${cores.acento}14` : "transparent",
                alignItems: "center",
              }}
            >
              <Texto peso={acao === a ? "600" : "400"} tamanho={15} style={{ textTransform: "capitalize" }}>
                {a}
              </Texto>
            </Pressable>
          ))}
        </View>
      </View>

      <View>
        <Texto peso="500" tamanho={14} style={{ marginBottom: 6 }}>
          Horário
        </Texto>
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
          <View style={{ flex: 1 }}>
            <Campo
              rotulo=""
              value={hora}
              onChangeText={setHora}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="18"
            />
          </View>
          <Texto tamanho={20} peso="600" style={{ marginBottom: espaco.lg }}>
            :
          </Texto>
          <View style={{ flex: 1 }}>
            <Campo
              rotulo=""
              value={minuto}
              onChangeText={setMinuto}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="30"
            />
          </View>
        </View>
        <Texto fraco tamanho={12} style={{ marginTop: -espaco.sm }}>
          Horário de Brasília.
        </Texto>
      </View>

      <View>
        <Texto peso="500" tamanho={14} style={{ marginBottom: 6 }}>
          Dias da semana
        </Texto>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: espaco.sm }}>
          {ATALHOS.map((a) => (
            <Pressable
              key={a.rotulo}
              onPress={() => setDias(a.dias)}
              style={{
                paddingHorizontal: espaco.sm,
                paddingVertical: 5,
                borderRadius: raio.sm,
                borderWidth: 1,
                borderColor: cores.borda,
              }}
            >
              <Texto fraco tamanho={12}>
                {a.rotulo}
              </Texto>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {DIAS_SEMANA.map((d) => {
            const ativo = dias.includes(d.n);
            return (
              <Pressable
                key={d.n}
                onPress={() => alternarDia(d.n)}
                style={{
                  width: 46,
                  paddingVertical: 10,
                  borderRadius: raio.md,
                  borderWidth: StyleSheet.hairlineWidth * 2,
                  borderColor: ativo ? cores.acento : cores.borda,
                  backgroundColor: ativo ? `${cores.acento}14` : "transparent",
                  alignItems: "center",
                }}
              >
                <Texto tamanho={12} peso={ativo ? "600" : "400"}>
                  {d.curto}
                </Texto>
              </Pressable>
            );
          })}
        </View>
      </View>

      {temCor && acao === "ligar" && (
        <View>
          <Texto peso="500" tamanho={14} style={{ marginBottom: 6 }}>
            Cor ao ligar
          </Texto>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
            {PRESETS.map((hex) => (
              <Pressable
                key={hex}
                onPress={() => setCor(hex)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: raio.cheio,
                  backgroundColor: hex,
                  borderWidth: cor === hex ? 3 : 1,
                  borderColor: cor === hex ? cores.texto : cores.borda,
                }}
              />
            ))}
          </View>
        </View>
      )}

      <Botao variante="primario" onPress={salvar} carregando={salvando}>
        <Plus size={16} color={cores.fundo} />
        Criar agendamento
      </Botao>
    </Folha>
  );
}

export function FormCena({
  visivel,
  deviceId,
  temCor,
  efeitos,
  aoFechar,
  aoSalvar,
}: {
  visivel: boolean;
  deviceId: string;
  temCor: boolean;
  efeitos: Efeito[];
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const { cores } = useTema();
  const { sessao } = useSessao();
  const [nome, setNome] = useState("");
  const [ligado, setLigado] = useState(true);
  const [cor, setCor] = useState("#FFB74D");
  const [brilho, setBrilho] = useState("80");
  const [efeito, setEfeito] = useState("solido");
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    if (!nome.trim()) return Alert.alert("Falta o nome", "Dê um nome à cena.");

    const b = Number(brilho);
    if (Number.isNaN(b) || b < 0 || b > 100) {
      return Alert.alert("Brilho inválido", "Use de 0 a 100.");
    }

    setSalvando(true);
    const { error } = await supabase.from("scenes").insert({
      device_id: deviceId,
      user_id: sessao?.user?.id,
      nome: nome.trim(),
      ligado,
      cor_hex: cor,
      brilho: b,
      efeito,
    });
    setSalvando(false);

    if (error) return Alert.alert("Não deu certo", error.message);

    setNome("");
    aoSalvar();
    aoFechar();
  }

  return (
    <Folha visivel={visivel} titulo="Nova cena" aoFechar={aoFechar}>
      <Campo rotulo="Nome" value={nome} onChangeText={setNome} placeholder="Leitura" />

      <Pressable
        onPress={() => setLigado((l) => !l)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: espaco.sm,
          padding: espaco.md,
          borderRadius: raio.md,
          borderWidth: StyleSheet.hairlineWidth * 2,
          borderColor: cores.borda,
        }}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: ligado ? cores.acento : cores.borda,
            backgroundColor: ligado ? cores.acento : "transparent",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {ligado && <Check size={14} color={cores.fundo} />}
        </View>
        <Texto tamanho={14} style={{ flex: 1 }}>
          O aparelho fica ligado nesta cena
        </Texto>
      </Pressable>

      {temCor && ligado && (
        <>
          <View>
            <Texto peso="500" tamanho={14} style={{ marginBottom: 6 }}>
              Cor
            </Texto>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
              {PRESETS.map((hex) => (
                <Pressable
                  key={hex}
                  onPress={() => setCor(hex)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: raio.cheio,
                    backgroundColor: hex,
                    borderWidth: cor === hex ? 3 : 1,
                    borderColor: cor === hex ? cores.texto : cores.borda,
                  }}
                />
              ))}
            </View>
          </View>

          <Campo
            rotulo="Brilho"
            value={brilho}
            onChangeText={setBrilho}
            keyboardType="number-pad"
            maxLength={3}
            dica="0 a 100"
          />

          <View>
            <Texto peso="500" tamanho={14} style={{ marginBottom: 6 }}>
              Efeito
            </Texto>
            <View style={{ gap: 6 }}>
              {efeitos.map((e) => (
                <Pressable
                  key={e.slug}
                  onPress={() => setEfeito(e.slug)}
                  style={{
                    padding: espaco.md,
                    borderRadius: raio.md,
                    borderWidth: StyleSheet.hairlineWidth * 2,
                    borderColor: efeito === e.slug ? cores.acento : cores.borda,
                    backgroundColor: efeito === e.slug ? `${cores.acento}14` : "transparent",
                  }}
                >
                  <Texto peso="500" tamanho={14}>
                    {e.nome}
                  </Texto>
                  <Texto fraco tamanho={12}>
                    {e.descricao}
                  </Texto>
                </Pressable>
              ))}
            </View>
          </View>
        </>
      )}

      <Botao variante="primario" onPress={salvar} carregando={salvando}>
        <Plus size={16} color={cores.fundo} />
        Salvar cena
      </Botao>
    </Folha>
  );
}
