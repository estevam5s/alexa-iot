import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "./supabase";
import { useSessao } from "./sessao";
import type { Dispositivo, Efeito, Telemetria } from "@/lib/tipos";

/**
 * Aparelhos, efeitos e telemetria, para a janela inteira.
 *
 * Um provedor único, pela mesma razão que levou o aplicativo de celular a ter
 * um: cada tela criando o próprio canal de tempo real com o mesmo nome faz o
 * Supabase reaproveitar o canal existente, e registrar callbacks depois do
 * subscribe é proibido. Aqui isso seria pior, porque numa janela de computador
 * várias telas ficam montadas ao mesmo tempo.
 *
 * O aparelho em foco é global e persistido: quem abre o aplicativo para olhar a
 * cafeteira não quer cair na fita toda vez.
 */

const CHAVE_ESCOLHIDO = "alexaiot:dispositivo";

type Contexto = {
  dispositivo: Dispositivo | null;
  dispositivos: Dispositivo[];
  selecionar: (id: string) => void;
  efeitos: Efeito[];
  ultimaLeitura: Telemetria | null;
  carregando: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
};

const DadosContexto = createContext<Contexto>({
  dispositivo: null,
  dispositivos: [],
  selecionar: () => {},
  efeitos: [],
  ultimaLeitura: null,
  carregando: true,
  erro: null,
  recarregar: async () => {},
});

export function ProvedorDeDados({ children }: { children: ReactNode }) {
  const { sessao } = useSessao();
  const [dispositivos, setDispositivos] = useState<Dispositivo[]>([]);
  const [escolhido, setEscolhido] = useState<string | null>(
    () => localStorage.getItem(CHAVE_ESCOLHIDO),
  );
  const [efeitos, setEfeitos] = useState<Efeito[]>([]);
  const [ultimaLeitura, setUltimaLeitura] = useState<Telemetria | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const dispositivo = useMemo(
    () => dispositivos.find((d) => d.id === escolhido) ?? dispositivos[0] ?? null,
    [dispositivos, escolhido],
  );

  // O canal de tempo real lê o foco atual sem se refazer a cada troca.
  const focoRef = useRef<string | null>(null);
  focoRef.current = dispositivo?.id ?? null;

  const selecionar = useCallback((id: string) => {
    setEscolhido(id);
    localStorage.setItem(CHAVE_ESCOLHIDO, id);
  }, []);

  const carregar = useCallback(async () => {
    if (!sessao) {
      setDispositivos([]);
      setCarregando(false);
      return;
    }

    setErro(null);
    try {
      // Marca como offline quem parou de dar sinal, senão a janela abre
      // mostrando "online" para uma placa desligada há horas.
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
   * Uma assinatura para a conta inteira, sem filtrar por id.
   *
   * Filtrar refaria o canal a cada troca de foco, e o aparelho de fora pararia
   * de atualizar — o que na janela do computador é visível, porque o seletor
   * mostra o estado dos dois ao mesmo tempo. A RLS já limita as linhas.
   */
  useEffect(() => {
    if (!sessao) return;

    const canal = supabase
      .channel("desktop:dispositivos")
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
        { event: "INSERT", schema: "public", table: "devices" },
        () => void carregar(),
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "devices" },
        ({ old: linha }) => {
          const id = (linha as { id?: string }).id;
          if (id) setDispositivos((lista) => lista.filter((d) => d.id !== id));
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "telemetry" },
        ({ new: linha }) => {
          const leitura = linha as Telemetria;
          if (leitura.device_id === focoRef.current) setUltimaLeitura(leitura);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
    // `carregar` muda junto com o aparelho escolhido; refazer o canal por causa
    // disso desperdiçaria a conexão, então ele fica de fora das dependências.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessao]);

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
    }),
    [dispositivo, dispositivos, selecionar, efeitos, ultimaLeitura, carregando, erro, carregar],
  );

  return <DadosContexto.Provider value={valor}>{children}</DadosContexto.Provider>;
}

export function useDados() {
  return useContext(DadosContexto);
}
