"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  Check,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  LockOpen,
  RadioTower,
  RefreshCw,
  TriangleAlert,
  Wifi,
  WifiOff,
} from "lucide-react";
import { trocarWifi } from "@/app/(painel)/dispositivos/acoes";
import { Botao, Cartao, Selo, cn } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/client";

export type RedeWifi = {
  ssid: string;
  rssi: number;
  canal: number | null;
  seguranca: string;
};

/** De quanto em quanto tempo o painel pergunta se a lista chegou. */
const ESPERA_MS = 1500;
/** Depois disto, desiste de esperar. Varredura leva 2 a 4 segundos. */
const LIMITE_MS = 30000;

/**
 * Barras de sinal a partir do dBm.
 *
 * A escala não é linear e nem intuitiva: -30 é excelente e -90 é inútil, com o
 * ponto de "vai funcionar mas vai doer" perto de -75. Estes cortes são os que a
 * própria placa usa no portal de configuração — manter os dois iguais evita que
 * a mesma rede pareça boa aqui e ruim lá.
 */
function barras(rssi: number) {
  if (rssi >= -55) return 4;
  if (rssi >= -67) return 3;
  if (rssi >= -78) return 2;
  return 1;
}

function qualidade(rssi: number) {
  const n = barras(rssi);
  return ["muito fraco", "fraco", "bom", "excelente"][n - 1];
}

function BarrasDeSinal({ rssi }: { rssi: number }) {
  const n = barras(rssi);
  return (
    <span className="flex items-end gap-[2px]" title={`${rssi} dBm, ${qualidade(rssi)}`}>
      {[1, 2, 3, 4].map((i) => (
        <span
          key={i}
          style={{ height: 4 + i * 3 }}
          className={cn(
            "w-[3px] rounded-sm",
            i <= n ? "bg-[var(--acento)]" : "bg-[var(--borda)]",
          )}
        />
      ))}
    </span>
  );
}

function BotaoConectar() {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante="primario" disabled={pending}>
      {pending ? <Loader2 size={15} className="animate-spin" /> : <Wifi size={15} />}
      {pending ? "Gravando..." : "Conectar"}
    </Botao>
  );
}

export default function RedesWifi({
  dispositivoId,
  nome,
  online,
  redeAtual,
  redesIniciais,
  escaneadoEm,
}: {
  dispositivoId: string;
  nome: string;
  online: boolean;
  redeAtual: string | null;
  redesIniciais: RedeWifi[];
  escaneadoEm: string | null;
}) {
  const [redes, setRedes] = useState(redesIniciais);
  const [ultimaVarredura, setUltimaVarredura] = useState(escaneadoEm);
  const [procurando, setProcurando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [escolhida, setEscolhida] = useState<RedeWifi | null>(null);
  const [manual, setManual] = useState(false);
  const [verSenha, setVerSenha] = useState(false);

  const [estado, acao] = useActionState(trocarWifi, {});

  // O instante do pedido fica em ref porque o laço de espera lê a cada volta:
  // em estado, cada leitura precisaria estar na lista de dependências e o
  // efeito se remontaria sozinho no meio da espera.
  const pedidoEm = useRef<string | null>(null);
  const comecouEm = useRef(0);

  const buscarLista = useCallback(async () => {
    const supabase = criarClienteNavegador();

    const [{ data: aparelho }, { data: achadas }] = await Promise.all([
      supabase
        .from("devices")
        .select("wifi_escaneado_em")
        .eq("id", dispositivoId)
        .single(),
      supabase
        .from("wifi_redes")
        .select("ssid, rssi, canal, seguranca")
        .eq("device_id", dispositivoId)
        .order("rssi", { ascending: false })
        .returns<RedeWifi[]>(),
    ]);

    const chegou = aparelho?.wifi_escaneado_em ?? null;
    // A lista só vale se for MAIS NOVA que o pedido. Sem essa comparação, o
    // primeiro laço já encontraria a varredura anterior e a tela mostraria uma
    // lista velha parecendo instantânea.
    if (!chegou || (pedidoEm.current && chegou <= pedidoEm.current)) return false;

    setRedes(achadas ?? []);
    setUltimaVarredura(chegou);
    return true;
  }, [dispositivoId]);

  // Enquanto procura, pergunta ao banco de tempos em tempos. Não é Realtime
  // porque o Realtime não entrega neste projeto: as linhas entram e o canal
  // não avisa. Está no AGENTS.md, e já custou horas de diagnóstico.
  useEffect(() => {
    if (!procurando) return;

    const relogio = setInterval(async () => {
      if (Date.now() - comecouEm.current > LIMITE_MS) {
        setProcurando(false);
        setErro(
          "A placa não respondeu em 30 segundos. Ela recebeu o pedido mas não devolveu a lista — vale conferir o monitor serial.",
        );
        return;
      }
      if (await buscarLista()) setProcurando(false);
    }, ESPERA_MS);

    return () => clearInterval(relogio);
  }, [procurando, buscarLista]);

  async function procurar() {
    setErro(null);
    setEscolhida(null);
    comecouEm.current = Date.now();

    const resposta = await fetch("/api/wifi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dispositivo: dispositivoId }),
    });
    const corpo = await resposta.json();

    if (!resposta.ok) {
      setErro(corpo.erro ?? "não consegui pedir a varredura");
      return;
    }

    pedidoEm.current = corpo.pedidoEm ?? null;
    setProcurando(true);
  }

  const aberta = escolhida?.seguranca === "aberta";

  return (
    <div className="space-y-4">
      {/* ------------------------------------------------------------ topo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <RadioTower size={16} className="shrink-0 text-[var(--acento)]" />
          <span>
            Redes que <span className="font-medium">{nome}</span> enxerga
          </span>
        </div>

        <Botao onClick={procurar} disabled={!online || procurando}>
          {procurando ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <RefreshCw size={15} />
          )}
          {procurando ? "Procurando..." : redes.length > 0 ? "Procurar de novo" : "Procurar redes"}
        </Botao>
      </div>

      {!online && (
        <Cartao className="space-y-3 text-sm">
          <p className="flex items-start gap-2 text-[var(--texto-fraco)]">
            <WifiOff size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              {nome} está offline, então esta tela não tem como pedir nada a ela. A lista só
              pode vir da própria placa: o que este computador enxerga não é o que ela enxerga,
              e oferecer uma rede fora do alcance dela deixaria o aparelho sem caminho de
              volta.
            </span>
          </p>

          {/*
            O caso mais comum de "offline" é justamente este: a rede mudou e a
            placa ficou para trás. Dizer só "está offline" seria abandonar a
            pessoa exatamente no problema que ela veio resolver.
          */}
          <div className="rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] p-3">
            <p className="mb-2 flex items-center gap-2 font-medium">
              <RadioTower size={14} className="shrink-0 text-[var(--acento)]" />
              Trocou o roteador antes de trocar aqui?
            </p>
            <p className="mb-3 text-[13px] text-[var(--texto-fraco)]">
              A placa procura a rede antiga por 30 segundos e, ao não achar, abre um Wi-Fi
              próprio. É a saída para este caso, e ela funciona sem cabo e sem este painel.
            </p>
            <ol className="space-y-1.5 text-[13px] text-[var(--texto-fraco)]">
              {[
                // O sufixo sai dos dois últimos octetos do MAC da placa, e o
                // painel não tem esse número guardado. Dizer o prefixo é o que
                // dá para afirmar com certeza — e basta, porque a lista do
                // celular vai ter uma rede só começando assim. Chutar os quatro
                // dígitos mandaria você procurar uma rede que não existe.
                <>
                  No celular, procure a rede que começa com{" "}
                  <code className="rounded bg-[var(--superficie)] px-1 py-0.5 font-mono text-[12px] text-[var(--texto)]">
                    luz-esp32-
                  </code>{" "}
                  e entre nela com a senha{" "}
                  <code className="rounded bg-[var(--superficie)] px-1 py-0.5 font-mono text-[12px] text-[var(--texto)]">
                    configurar
                  </code>
                </>,
                <>A página abre sozinha; se não abrir, vá em http://192.168.4.1</>,
                <>Escolha a rede — a lista é a que a placa varreu — e digite a senha</>,
                <>Ela reinicia e volta a aparecer aqui em uns 20 segundos</>,
              ].map((passo, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-[1px] grid size-4 shrink-0 place-items-center rounded-full bg-[var(--superficie)] text-[10px] font-semibold tabular-nums">
                    {i + 1}
                  </span>
                  <span>{passo}</span>
                </li>
              ))}
            </ol>
          </div>
        </Cartao>
      )}

      {erro && (
        <Cartao className="flex items-start gap-2 border-[var(--perigo)] text-sm">
          <TriangleAlert size={15} className="mt-0.5 shrink-0 text-[var(--perigo)]" />
          <span>{erro}</span>
        </Cartao>
      )}

      {procurando && (
        <Cartao className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Loader2 size={15} className="mt-0.5 shrink-0 animate-spin text-[var(--acento)]" />
          <span>
            A placa está varrendo os canais. Leva de dois a quatro segundos, e durante esse
            tempo o rádio dela fica ocupado — se o painel piscar &ldquo;offline&rdquo; por um
            instante, é isso.
          </span>
        </Cartao>
      )}

      {/* ----------------------------------------------------------- lista */}
      {redes.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[var(--borda)]">
          {redes.map((r, i) => {
            const atual = r.ssid === redeAtual;
            const marcada = escolhida?.ssid === r.ssid;
            return (
              <button
                key={`${r.ssid}-${i}`}
                type="button"
                onClick={() => {
                  setManual(false);
                  setEscolhida(marcada ? null : r);
                }}
                aria-pressed={marcada}
                className={cn(
                  "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors",
                  i > 0 && "border-t border-[var(--borda)]",
                  marcada
                    ? "bg-[color-mix(in_srgb,var(--acento)_10%,transparent)]"
                    : "hover:bg-[var(--superficie-2)]",
                )}
              >
                <BarrasDeSinal rssi={r.rssi} />

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{r.ssid}</span>
                    {atual && (
                      <Selo cor="aceso">
                        <Check size={11} />
                        conectada
                      </Selo>
                    )}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--texto-fraco)]">
                    <span className="flex items-center gap-1">
                      {r.seguranca === "aberta" ? (
                        <LockOpen size={10} className="text-[var(--perigo)]" />
                      ) : (
                        <Lock size={10} />
                      )}
                      {r.seguranca}
                    </span>
                    <span className="tabular-nums">{r.rssi} dBm</span>
                    <span>{qualidade(r.rssi)}</span>
                    {r.canal != null && <span>canal {r.canal}</span>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {redes.length > 0 && ultimaVarredura && (
        <p className="text-xs text-[var(--texto-fraco)]">
          {redes.length} {redes.length === 1 ? "rede encontrada" : "redes encontradas"} às{" "}
          {new Date(ultimaVarredura).toLocaleTimeString("pt-BR")}. A lista é do ponto de vista
          da placa, não deste computador.
        </p>
      )}

      {/* --------------------------------------------------- rede escondida */}
      <button
        type="button"
        onClick={() => {
          setEscolhida(null);
          setManual((v) => !v);
        }}
        className="text-xs text-[var(--texto-fraco)] underline underline-offset-4 hover:text-[var(--texto)]"
      >
        {manual ? "Escolher da lista" : "Minha rede não aparece (rede oculta)"}
      </button>

      {/* ------------------------------------------------------- o formulário */}
      {(escolhida || manual) && (
        <Cartao className="space-y-4">
          <form action={acao} className="space-y-4">
            <input type="hidden" name="dispositivo" value={dispositivoId} />

            {manual ? (
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Nome da rede</span>
                <input
                  name="ssid"
                  required
                  autoComplete="off"
                  placeholder="exatamente como está no roteador"
                  className="w-full rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] px-3 py-2 text-sm outline-none focus:border-[var(--acento)]"
                />
                <span className="mt-1.5 block text-xs text-[var(--texto-fraco)]">
                  Maiúsculas e minúsculas contam, e espaço no fim também. Uma letra diferente
                  e a placa não acha a rede.
                </span>
              </label>
            ) : (
              <>
                <input type="hidden" name="ssid" value={escolhida!.ssid} />
                <div className="flex items-center gap-2 text-sm">
                  <Wifi size={15} className="shrink-0 text-[var(--acento)]" />
                  Conectar em <span className="font-medium">{escolhida!.ssid}</span>
                </div>
              </>
            )}

            {!aberta && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Senha da rede</span>
                <span className="relative block">
                  <input
                    name="senha"
                    type={verSenha ? "text" : "password"}
                    autoComplete="off"
                    placeholder="senha do Wi-Fi"
                    className="w-full rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] px-3 py-2 pr-10 text-sm outline-none focus:border-[var(--acento)]"
                  />
                  <button
                    type="button"
                    onClick={() => setVerSenha((v) => !v)}
                    aria-label={verSenha ? "Esconder a senha" : "Mostrar a senha"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--texto-fraco)] hover:text-[var(--texto)]"
                  >
                    {verSenha ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </span>
              </label>
            )}

            {aberta && (
              <p className="flex items-start gap-2 text-xs text-[var(--texto-fraco)]">
                <LockOpen size={13} className="mt-0.5 shrink-0 text-[var(--perigo)]" />
                Rede aberta, sem senha. Qualquer pessoa ao alcance vê o que trafega nela — e o
                que trafega aqui inclui os comandos dos seus aparelhos.
              </p>
            )}

            <BotaoConectar />
          </form>

          {estado.erro && (
            <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
              <TriangleAlert size={15} className="mt-0.5 shrink-0" />
              {estado.erro}
            </p>
          )}
          {estado.ok && (
            <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
              <Check size={15} className="mt-0.5 shrink-0" />
              {estado.ok}
            </p>
          )}

          <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-3 text-xs text-[var(--texto-fraco)]">
            <Info size={13} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              A placa grava na memória interna e reinicia — uns 20 segundos. Se a senha
              estiver errada ela não fica perdida: tenta, falha e volta sozinha para a última
              rede que funcionou, e você tenta de novo aqui.
            </span>
          </p>
        </Cartao>
      )}
    </div>
  );
}
