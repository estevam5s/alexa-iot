import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertTriangle, Cable, CircuitBoard, Info, Zap } from "lucide-react-native";
import { usePinos } from "../lib/dados";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useDispositivo } from "../lib/dispositivo";
import { espaco, raio, useTema } from "../lib/tema";
import { Cartao, Carregando, Selo, Texto, Titulo, Vazio } from "../components/ui";
import type { Dispositivo, Pino } from "../lib/tipos";

const ROTULO_TIPO: Record<Pino["tipo"], string> = {
  sinal: "sinal",
  alimentacao: "alimentação",
  terra: "terra",
  potencia: "potência",
};

const AVISOS_REDE = [
  "Trabalhe sempre com o plugue fora da tomada. Não existe ajuste rápido com a rede ligada.",
  "Só a fase passa pelo relé. O neutro vai direto: chavear o neutro deixa o aparelho energizado por dentro mesmo desligado.",
  "Nunca interrompa o fio terra.",
  "Use conectores aparafusados ou WAGO. Emenda com fita isolante esquenta e solta com o tempo.",
  "Feche tudo numa caixa antes de energizar. Rede elétrica em protoboard aberta não é aceitável.",
  "Ao voltar a energia, o firmware restaura o último estado. Decida se quer que o aparelho volte ligado sozinho.",
];

const AVISOS_RELE = [
  "Use o contato NO do relé, nunca o NC. Assim a fita fica apagada se o ESP32 estiver desligado.",
  "O GND da fonte 12V precisa ser comum com o GND do ESP32.",
  "Não alimente o módulo relé pelo pino de 3.3V: a bobina puxa cerca de 70 mA.",
  "Em módulo de 2 canais, o sinal vai no IN1. Confira também o jumper JD-VCC.",
];

const AVISOS_FITA = [
  "Alimente a fita pela fonte, nunca pelo pino 5V do ESP32. Sessenta LEDs no branco puxam cerca de 3,6 A.",
  "Terra comum entre fonte e ESP32 é obrigatório, senão a fita acende cores aleatórias.",
  "Resistor de 330 ohm em série com o DIN, o mais perto possível da fita.",
  "A fita tem sentido: entre pelo lado DIN, nunca pelo DOUT.",
];

export default function Hardware() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  const { dispositivo: principal, carregando } = useDispositivo();

  // A tela de ligação é a única que faz sentido ver de outro aparelho sem
  // trocar o aparelho ativo do app inteiro: aqui a escolha é local.
  const [todos, setTodos] = useState<Dispositivo[]>([]);
  const [escolhido, setEscolhido] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("devices")
      .select("*")
      .order("criado_em")
      .then(({ data }) => setTodos((data as Dispositivo[]) ?? []));
  }, []);

  const dispositivo = todos.find((d) => d.id === escolhido) ?? principal;
  const { pinos } = usePinos(dispositivo?.id, dispositivo?.saida);

  if (carregando) return <Carregando />;

  const ehFita = dispositivo?.saida === "ws2812";
  const naRede = dispositivo?.carga === "rede_eletrica";
  const avisos = ehFita ? AVISOS_FITA : naRede ? AVISOS_REDE : AVISOS_RELE;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{
        padding: espaco.lg,
        paddingTop: espaco.lg,
        paddingBottom: espaco.xxl,
        gap: espaco.lg,
      }}
    >
      <Texto fraco tamanho={14}>
        {dispositivo
          ? `${dispositivo.nome}: ${dispositivo.placa} com ${
              ehFita ? "fita WS2812B" : "módulo relé"
            }${naRede ? ", na rede elétrica" : ""}`
          : "Nenhum dispositivo"}
      </Texto>

      {todos.length > 1 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
          {todos.map((d) => {
            const ativo = d.id === dispositivo?.id;
            return (
              <Pressable
                key={d.id}
                onPress={() => setEscolhido(d.id)}
                style={{
                  paddingHorizontal: espaco.md,
                  paddingVertical: espaco.sm,
                  borderRadius: raio.md,
                  borderWidth: StyleSheet.hairlineWidth * 2,
                  borderColor: ativo ? cores.acento : cores.borda,
                  backgroundColor: ativo ? `${cores.acento}14` : "transparent",
                }}
              >
                <Texto tamanho={13} peso={ativo ? "600" : "400"}>
                  {d.nome}
                </Texto>
              </Pressable>
            );
          })}
        </View>
      )}

      {!dispositivo ? (
        <Cartao>
          <Vazio
            icone={<CircuitBoard size={32} strokeWidth={1.5} color={cores.textoFraco} />}
            titulo="Nada para mostrar"
            texto="Cadastre um dispositivo para ver a pinagem."
          />
        </Cartao>
      ) : (
        <>
          {naRede && (
            <Cartao style={{ borderColor: cores.perigo }}>
              <View style={{ flexDirection: "row", gap: espaco.sm }}>
                <AlertTriangle size={17} color={cores.perigo} style={{ marginTop: 2 }} />
                <Texto tamanho={13} style={{ flex: 1 }}>
                  <Texto tamanho={13} peso="600">
                    Este aparelho é ligado na rede elétrica.{" "}
                  </Texto>
                  O lado de controle é seguro; o de potência tem 127 ou 220 volts. Erro ali
                  causa choque ou incêndio, não um componente queimado.
                </Texto>
              </View>
            </Cartao>
          )}

          <View style={{ gap: espaco.md }}>
            <Titulo>Pino a pino</Titulo>
            {pinos.map((p) => (
              <Cartao key={p.id}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 6,
                    gap: espaco.sm,
                  }}
                >
                  <View
                    style={{
                      backgroundColor: cores.superficie2,
                      borderRadius: raio.sm,
                      paddingHorizontal: espaco.sm,
                      paddingVertical: 3,
                    }}
                  >
                    <Texto peso="600" tamanho={13}>
                      {p.rotulo}
                    </Texto>
                  </View>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    {!p.obrigatorio && <Selo>opcional</Selo>}
                    <Selo tom={p.tipo === "potencia" ? "alerta" : "neutro"}>
                      {p.tipo === "potencia" && <Zap size={10} color={cores.acento} />}
                      {ROTULO_TIPO[p.tipo]}
                    </Selo>
                  </View>
                </View>

                <Texto peso="500" tamanho={14}>
                  {p.funcao}
                </Texto>

                {p.componente && (
                  <View
                    style={{ flexDirection: "row", gap: 6, alignItems: "center", marginTop: 5 }}
                  >
                    <Cable size={13} color={cores.textoFraco} />
                    <Texto fraco tamanho={13} style={{ flex: 1 }}>
                      vai para {p.componente}
                      {p.pino_componente ? `, borne ${p.pino_componente}` : ""}
                      {p.cor_fio ? ` · fio ${p.cor_fio}` : ""}
                    </Texto>
                  </View>
                )}

                {p.observacao && (
                  <View style={{ flexDirection: "row", gap: 6, marginTop: 5 }}>
                    <Info size={13} color={cores.textoFraco} style={{ marginTop: 2 }} />
                    <Texto fraco tamanho={13} style={{ flex: 1 }}>
                      {p.observacao}
                    </Texto>
                  </View>
                )}
              </Cartao>
            ))}
          </View>

          <View style={{ gap: espaco.sm }}>
            <Titulo>Antes de energizar</Titulo>
            <Cartao>
              {avisos.map((a) => (
                <View key={a} style={{ flexDirection: "row", gap: espaco.sm, paddingVertical: 6 }}>
                  <AlertTriangle
                    size={15}
                    color={naRede ? cores.perigo : cores.acento}
                    style={{ marginTop: 2 }}
                  />
                  <Texto tamanho={13} style={{ flex: 1 }}>
                    {a}
                  </Texto>
                </View>
              ))}
            </Cartao>
          </View>
        </>
      )}
    </ScrollView>
  );
}
