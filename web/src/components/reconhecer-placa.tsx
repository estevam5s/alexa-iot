"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Cable,
  Check,
  Cpu,
  Info,
  RefreshCw,
  TriangleAlert,
  Usb,
  Wifi,
} from "lucide-react";
import { Botao, Cartao, Selo, cn } from "@/components/ui";
import { Comando } from "@/components/montagem";
import {
  comandosPara,
  identificar,
  porQueNaoTemWebSerial,
  temWebSerial,
  type PortaEncontrada,
  type Reconhecimento,
} from "@/lib/placas";
import { ROTULO_SUPORTE } from "@/lib/plataformas";

/**
 * Reconhecer a placa espetada no computador, e as redes que ele já conhece.
 *
 * Duas realidades diferentes convivem aqui, e a diferença não é escondida:
 *
 * **No aplicativo de computador** o Rust lista as portas e os nomes de rede sem
 * pedir nada. É instantâneo e atualiza sozinho: espetar o cabo faz a placa
 * aparecer em até dois segundos.
 *
 * **No navegador** a Web Serial exige que a pessoa escolha a porta num diálogo,
 * uma vez. Isso não é limitação a contornar — sem esse passo, qualquer página
 * aberta saberia o que está espetado na USB de quem a abriu.
 *
 * O que nenhum dos dois faz é ler senha de Wi-Fi. O sistema guarda as senhas no
 * chaveiro e existe comando para tirá-las de lá; nenhum é usado. O que aparece
 * é o *nome* das redes, que é o que faltava para não errar o SSID na hora de
 * digitar — a senha continua indo pelas mãos do usuário, e é ela que o
 * formulário de configuração pede logo abaixo.
 */

type Ponte = {
  listarPortas: () => Promise<PortaEncontrada[]>;
  listarRedes: () => Promise<string[]>;
  redeAtual: () => Promise<string | null>;
};

type PortaVista = PortaEncontrada & { id: string; leitura: Reconhecimento };

const INTERVALO_MS = 2000;

function comId(p: PortaEncontrada, i: number): PortaVista {
  return { ...p, id: p.caminho ?? `porta-${i}`, leitura: identificar(p) };
}

export default function ReconhecerPlaca({
  ponte,
  aoEscolherRede,
}: {
  /** Presente só no aplicativo de computador. */
  ponte?: Ponte | null;
  /** Chamado quando a pessoa clica numa rede, para preencher o formulário. */
  aoEscolherRede?: (ssid: string) => void;
}) {
  const [portas, setPortas] = useState<PortaVista[]>([]);
  const [redes, setRedes] = useState<string[]>([]);
  const [rede, setRede] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [procurando, setProcurando] = useState(false);
  const [jaProcurou, setJaProcurou] = useState(false);
  const montado = useRef(true);

  const nativo = Boolean(ponte);

  // A primeira porta cujo VID identifica a placa em si, e não só o conversor
  // USB. Um CH340 não diz o que tem embaixo dele; um VID da Arduino diz. Quando
  // dá para saber, os comandos de gravação abaixo passam a ser os dessa placa.
  const reconhecida = portas.find((p) => p.leitura.serve && p.leitura.plataforma)?.leitura
    .plataforma;

  const varrer = useCallback(async () => {
    if (!ponte) return;
    try {
      const [ps, rs, atual] = await Promise.all([
        ponte.listarPortas(),
        ponte.listarRedes(),
        ponte.redeAtual(),
      ]);
      if (!montado.current) return;
      setPortas(ps.map(comId));
      // A rede em que o computador está agora vai para o topo: na prática é
      // para ela que a placa vai, e procurar numa lista de vinte nomes salvos
      // desde a faculdade é pior que ler o primeiro.
      setRedes(atual ? [atual, ...rs.filter((r) => r !== atual)] : rs);
      setRede(atual);
      setErro(null);
    } catch (e) {
      if (montado.current) setErro(e instanceof Error ? e.message : String(e));
    } finally {
      if (montado.current) setJaProcurou(true);
    }
  }, [ponte]);

  useEffect(() => {
    montado.current = true;
    if (!ponte) return;

    void varrer();
    const t = setInterval(() => void varrer(), INTERVALO_MS);
    return () => {
      montado.current = false;
      clearInterval(t);
    };
  }, [ponte, varrer]);

  /** Caminho do navegador: um diálogo, uma vez, por escolha da pessoa. */
  async function pedirPortaNoNavegador() {
    setErro(null);
    setProcurando(true);
    try {
      const serial = (navigator as Navigator & { serial: SerialComoUsamos }).serial;
      const porta = await serial.requestPort();
      const info = porta.getInfo();
      const achada: PortaEncontrada = {
        vid: info.usbVendorId,
        pid: info.usbProductId,
      };
      setPortas([comId(achada, 0)]);
      setJaProcurou(true);
    } catch (e) {
      // Fechar o diálogo sem escolher joga NotFoundError. Não é erro: é
      // desistência, e tratar como falha assustaria à toa.
      const nome = e instanceof Error ? e.name : "";
      if (nome !== "NotFoundError") {
        setErro(e instanceof Error ? e.message : String(e));
      }
      setJaProcurou(true);
    } finally {
      setProcurando(false);
    }
  }

  const semWebSerial = !nativo && !temWebSerial();

  return (
    <Cartao className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-medium">
            <Usb size={17} className="text-[var(--acento)]" />
            Placa conectada neste computador
          </h3>
          <p className="mt-1 text-sm text-[var(--texto-fraco)]">
            {nativo
              ? "A lista se atualiza sozinha: espetar o cabo faz a placa aparecer em até dois segundos."
              : "O navegador só mostra a porta que você escolher. É uma vez, e é o que impede qualquer página de ler sua USB."}
          </p>
        </div>

        {nativo ? (
          <Botao variante="neutro" onClick={() => void varrer()}>
            <RefreshCw size={14} />
            Procurar agora
          </Botao>
        ) : (
          <Botao variante="primario" onClick={() => void pedirPortaNoNavegador()} disabled={semWebSerial || procurando}>
            <Cable size={14} />
            {procurando ? "Escolhendo..." : "Reconhecer a placa"}
          </Botao>
        )}
      </div>

      {semWebSerial && (
        <p className="flex items-start gap-2 rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] p-3 text-xs leading-relaxed">
          <TriangleAlert size={14} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>{porQueNaoTemWebSerial()}</span>
        </p>
      )}

      {erro && (
        <p className="flex items-start gap-2 text-xs text-[var(--perigo)]">
          <TriangleAlert size={14} className="mt-0.5 shrink-0" />
          {erro}
        </p>
      )}

      {portas.length > 0 ? (
        <ul className="space-y-2">
          {portas.map((p) => (
            <li
              key={p.id}
              className="rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Cpu size={15} className="shrink-0 text-[var(--acento)]" />
                <span className="font-medium">{p.leitura.titulo}</span>
                {p.caminho && (
                  <code className="rounded bg-[var(--superficie)] px-1.5 py-0.5 font-mono text-xs">
                    {p.caminho}
                  </code>
                )}
                <Selo cor={p.leitura.serve ? "aceso" : "neutro"}>
                  {p.leitura.serve ? <Check size={11} /> : null}
                  {p.leitura.serve ? "dá para gravar" : "não serve aqui"}
                </Selo>
              </div>

              <p className="mt-1.5 text-xs text-[var(--texto-fraco)]">{p.leitura.detalhe}</p>

              {p.leitura.plataforma && (
                <p className="mt-1 text-xs text-[var(--texto-fraco)]">
                  {p.leitura.plataforma.mcu} · {p.leitura.plataforma.ramKb} KB de RAM ·{" "}
                  {ROTULO_SUPORTE[p.leitura.plataforma.suporte]}
                </p>
              )}

              {p.leitura.conversor?.observacao && (
                <p className="mt-1 text-xs text-[var(--texto-fraco)]">
                  {p.leitura.conversor.observacao}
                </p>
              )}

              {p.leitura.conversor?.driver && (
                <p className="mt-1 text-xs text-[var(--texto-fraco)]">
                  Driver: {p.leitura.conversor.driver}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        jaProcurou && (
          <p className="text-sm text-[var(--texto-fraco)]">
            Nenhuma placa reconhecida. Confira se o cabo é de dados: cabo só de carga não tem os
            fios de dados e a placa nem aparece na lista.
          </p>
        )
      )}

      {portas.some((p) => p.leitura.serve) && (
        <div className="space-y-2 border-t border-[var(--borda)] pt-4">
          <p className="text-sm font-medium">
            Gravar o firmware
            {reconhecida ? ` — ${reconhecida.nome}` : null}
          </p>
          <p className="text-xs text-[var(--texto-fraco)]">
            A gravação sai do terminal, no repositório. Com duas placas ligadas, o script se
            recusa a adivinhar qual é — aí passe a porta na frente do comando:{" "}
            <code className="rounded bg-[var(--superficie-2)] px-1 py-0.5 font-mono">
              PORTA={portas.find((p) => p.caminho)?.caminho ?? "/dev/cu.usbserial-110"}
            </code>
            .
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {comandosPara(reconhecida?.slug).map((c) => (
              <div key={c.comando} className="space-y-1">
                <p className="text-xs text-[var(--texto-fraco)]">{c.rotulo}</p>
                <Comando>{c.comando}</Comando>
              </div>
            ))}
          </div>

          {/* O aviso do OTA era incondicional, e num UNO R4 ele mandaria a
              pessoa gastar dois minutos num timeout: quem recebe o espota.py do
              outro lado é o ArduinoOTA, que é do core do ESP. */}
          {reconhecida && !reconhecida.ota ? (
            <p className="text-xs text-[var(--texto-fraco)]">
              Esta placa grava só por cabo. {reconhecida.limite}
            </p>
          ) : (
            <p className="text-xs text-[var(--texto-fraco)]">
              Depois da primeira gravação por cabo, o resto vai pela rede: acrescente{" "}
              <code className="rounded bg-[var(--superficie-2)] px-1 py-0.5 font-mono">
                ota &lt;ip&gt;
              </code>{" "}
              ao comando e o cabo sai de cena.
            </p>
          )}
        </div>
      )}

      {nativo && (
        <div className="space-y-2 border-t border-[var(--borda)] pt-4">
          <h4 className="flex items-center gap-2 text-sm font-medium">
            <Wifi size={15} className="text-[var(--acento)]" />
            Redes que este computador conhece
          </h4>
          <p className="text-xs text-[var(--texto-fraco)]">
            Só os nomes. A senha fica no chaveiro do sistema e não é lida daqui — clique numa
            rede para preencher o SSID no formulário e digite a senha você.
          </p>

          {redes.length === 0 ? (
            <p className="text-sm text-[var(--texto-fraco)]">
              {jaProcurou
                ? "Nenhuma rede salva encontrada. Em Linux isso depende do NetworkManager."
                : "Lendo..."}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {redes.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => aoEscolherRede?.(r)}
                  disabled={!aoEscolherRede}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition",
                    r === rede
                      ? "border-[var(--acento)] text-[var(--acento)]"
                      : "border-[var(--borda)] text-[var(--texto-fraco)]",
                    aoEscolherRede && "hover:border-[var(--acento)] hover:text-[var(--texto)]",
                  )}
                  title={r === rede ? "É a rede em que este computador está agora" : undefined}
                >
                  {r}
                  {r === rede && " · agora"}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {!nativo && (
        <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-4 text-xs text-[var(--texto-fraco)]">
          <Info size={14} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            As redes salvas no computador só aparecem no aplicativo de computador. Um site não
            tem como listá-las, e um que conseguisse seria um problema, não um recurso.
          </span>
        </p>
      )}
    </Cartao>
  );
}

/**
 * O pedaço da Web Serial que este componente usa.
 *
 * O TypeScript do projeto não carrega as tipagens de DOM experimentais, e puxar
 * o pacote inteiro por dois campos não se paga.
 */
type SerialComoUsamos = {
  requestPort: () => Promise<{
    getInfo: () => { usbVendorId?: number; usbProductId?: number };
  }>;
};
