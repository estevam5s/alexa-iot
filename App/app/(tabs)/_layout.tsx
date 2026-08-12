import { Redirect, Tabs } from "expo-router";
import { CalendarClock, LayoutDashboard, Mic, ScrollText, Settings } from "lucide-react-native";
import { StyleSheet } from "react-native";
import { useSessao } from "../../lib/sessao";
import { useTema } from "../../lib/tema";
import { Carregando } from "../../components/ui";

/**
 * Cinco abas, não mais.
 *
 * A barra do celular não rola: com sete itens o React Navigation espreme tudo e
 * os últimos ficam ilegíveis ou fora de alcance. Ligação e Dispositivo saíram
 * daqui e viraram telas empilhadas, alcançáveis pelo Painel e pelos Ajustes.
 */
export default function LayoutAbas() {
  const { cores } = useTema();
  const { sessao, carregando } = useSessao();

  if (carregando) return <Carregando />;
  if (!sessao) return <Redirect href="/entrar" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.acento,
        tabBarInactiveTintColor: cores.textoFraco,
        tabBarStyle: {
          backgroundColor: cores.superficie,
          borderTopColor: cores.borda,
          borderTopWidth: StyleSheet.hairlineWidth * 2,
        },
        tabBarLabelStyle: { fontSize: 11 },
        sceneStyle: { backgroundColor: cores.fundo },
      }}
    >
      <Tabs.Screen
        name="painel"
        options={{
          title: "Painel",
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="alexa"
        options={{
          title: "Alexa",
          tabBarIcon: ({ color, size }) => <Mic size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="agenda"
        options={{
          title: "Agenda",
          tabBarIcon: ({ color, size }) => <CalendarClock size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="historico"
        options={{
          title: "Histórico",
          tabBarIcon: ({ color, size }) => <ScrollText size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="ajustes"
        options={{
          title: "Ajustes",
          tabBarIcon: ({ color, size }) => <Settings size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
