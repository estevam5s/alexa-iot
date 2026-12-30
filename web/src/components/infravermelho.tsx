"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Loader2,
  Minus,
  Plus,
  Power,
  Radio,
  RefreshCw,
  ShieldOff,
} from "lucide-react";
import { Botao, Cartao, Selo, TituloSecao, Vazio, cn } from "@/components/ui";
import {
  CATEGORIA_AR,
  FICHA_SRW004,
  MODOS_AR,
  PASSOS_PREPARO,
  TEMP_MAX_AR,
  TEMP_MIN_AR,
  VENTOS_AR,
  type ComandoIr,
  type ControleIr,
  type EstadoAr,
  type RespostaEstadoIr,
  type RespostaTeclasIr,
  type TeclaIr,
} from "@/lib/infravermelho";

/**
 * O controle de infravermelho comprado pronto (SRW-004, da Tuya).
 *
 * A tela tem três estados que não se confundem: sem credenciais (o aparelho
 * ainda nem chegou, e ela vira um roteiro de preparo), com credenciais e erro
 * (mostra o que a Tuya disse), e funcionando.
 *
 * Os botões são pulsos, não estados, e não acendem depois do clique. O
 * infravermelho é de mão única: a Tuya confirma que o aparelho emitiu, não que
 * a TV obedeceu. Um botão que ficasse "ligado" estaria inventando.
 */

type Carga =
  | { fase: "carregando" }
  | { fase: "proibido" }
  | { fase: "erro"; erro: string }
  | { fase: "pronto"; dados: RespostaEstadoIr };

async function ler<T>(caminho: string): Promise<{ status: number; corpo: T & { erro?: string } }> {
  const r = await fetch(caminho, { cache: "no-store" });
  return { status: r.status, corpo: await r.json().catch(() => ({})) };
}

export default function ControleInfravermelho() {
  const [carga, setCarga] = useState<Carga>({ fase: "carregando" });

  const carregar = useCallback(async () => {
    setCarga({ fase: "carregando" });
    try {
      const { status, corpo } = await ler<RespostaEstadoIr>("/api/infravermelho");
      if (status === 403) setCarga({ fase: "proibido" });
      else if (status !== 200) setCarga({ fase: "erro", erro: corpo.erro ?? `HTTP ${status}` });
      else setCarga({ fase: "pronto", dados: corpo });
    } catch {
      setCarga({ fase: "erro", erro: "a requisição não completou" });
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const configurado = carga.fase === "pronto" && carga.dados.configurado;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Radio size={22} className="text-[var(--acento)]" />
            Infravermelho
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--texto-fraco)]">
            O {FICHA_SRW004.modelo} é um controle universal comprado pronto. Ele não roda o
            firmware deste projeto: o painel fala com a nuvem da Tuya, e ela fala com ele. Os
            controles que aparecem aqui são os que você criou no aplicativo Smart Life.
          </p>
        </div>
        {carga.fase !== "carregando" && carga.fase !== "proibido" && (
          <Botao onClick={() => void carregar()}>
            <RefreshCw size={15} />
            Atualizar
          </Botao>
        )}
      </div>

      {carga.fase === "carregando" && (
        <Cartao className="flex items-center gap-2 text-sm text-[var(--texto-fraco)]">
          <Loader2 size={16} className="animate-spin" />
          Perguntando à Tuya
        </Cartao>
      )}

      {carga.fase === "proibido" && (
        <Cartao>
          <Vazio
            icone={<ShieldOff size={32} strokeWidth={1.5} />}
            titulo="Esta página é de administrador"
            texto="O controle de infravermelho pertence a uma conta só, e as credenciais dele ficam no servidor. Só quem administra o sistema comanda."
          />
        </Cartao>
      )}

      {carga.fase === "erro" && (
        <Cartao className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{carga.erro}</span>
        </Cartao>
      )}

      {carga.fase === "pronto" && !carga.dados.configurado && (
        <Cartao className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Selo cor="alerta">aguardando o aparelho</Selo>
            <span className="text-sm font-medium">O painel ainda não tem as credenciais da Tuya</span>
          </div>
          <p className="text-sm text-[var(--texto-fraco)]">
            Faltam no servidor:{" "}
            {carga.dados.faltando.map((v, i) => (
              <span key={v}>
                {i > 0 && ", "}
                <code className="text-xs text-[var(--texto)]">{v}</code>
              </span>
            ))}
            . O roteiro abaixo é o caminho até elas. O código desta página nunca falou com um
            aparelho de verdade: ele foi escrito antes da compra.
          </p>
        </Cartao>
      )}

      {carga.fase === "pronto" && carga.dados.configurado && (
        <Controles aparelho={carga.dados.aparelho} controles={carga.dados.controles} />
      )}

      {carga.fase !== "proibido" && (
        <>
          {!configurado && (
            <section>
              <TituloSecao>Do aparelho na caixa ao primeiro comando</TituloSecao>
              <Cartao>
                <ol className="space-y-4">
                  {PASSOS_PREPARO.map((p, i) => (
                    <li key={p.titulo} className="flex gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--superficie-2)] text-xs font-semibold tabular-nums">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{p.titulo}</p>
                        <p className="mt-0.5 max-w-3xl text-sm text-[var(--texto-fraco)]">{p.texto}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Cartao>
            </section>
          )}

          <section>
            <TituloSecao>O aparelho</TituloSecao>
            <Cartao>
              <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                {(
                  [
                    ["Modelo", `${FICHA_SRW004.marca} ${FICHA_SRW004.modelo} (${FICHA_SRW004.fabricante})`],
                    ["Alimentação", FICHA_SRW004.alimentacao],
                    ["Wi-Fi", FICHA_SRW004.wifi],
                    ["Infravermelho", `${FICHA_SRW004.portadora}, ${FICHA_SRW004.cobertura}`],
                    ["Rádio 433 MHz", "Não tem. Controle de portão e de ventilador por rádio fica de fora"],
                    ["Aprende códigos", "Sim, pelo modo DIY do aplicativo"],
                  ] as const
                ).map(([rotulo, valor]) => (
                  <div key={rotulo}>
                    <dt className="text-xs text-[var(--texto-fraco)]">{rotulo}</dt>
                    <dd className="mt-0.5">{valor}</dd>
                  </div>
                ))}
              </dl>
            </Cartao>
          </section>
        </>
      )}
    </div>
  );
}

function Controles({
  aparelho,
  controles,
}: {
  aparelho: { nome: string; online: boolean };
  controles: ControleIr[];
}) {
  const [aberto, setAberto] = useState<string | null>(controles[0]?.id ?? null);
  const escolhido = controles.find((c) => c.id === aberto) ?? null;

  return (
    <section className="space-y-4">
      <Cartao className="flex flex-wrap items-center gap-3">
        <Selo cor={aparelho.online ? "aceso" : "apagado"}>
          {aparelho.online ? "online" : "offline"}
        </Selo>
        <span className="text-sm font-medium">{aparelho.nome}</span>
        <span className="text-sm text-[var(--texto-fraco)]">
          {controles.length === 1 ? "1 controle" : `${controles.length} controles`}
        </span>
      </Cartao>

      {controles.length === 0 ? (
        <Cartao>
          <Vazio
            icone={<Radio size={32} strokeWidth={1.5} />}
            titulo="Nenhum controle criado"
            texto="Abra o SRW-004 no Smart Life e adicione um controle para cada equipamento. Eles aparecem aqui ao atualizar."
          />
        </Cartao>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {controles.map((c) => (
              <button
                key={c.id}
                onClick={() => setAberto(c.id)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  c.id === aberto
                    ? "border-[var(--texto)] bg-[var(--superficie)]"
                    : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--texto)]",
                )}
              >
                <span className="block font-medium">{c.nome}</span>
                {c.marca && <span className="block text-xs text-[var(--texto-fraco)]">{c.marca}</span>}
              </button>
            ))}
          </div>
          {/* A chave recria o painel ao trocar de controle: teclas de um não
              podem piscar na tela enquanto as do outro carregam. */}
          {escolhido && <Teclado key={escolhido.id} controle={escolhido} online={aparelho.online} />}
        </>
      )}
    </section>
  );
}

function Teclado({ controle, online }: { controle: ControleIr; online: boolean }) {
  const [teclas, setTeclas] = useState<TeclaIr[] | null>(null);
  const [ar, setAr] = useState<EstadoAr | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [ultima, setUltima] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    ler<RespostaTeclasIr>(
      `/api/infravermelho?controle=${encodeURIComponent(controle.id)}&categoria=${controle.categoria}`,
    )
      .then(({ status, corpo }) => {
        if (!vivo) return;
        if (status !== 200) setErro(corpo.erro ?? `HTTP ${status}`);
        else {
          setTeclas(corpo.teclas ?? []);
          setAr(corpo.ar ?? null);
        }
      })
      .catch(() => vivo && setErro("a requisição não completou"));
    return () => {
      vivo = false;
    };
  }, [controle.id, controle.categoria]);

  async function enviar(rotulo: string, comando: ComandoIr): Promise<boolean> {
    setEnviando(rotulo);
    setErro(null);
    setUltima(null);
    try {
      const r = await fetch("/api/infravermelho", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(comando),
      });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErro(corpo.erro ?? `HTTP ${r.status}`);
        return false;
      }
      setUltima(rotulo);
      return true;
    } catch {
      setErro("a requisição não completou");
      return false;
    } finally {
      setEnviando(null);
    }
  }

  /** O ar manda o estado inteiro a cada toque, então aqui há estado de verdade
   *  para mostrar: é o que a Tuya guardou do último comando, não o que o
   *  aparelho está fazendo. */
  async function ajustarAr(rotulo: string, campo: "power" | "mode" | "temp" | "wind", valor: number) {
    if (!ar) return;
    const ok = await enviar(rotulo, { controle_id: controle.id, tipo: "ar", campo, valor });
    if (!ok) return;
    setAr({
      ...ar,
      ...(campo === "power" && { ligado: valor === 1 }),
      ...(campo === "mode" && { modo: valor }),
      ...(campo === "temp" && { temp: valor }),
      ...(campo === "wind" && { vento: valor }),
    });
  }

  const travado = enviando !== null || !online;
  const ehAr = controle.categoria === CATEGORIA_AR;

  return (
    <Cartao className="space-y-4">
      {!online && (
        <p className="text-sm text-[var(--texto-fraco)]">
          O aparelho está offline. Os botões voltam quando ele reaparecer na rede.
        </p>
      )}

      {teclas === null && !erro && (
        <p className="flex items-center gap-2 text-sm text-[var(--texto-fraco)]">
          <Loader2 size={15} className="animate-spin" />
          Buscando as teclas
        </p>
      )}

      {ehAr && ar && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Botao
              variante={ar.ligado ? "primario" : "neutro"}
              disabled={travado}
              onClick={() => void ajustarAr("Liga/desliga", "power", ar.ligado ? 0 : 1)}
            >
              <Power size={16} />
              {ar.ligado ? "Desligar" : "Ligar"}
            </Botao>
            <div className="flex items-center gap-2">
              <Botao
                aria-label="Diminuir temperatura"
                disabled={travado || ar.temp <= TEMP_MIN_AR}
                onClick={() => void ajustarAr("Temperatura", "temp", ar.temp - 1)}
              >
                <Minus size={16} />
              </Botao>
              <span className="w-16 text-center text-2xl font-semibold tabular-nums">{ar.temp}°</span>
              <Botao
                aria-label="Aumentar temperatura"
                disabled={travado || ar.temp >= TEMP_MAX_AR}
                onClick={() => void ajustarAr("Temperatura", "temp", ar.temp + 1)}
              >
                <Plus size={16} />
              </Botao>
            </div>
          </div>
          <Opcoes
            rotulo="Modo"
            opcoes={MODOS_AR}
            atual={ar.modo}
            travado={travado}
            aoEscolher={(i) => void ajustarAr(MODOS_AR[i], "mode", i)}
          />
          <Opcoes
            rotulo="Vento"
            opcoes={VENTOS_AR}
            atual={ar.vento}
            travado={travado}
            aoEscolher={(i) => void ajustarAr(`Vento ${VENTOS_AR[i]}`, "wind", i)}
          />
        </div>
      )}

      {!ehAr && teclas && teclas.length === 0 && (
        <p className="text-sm text-[var(--texto-fraco)]">
          Este controle não tem teclas. Ensine-as pelo modo DIY do aplicativo.
        </p>
      )}

      {!ehAr && teclas && teclas.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {teclas.map((t, i) => {
            const rotulo = t.nome || `Tecla ${i + 1}`;
            return (
              <Botao
                key={`${t.tipo}-${i}`}
                disabled={travado}
                className="min-h-11 justify-start truncate"
                onClick={() =>
                  void enviar(
                    rotulo,
                    t.tipo === "diy"
                      ? { controle_id: controle.id, tipo: "diy", codigo: t.codigo }
                      : {
                          controle_id: controle.id,
                          tipo: "tecla",
                          categoria: controle.categoria,
                          chave: t.chave,
                          id: t.id,
                        },
                  )
                }
              >
                {enviando === rotulo && <Loader2 size={14} className="shrink-0 animate-spin" />}
                <span className="truncate">{rotulo}</span>
              </Botao>
            );
          })}
        </div>
      )}

      {erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {erro}
        </p>
      )}
      {ultima && !erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
          <Check size={15} className="mt-0.5 shrink-0" />
          {ultima}: enviado. O infravermelho não devolve confirmação do equipamento.
        </p>
      )}
    </Cartao>
  );
}

function Opcoes({
  rotulo,
  opcoes,
  atual,
  travado,
  aoEscolher,
}: {
  rotulo: string;
  opcoes: string[];
  atual: number;
  travado: boolean;
  aoEscolher: (indice: number) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-[var(--texto-fraco)]">{rotulo}</p>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o, i) => (
          <Botao
            key={o}
            variante={i === atual ? "primario" : "neutro"}
            disabled={travado}
            className="px-3 py-2"
            onClick={() => aoEscolher(i)}
          >
            {o}
          </Botao>
        ))}
      </div>
    </div>
  );
}
