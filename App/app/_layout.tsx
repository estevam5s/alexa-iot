import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ProvedorDeSessao } from "../lib/sessao";
import { ProvedorDeDispositivo } from "../lib/dispositivo";
import { useTema } from "../lib/tema";

export default function LayoutRaiz() {
  const { cores, escuro } = useTema();

  return (
    <SafeAreaProvider>
      <ProvedorDeSessao>
        <ProvedorDeDispositivo>
          <StatusBar style={escuro ? "light" : "dark"} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: cores.fundo },
              animation: "fade",
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="entrar" />
            <Stack.Screen name="cadastrar" />

            {/* Telas de detalhe: abrem sobre as abas, com botão de voltar. */}
            <Stack.Screen
              name="dispositivo"
              options={{
                headerShown: true,
                title: "Dispositivo",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="ligacao"
              options={{
                headerShown: true,
                title: "Ligação",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="projeto-final"
              options={{
                headerShown: true,
                title: "Projeto final",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="produtos/index"
              options={{
                headerShown: true,
                title: "Produtos",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="produtos/[produto]"
              options={{
                headerShown: true,
                title: "Produto",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="integracoes"
              options={{
                headerShown: true,
                title: "Integrações",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="automacoes"
              options={{
                headerShown: true,
                title: "Automações",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="documentacao"
              options={{
                headerShown: true,
                title: "Documentação",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="baixar"
              options={{
                headerShown: true,
                title: "Baixar o app",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="versao"
              options={{
                headerShown: true,
                title: "Versão",
                animation: "slide_from_right",
                headerStyle: { backgroundColor: cores.superficie },
                headerTintColor: cores.texto,
                headerShadowVisible: false,
              }}
            />
          </Stack>
        </ProvedorDeDispositivo>
      </ProvedorDeSessao>
    </SafeAreaProvider>
  );
}
