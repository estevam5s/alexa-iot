import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { AlertCircle, CheckCircle2, UserPlus } from "lucide-react-native";
import { supabase } from "../lib/supabase";
import { espaco, useTema } from "../lib/tema";
import { Botao, Campo, Texto } from "../components/ui";

function regrasDaSenha(senha: string) {
  return [
    { ok: senha.length >= 8, texto: "8 caracteres ou mais" },
    { ok: /[a-z]/.test(senha) && /[A-Z]/.test(senha), texto: "maiúscula e minúscula" },
    { ok: /\d/.test(senha), texto: "pelo menos um número" },
  ];
}

export default function Cadastrar() {
  const { cores } = useTema();
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const regras = regrasDaSenha(senha);

  async function cadastrar() {
    setErro(null);
    setAviso(null);

    if (!nome.trim()) return setErro("Informe seu nome.");
    if (senha.length < 8) return setErro("Use uma senha de pelo menos 8 caracteres.");
    if (senha !== confirmacao) return setErro("As senhas não conferem.");

    setEnviando(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim() } },
    });
    setEnviando(false);

    if (error) {
      setErro(
        error.message === "User already registered"
          ? "Já existe uma conta com esse e-mail."
          : error.message,
      );
      return;
    }

    if (!data.session) {
      setAviso(`Conta criada. Confirme o e-mail enviado para ${email.trim()} e entre.`);
      return;
    }

    router.replace("/(tabs)/painel");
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
        <Texto tamanho={24} peso="600">
          Criar conta
        </Texto>
        <Texto fraco tamanho={14} style={{ marginTop: 4, marginBottom: espaco.xl }}>
          Leva menos de um minuto.
        </Texto>

        <Campo rotulo="Nome" value={nome} onChangeText={setNome} placeholder="Como te chamamos" />
        <Campo
          rotulo="E-mail"
          value={email}
          onChangeText={setEmail}
          placeholder="voce@exemplo.com"
          autoCapitalize="none"
          keyboardType="email-address"
          inputMode="email"
        />
        <Campo
          rotulo="Senha"
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          autoComplete="new-password"
        />

        {senha.length > 0 && (
          <View style={{ marginTop: -espaco.sm, marginBottom: espaco.lg, gap: 4 }}>
            {regras.map((r) => (
              <View key={r.texto} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={13} color={r.ok ? cores.aceso : cores.textoFraco} />
                <Texto tamanho={12} cor={r.ok ? cores.aceso : cores.textoFraco}>
                  {r.texto}
                </Texto>
              </View>
            ))}
          </View>
        )}

        <Campo
          rotulo="Confirmar senha"
          value={confirmacao}
          onChangeText={setConfirmacao}
          secureTextEntry
          autoComplete="new-password"
        />

        {erro && (
          <View style={{ flexDirection: "row", gap: espaco.sm, marginBottom: espaco.md }}>
            <AlertCircle size={16} color={cores.perigo} style={{ marginTop: 2 }} />
            <Texto cor={cores.perigo} tamanho={14} style={{ flex: 1 }}>
              {erro}
            </Texto>
          </View>
        )}
        {aviso && (
          <View style={{ flexDirection: "row", gap: espaco.sm, marginBottom: espaco.md }}>
            <CheckCircle2 size={16} color={cores.aceso} style={{ marginTop: 2 }} />
            <Texto cor={cores.aceso} tamanho={14} style={{ flex: 1 }}>
              {aviso}
            </Texto>
          </View>
        )}

        <Botao variante="primario" onPress={cadastrar} carregando={enviando}>
          <UserPlus size={16} color={cores.fundo} />
          Criar conta
        </Botao>

        <View style={{ flexDirection: "row", justifyContent: "center", marginTop: espaco.xl, gap: 5 }}>
          <Texto fraco tamanho={14}>
            Já tem conta?
          </Texto>
          <Link href="/entrar" asChild>
            <Pressable>
              <Texto tamanho={14} peso="600">
                Entrar
              </Texto>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
