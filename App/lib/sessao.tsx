import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";

type Contexto = {
  sessao: Session | null;
  carregando: boolean;
  nome: string;
  sair: () => Promise<void>;
};

const SessaoContexto = createContext<Contexto>({
  sessao: null,
  carregando: true,
  nome: "",
  sair: async () => {},
});

export function ProvedorDeSessao({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setCarregando(false);
    });

    const { data: inscricao } = supabase.auth.onAuthStateChange((_evento, nova) => {
      setSessao(nova);
      setCarregando(false);
    });

    return () => inscricao.subscription.unsubscribe();
  }, []);

  const valor = useMemo<Contexto>(() => {
    const meta = sessao?.user?.user_metadata as { nome?: string } | undefined;
    return {
      sessao,
      carregando,
      nome: meta?.nome ?? sessao?.user?.email?.split("@")[0] ?? "",
      sair: async () => {
        await supabase.auth.signOut();
      },
    };
  }, [sessao, carregando]);

  return <SessaoContexto.Provider value={valor}>{children}</SessaoContexto.Provider>;
}

export function useSessao() {
  return useContext(SessaoContexto);
}
