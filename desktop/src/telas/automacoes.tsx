import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Keyboard, Loader2, RefreshCw, TriangleAlert, Usb } from "lucide-react";
import { Cartao, Selo } from "@/components/ui";
import CatalogoDigispark from "@/components/catalogo-digispark";

type Digispark = {
  presente: boolean;
  descricao: string | null;
  metodo: string;
};

/**
 * De quanto em quanto tempo perguntamos ao sistema.
 *
 * A janela do bootloader dura poucos segundos depois de plugar, então uma
 * sondagem lenta perderia justamente o momento que interessa. Dois segundos é o
 * que dá para ver a placa aparecer sem transformar isso em trabalho constante.
 */
const INTERVALO_MS = 2000;

export default function Automacoes() {
  const [estado, setEstado] = useState<Digispark | null>(null);
  const [gravador, setGravador] = useState<boolean | null>(null);
  const [procurando, setProcurando] = useState(true);

  const procurar = useCallback(async () => {
    try {
      const r = await invoke<Digispark>("detectar_digispark");
      setEstado(r);
    } catch {
      // O comando pode não existir numa versão antiga do executável: aí a tela
      // continua servindo o catálogo, que é a maior parte do valor dela.
      setEstado(null);
    } finally {
      setProcurando(false);
    }
  }, []);

  useEffect(() => {
    void procurar();
    const relogio = setInterval(() => void procurar(), INTERVALO_MS);
    return () => clearInterval(relogio);
  }, [procurar]);

  useEffect(() => {
    invoke<boolean>("tem_micronucleus")
      .then(setGravador)
      .catch(() => setGravador(null));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Keyboard size={22} className="text-[var(--acento)]" />
          Automações com Digispark
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--texto-fraco)]">
          O ESP32 deste projeto fala com a nuvem. O Digispark fala com a máquina em que está
          plugado. Aqui, diferente do painel no navegador, dá para saber quando ele aparece.
        </p>
      </div>

      <CatalogoDigispark
        detector={
          <Cartao className="space-y-3">
            <div className="flex items-center gap-3">
              {procurando && !estado ? (
                <Loader2 size={18} className="animate-spin text-[var(--texto-fraco)]" />
              ) : (
                <Usb
                  size={18}
                  className={
                    estado?.presente ? "text-[var(--aceso)]" : "text-[var(--texto-fraco)]"
                  }
                />
              )}

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {estado?.presente ? "Digispark pronto para gravar" : "Nenhum Digispark agora"}
                </p>
                <p className="text-sm text-[var(--texto-fraco)]">
                  {estado?.presente
                    ? (estado.descricao ?? "bootloader micronucleus")
                    : "Plugue a placa: ela aparece aqui pelos segundos em que o bootloader está no ar."}
                </p>
              </div>

              {estado?.presente && <Selo cor="aceso">detectado</Selo>}

              <button
                type="button"
                onClick={() => void procurar()}
                title="Procurar agora"
                className="rounded-md p-1.5 text-[var(--texto-fraco)] transition-colors hover:text-[var(--texto)]"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            <p className="text-xs text-[var(--texto-fraco)]">
              Consultado por <code>{estado?.metodo ?? "…"}</code> a cada 2 segundos. Não achar
              não quer dizer que a placa não está plugada: passada a janela do bootloader, o
              seu código assume e o aparelho some da lista. É o comportamento normal dele.
            </p>

            {gravador === false && (
              <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
                <TriangleAlert size={15} className="mt-0.5 shrink-0" />
                O <code>micronucleus</code> não foi encontrado no PATH. A IDE do Arduino traz
                o dele junto com o pacote da placa e grava sem problema; isto só afeta gravar
                pela linha de comando.
              </p>
            )}
          </Cartao>
        }
      />
    </div>
  );
}
