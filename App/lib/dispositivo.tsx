import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { chamarApi, supabase } from "./supabase";
import { useSessao } from "./sessao";
import type { Ajuste, Dispositivo, Efeito, Telemetria } from "./tipos";

/**
 * Estado do dispositivo, compartilhado por todas as telas.
 *
 * Antes cada tela chamava o próprio hook, e todas criavam um canal Realtime com
 * o mesmo nome. O Supabase reaproveita o canal já existente, e registrar
 * callbacks depois do subscribe() é proibido: daí o erro "cannot add
 * postgres_changes callbacks after subscribe()".
 *
 * Um provedor único resolve o erro e, de quebra, evita cinco telas repetindo as
 * mesmas consultas ao abrir o app.
 */

type Contexto = {
  dispositivo: Dispositivo | null;
  efeitos: Efeito[];
  ultimaLeitura: Telemetria | null;
  carregando: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
  comandar: (acao: string, ajuste?: Ajuste) => Promise<void>;
};

const DispositivoContexto = createContext<Contexto>({
  dispositivo: null,
  efeitos: [],
  ultimaLeitura: null,
  carregando: true,
  erro: null,
  recarregar: async () => {},
  comandar: async () => {},
});

export function ProvedorDeDispositivo({ children }: { children: React.ReactNode }) {
  const { sessao } = useSessao();
  const [dispositivo, setDispositivo] = useState<Dispositivo | null>(null);
  const [efeitos, setEfeitos] = useState<Efeito[]>([]);
  const [ultimaLeitura, setUltimaLeitura] = useState<Telemetria | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const idRef = useRef<string | null>(null);

  const carregar = useCallback(async () => {
    if (!sessao) {
      setDispositivo(null);
      setCarregando(false);
      return;
    }

    setErro(null);
    try {
      await supabase.rpc("marcar_offline", { p_minutos: 3 });

      const [{ data: devs, error: e1 }, { data: efs }] = await Promise.all([
        supabase.from("devices").select("*").order("criado_em").limit(1),
        supabase.from("effects").select("*").order("ordem"),
      ]);
      if (e1) throw e1;

      const d = (devs?.[0] as Dispositivo) ?? null;
      setDispositivo(d);
      setEfeitos((efs as Efeito[]) ?? []);
      idRef.current = d?.id ?? null;

      if (d) {
        const { data: t } = await supabase
          .from("telemetry")
          .select("*")
          .eq("device_id", d.id)
          .order("criado_em", { ascending: false })
          .limit(1);
        setUltimaLeitura((t?.[0] as Telemetria) ?? null);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "falha ao carregar");
    } finally {
      setCarregando(false);
    }
  }, [sessao]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Uma assinatura só, criada depois que sabemos o id e desfeita ao sair.
  useEffect(() => {
    const id = dispositivo?.id;
    if (!id || !sessao) return;

    const canal = supabase
      .channel(`dispositivo:${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "devices", filter: `id=eq.${id}` },
        ({ new: linha }) => setDispositivo(linha as Dispositivo),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "telemetry", filter: `device_id=eq.${id}` },
        ({ new: linha }) => setUltimaLeitura(linha as Telemetria),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [dispositivo?.id, sessao]);

  // Voltando do segundo plano, o socket costuma ter caído: recarrega para não
  // mostrar um estado velho como se fosse atual.
  useEffect(() => {
    const inscricao = AppState.addEventListener("change", (estado) => {
      if (estado === "active") carregar();
    });
    return () => inscricao.remove();
  }, [carregar]);

  const comandar = useCallback(async (acao: string, ajuste?: Ajuste) => {
    if (!idRef.current) return;

    // Aplica na hora para o controle não parecer travado; o Realtime corrige se
    // o dispositivo responder outra coisa.
    setDispositivo((d) =>
      d
        ? {
            ...d,
            ligado:
              ajuste?.ligado ??
              (acao === "ligar" ? true : acao === "desligar" ? false : d.ligado),
            cor_hex: ajuste?.cor ?? d.cor_hex,
            brilho: ajuste?.brilho ?? d.brilho,
            efeito: ajuste?.efeito ?? d.efeito,
          }
        : d,
    );

    await chamarApi("/api/comando", {
      dispositivo_id: idRef.current,
      acao,
      ajuste,
      origem: "api",
      publicar_servidor: true,
    });
  }, []);

  const valor = useMemo<Contexto>(
    () => ({
      dispositivo,
      efeitos,
      ultimaLeitura,
      carregando,
      erro,
      recarregar: carregar,
      comandar,
    }),
    [dispositivo, efeitos, ultimaLeitura, carregando, erro, carregar, comandar],
  );

  return <DispositivoContexto.Provider value={valor}>{children}</DispositivoContexto.Provider>;
}

export function useDispositivo() {
  return useContext(DispositivoContexto);
}
