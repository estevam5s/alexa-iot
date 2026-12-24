import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AirVent,
  BookOpen,
  Coffee,
  Cable,
  CalendarClock,
  Cpu,
  Download,
  Info,
  LayoutDashboard,
  LogOut,
  Menu as IconeMenu,
  Mic,
  Package,
  Palette,
  Puzzle,
  ScrollText,
  Settings,
  X,
} from "lucide-react-native";
import { useSessao } from "../lib/sessao";
import { useDispositivo } from "../lib/dispositivo";
import { espaco, raio, useTema } from "../lib/tema";
import { Texto } from "./ui";
import { Marca } from "./marca";

type Item = { href: string; rotulo: string; icone: typeof Cpu; descricao: string };

const GRUPOS: { titulo: string; itens: Item[] }[] = [
  {
    titulo: "Controle",
    itens: [
      { href: "/(tabs)/painel", rotulo: "Painel", icone: LayoutDashboard, descricao: "Controle e telemetria" },
      { href: "/(tabs)/alexa", rotulo: "Alexa", icone: Mic, descricao: "Comandos de voz" },
      { href: "/(tabs)/agenda", rotulo: "Agenda", icone: CalendarClock, descricao: "Horários e cenas" },
      { href: "/(tabs)/historico", rotulo: "Histórico", icone: ScrollText, descricao: "Comandos e eventos" },
    ],
  },
  {
    titulo: "Hardware",
    itens: [
      { href: "/dispositivo", rotulo: "Dispositivo", icone: Cpu, descricao: "Rede e credenciais" },
      { href: "/ligacao", rotulo: "Ligação", icone: Cable, descricao: "Pinagem e montagem" },
      { href: "/projeto-final", rotulo: "Projeto final", icone: Package, descricao: "Caixa impressa e placa" },
      { href: "/integracoes", rotulo: "Integrações", icone: Puzzle, descricao: "O que dá para conectar" },
    ],
  },
  {
    titulo: "Produtos",
    itens: [
      { href: "/produtos", rotulo: "Os três projetos", icone: Package, descricao: "Montagem, voz e firmware" },
      { href: "/produtos/fita-led", rotulo: "Fita de LED", icone: Palette, descricao: "Cor, brilho e efeitos" },
      { href: "/produtos/cafeteira", rotulo: "Cafeteira", icone: Coffee, descricao: "Relé na rede elétrica" },
      { href: "/produtos/ar-condicionado", rotulo: "Ar-condicionado", icone: AirVent, descricao: "Infravermelho e Alexa" },
    ],
  },
  {
    titulo: "Projeto",
    itens: [
      { href: "/documentacao", rotulo: "Documentação", icone: BookOpen, descricao: "Como funciona" },
      { href: "/baixar", rotulo: "Baixar o app", icone: Download, descricao: "Android e desktop" },
      { href: "/versao", rotulo: "Versão", icone: Info, descricao: "O que mudou" },
      { href: "/(tabs)/ajustes", rotulo: "Ajustes", icone: Settings, descricao: "Conta e Sinric" },
    ],
  },
];

/**
 * Menu completo em gaveta.
 *
 * A barra de abas só comporta cinco itens. Este menu dá acesso a todas as
 * telas, incluindo as que ficam fora das abas.
 */
export default function MenuHamburguer() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const caminho = usePathname();
  const { nome, sair } = useSessao();
  const { dispositivo } = useDispositivo();
  const [aberto, setAberto] = useState(false);

  // Trocou de tela: fecha a gaveta, senão ela cobre o destino.
  useEffect(() => setAberto(false), [caminho]);

  function ir(href: string) {
    setAberto(false);
    // O push acontece depois do fechamento para a animação não engasgar.
    setTimeout(() => router.push(href as never), 120);
  }

  return (
    <>
      <Pressable
        onPress={() => setAberto(true)}
        hitSlop={10}
        accessibilityLabel="Abrir menu"
        style={{ padding: 4 }}
      >
        <IconeMenu size={22} color={cores.texto} />
      </Pressable>

      <Modal visible={aberto} animationType="slide" transparent onRequestClose={() => setAberto(false)}>
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }}
          onPress={() => setAberto(false)}
        >
          <Pressable
            // Impede que o toque dentro da gaveta feche o menu.
            onPress={(e) => e.stopPropagation()}
            style={{
              width: "82%",
              maxWidth: 330,
              height: "100%",
              backgroundColor: cores.superficie,
              paddingTop: insets.top + espaco.md,
              paddingBottom: insets.bottom + espaco.md,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: espaco.lg,
                marginBottom: espaco.md,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
                <Marca tamanho={32} />
                <Texto tamanho={16} peso="600">
                  Alexa
                  <Texto tamanho={16} peso="600" cor={cores.acento}>
                    IoT
                  </Texto>
                </Texto>
              </View>
              <Pressable onPress={() => setAberto(false)} hitSlop={10}>
                <X size={20} color={cores.textoFraco} />
              </Pressable>
            </View>

            {dispositivo && (
              <View
                style={{
                  marginHorizontal: espaco.lg,
                  marginBottom: espaco.md,
                  padding: espaco.md,
                  borderRadius: raio.md,
                  backgroundColor: cores.superficie2,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: espaco.sm,
                }}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor:
                      dispositivo.status === "online" ? cores.aceso : cores.apagado,
                  }}
                />
                <Texto fraco tamanho={12} style={{ flex: 1 }} numberOfLines={1}>
                  {dispositivo.nome} · {dispositivo.status}
                </Texto>
              </View>
            )}

            <ScrollView contentContainerStyle={{ paddingBottom: espaco.lg }}>
              {GRUPOS.map((g) => (
                <View key={g.titulo} style={{ marginBottom: espaco.lg }}>
                  <Texto
                    fraco
                    tamanho={10}
                    peso="600"
                    style={{
                      paddingHorizontal: espaco.lg,
                      marginBottom: 4,
                      letterSpacing: 1,
                      textTransform: "uppercase",
                    }}
                  >
                    {g.titulo}
                  </Texto>

                  {g.itens.map((i) => {
                    const Icone = i.icone;
                    const ativo = caminho.includes(i.href.replace("/(tabs)", ""));
                    return (
                      <Pressable
                        key={i.href}
                        onPress={() => ir(i.href)}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: espaco.md,
                          paddingHorizontal: espaco.lg,
                          paddingVertical: espaco.md,
                          backgroundColor: ativo ? cores.superficie2 : "transparent",
                        }}
                      >
                        <Icone size={18} color={ativo ? cores.acento : cores.textoFraco} />
                        <View style={{ flex: 1 }}>
                          <Texto peso={ativo ? "600" : "400"} tamanho={15}>
                            {i.rotulo}
                          </Texto>
                          <Texto fraco tamanho={11}>
                            {i.descricao}
                          </Texto>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </ScrollView>

            <Pressable
              onPress={sair}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: espaco.md,
                paddingHorizontal: espaco.lg,
                paddingTop: espaco.md,
                borderTopWidth: StyleSheet.hairlineWidth * 2,
                borderTopColor: cores.borda,
              }}
            >
              <LogOut size={18} color={cores.textoFraco} />
              <View style={{ flex: 1 }}>
                <Texto tamanho={15}>Sair</Texto>
                <Texto fraco tamanho={11}>
                  {nome}
                </Texto>
              </View>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
