import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { chamarApi, supabase } from "./supabase";
import { useSessao } from "./sessao";
import type { Ajuste, Dispositivo, Efeito, Telemetria } from "./tipos";

/**
 * Estado dos dispositivos, compartilhado por todas as telas.
 *
 * Antes cada tela chamava o próprio hook, e todas criavam um canal Realtime com
 * o mesmo nome. O Supabase reaproveita o canal já existente, e registrar
 * callbacks depois do subscribe() é proibido: daí o erro "cannot add
 * postgres_changes callbacks after subscribe()".
 *
 * Um provedor único resolve o erro e, de quebra, evita cinco telas repetindo as
 * mesmas consultas ao abrir o app.
 *
 * A lista carrega todos os aparelhos, não só o primeiro. Com a cafeteira o
 * projeto deixou de ter um dispositivo só, e um `limit(1)` aqui fazia a segunda
 * placa simplesmente não existir para o app, mesmo aparecendo no painel.
 */

const CHAVE_ESCOLHIDO = "alexaiot:dispositivo";

type Contexto = {
  /** O aparelho em foco. As telas de controle operam sobre ele. */
  dispositivo: Dispositivo | null;
  /** Todos os aparelhos da conta, para o seletor. */
  dispositivos: Dispositivo[];
  selecionar: (id: string) => void;
  efeitos: Efeito[];
  ultimaLeitura: Telemetria | null;
  carregando: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
  comandar: (acao: string, ajuste?: Ajuste) => Promise<void>;
};

const DispositivoContexto = createContext<Contexto>({
  dispositivo: null,
  dispositivos: [],
  selecionar: () => {},
  efeitos: [],
  ultimaLeitura: null,
  carregando: true,
  erro: null,
  recarregar: async () => {},
  comandar: async () => {},
});

export function ProvedorDeDispositivo({ children }: { children: React.ReactNode }) {
  const { sessao } = useSessao();
  const [dispositivos, setDispositivos] = useState<Dispositivo[]>([]);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [efeitos, setEfeitos] = useState<Efeito[]>([]);
  const [ultimaLeitura, setUltimaLeitura] = useState<Telemetria | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const idRef = useRef<string | null>(null);

  const dispositivo = useMemo(
    () => dispositivos.find((d) => d.id === escolhido) ?? dispositivos[0] ?? null,
    [dispositivos, escolhido],
  );
  idRef.current = dispositivo?.id ?? null;

  // A escolha sobrevive ao fechamento do app: quem controla a cafeteira não
  // quer reabrir sempre na fita.
  useEffect(() => {
    AsyncStorage.getItem(CHAVE_ESCOLHIDO).then((v) => {
      if (v) setEscolhido(v);
    });
  }, []);

  const selecionar = useCallback((id: string) => {
    setEscolhido(id);
    AsyncStorage.setItem(CHAVE_ESCOLHIDO, id).catch(() => {
      // Preferência perdida não quebra nada: volta para o primeiro aparelho.
    });
  }, []);

  const carregar = useCallback(async () => {
    if (!sessao) {
      setDispositivos([]);
      setCarregando(false);
      return;
    }

    setErro(null);
    try {
      await supabase.rpc("marcar_offline", { p_minutos: 3 });

      const [{ data: devs, error: e1 }, { data: efs }] = await Promise.all([
        supabase.from("devices").select("*").order("criado_em"),
        supabase.from("effects").select("*").order("ordem"),
      ]);
      if (e1) throw e1;

      const lista = (devs as Dispositivo[]) ?? [];
      setDispositivos(lista);
      setEfeitos((efs as Efeito[]) ?? []);

      const alvo = lista.find((d) => d.id === escolhido) ?? lista[0];
      if (alvo) {
        const { data: t } = await supabase
          .from("telemetry")
          .select("*")
          .eq("device_id", alvo.id)
          .order("criado_em", { ascending: false })
          .limit(1);
        setUltimaLeitura((t?.[0] as Telemetria) ?? null);
      } else {
        setUltimaLeitura(null);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "falha ao carregar");
    } finally {
      setCarregando(false);
    }
  }, [sessao, escolhido]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  /**
   * Uma assinatura só para a conta inteira.
   *
   * O filtro por id ficaria errado com mais de um aparelho: trocar de foco
   * refaria o canal, e o aparelho de fora pararia de atualizar. Sem filtro, a
   * RLS já limita as linhas às do usuário.
   */
  useEffect(() => {
    if (!sessao) return;

    const canal = supabase
      .channel("dispositivos")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "devices" },
        ({ new: linha }) => {
          const atualizado = linha as Dispositivo;
          setDispositivos((lista) =>
            lista.map((d) => (d.id === atualizado.id ? atualizado : d)),
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "telemetry" },
        ({ new: linha }) => {
          const leitura = linha as Telemetria;
          // Telemetria do aparelho que não está em foco não interessa à tela.
          if (leitura.device_id === idRef.current) setUltimaLeitura(leitura);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [sessao]);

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
    const alvo = idRef.current;
    setDispositivos((lista) =>
      lista.map((d) =>
        d.id === alvo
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
      ),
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
      dispositivos,
      selecionar,
      efeitos,
      ultimaLeitura,
      carregando,
      erro,
      recarregar: carregar,
      comandar,
    }),
    [
      dispositivo,
      dispositivos,
      selecionar,
      efeitos,
      ultimaLeitura,
      carregando,
      erro,
      carregar,
      comandar,
    ],
  );

  return <DispositivoContexto.Provider value={valor}>{children}</DispositivoContexto.Provider>;
}

export function useDispositivo() {
  return useContext(DispositivoContexto);
}
