import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

/**
 * Sessão do usuário na janela.
 *
 * A sessão vive no armazenamento local da webview e é renovada sozinha. Ao
 * contrário do painel, aqui não há redirecionamento de servidor: a própria
 * janela decide entre mostrar a tela de entrada e o aplicativo.
 */

type Contexto = {
  sessao: Session | null;
  nome: string;
  email: string;
  carregando: boolean;
  entrar: (email: string, senha: string) => Promise<string | null>;
  sair: () => Promise<void>;
};

const SessaoContexto = createContext<Contexto>({
  sessao: null,
  nome: "",
  email: "",
  carregando: true,
  entrar: async () => null,
  sair: async () => {},
});

export function ProvedorDeSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [nome, setNome] = useState("");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setCarregando(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => {
      setSessao(nova);
      setCarregando(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  // O nome bonito mora em `profiles`; o e-mail já vem no token.
  useEffect(() => {
    if (!sessao) {
      setNome("");
      return;
    }
    let cancelado = false;
    supabase
      .from("profiles")
      .select("nome")
      .eq("id", sessao.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelado) return;
        setNome(data?.nome ?? sessao.user.email?.split("@")[0] ?? "você");
      });
    return () => {
      cancelado = true;
    };
  }, [sessao]);

  const entrar = useCallback(async (email: string, senha: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (!error) return null;
    // A mensagem do Supabase vem em inglês e é a mesma para e-mail e senha
    // errados, de propósito: dizer qual dos dois falhou entrega quais contas
    // existem.
    return error.message.toLowerCase().includes("invalid")
      ? "E-mail ou senha incorretos."
      : error.message;
  }, []);

  const sair = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const valor = useMemo<Contexto>(
    () => ({
      sessao,
      nome,
      email: sessao?.user.email ?? "",
      carregando,
      entrar,
      sair,
    }),
    [sessao, nome, carregando, entrar, sair],
  );

  return <SessaoContexto.Provider value={valor}>{children}</SessaoContexto.Provider>;
}

export function useSessao() {
  return useContext(SessaoContexto);
}
