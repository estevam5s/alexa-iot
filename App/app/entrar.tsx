import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { Link, useRouter } from "expo-router";
import { AlertCircle, LogIn } from "lucide-react-native";
import { Marca } from "../components/marca";
import { supabase } from "../lib/supabase";
import { espaco, useTema } from "../lib/tema";
import { Botao, Campo, Texto } from "../components/ui";

function traduzir(mensagem: string) {
  const mapa: Record<string, string> = {
    "Invalid login credentials": "E-mail ou senha incorretos.",
    "Email not confirmed": "Confirme o e-mail antes de entrar.",
  };
  return mapa[mensagem] ?? mensagem;
}

export default function Entrar() {
  const { cores } = useTema();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    if (!email.trim() || !senha) {
      setErro("Preencha e-mail e senha.");
      return;
    }
    setEnviando(true);
    setErro(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });

    setEnviando(false);
    if (error) setErro(traduzir(error.message));
    else router.replace("/(tabs)/painel");
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: cores.fundo }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: espaco.xl }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: "center", marginBottom: espaco.xxl }}>
          <Marca tamanho={76} />
          <Texto tamanho={22} peso="600" style={{ marginTop: espaco.md }}>
            Alexa
            <Texto tamanho={22} peso="600" cor={cores.acento}>
              IoT
            </Texto>
          </Texto>
          <Texto fraco tamanho={14} style={{ marginTop: 4 }}>
            Sua fita de LED, onde você estiver.
          </Texto>
        </View>

        <Campo
          rotulo="E-mail"
          value={email}
          onChangeText={setEmail}
          placeholder="voce@exemplo.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          inputMode="email"
        />
        <Campo
          rotulo="Senha"
          value={senha}
          onChangeText={setSenha}
          placeholder="Sua senha"
          secureTextEntry
          autoComplete="current-password"
          onSubmitEditing={entrar}
          returnKeyType="go"
        />

        {erro && (
          <View
            style={{
              flexDirection: "row",
              gap: espaco.sm,
              alignItems: "flex-start",
              marginBottom: espaco.md,
            }}
          >
            <AlertCircle size={16} color={cores.perigo} style={{ marginTop: 2 }} />
            <Texto cor={cores.perigo} tamanho={14} style={{ flex: 1 }}>
              {erro}
            </Texto>
          </View>
        )}

        <Botao variante="primario" onPress={entrar} carregando={enviando}>
          <LogIn size={16} color={cores.fundo} />
          Entrar
        </Botao>

        <View style={{ flexDirection: "row", justifyContent: "center", marginTop: espaco.xl, gap: 5 }}>
          <Texto fraco tamanho={14}>
            Ainda não tem conta?
          </Texto>
          <Link href="/cadastrar" asChild>
            <Pressable>
              <Texto tamanho={14} peso="600">
                Criar agora
              </Texto>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
