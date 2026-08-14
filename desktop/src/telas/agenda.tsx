import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  CircuitBoard,
  Info,
  Plus,
  Power,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Botao, Cartao, Campo, Selo, TituloSecao, Vazio, cn } from "@/components/ui";
import { DIAS_SEMANA, descreverDias, type Agendamento, type Cena } from "@/lib/tipos";
import { supabase } from "../lib/supabase";
import { chamarApi } from "../lib/ponte-api";
import { useDados } from "../lib/dados";
import { Carregando, Topo, quando } from "../componentes/base";

/**
 * Agendamentos e cenas.
 *
 * No painel isto passa por ações de servidor. Aqui as escritas vão direto ao
 * Supabase: a RLS é a mesma regra dos dois lados, então quem grava não muda o
 * que pode ser gravado. Aplicar uma cena continua indo pela API, porque quem
 * publica no broker é o servidor.
 */

const ATALHOS = [
  { rotulo: "Todo dia", dias: [0, 1, 2, 3, 4, 5, 6] },
  { rotulo: "Dias úteis", dias: [1, 2, 3, 4, 5] },
  { rotulo: "Fim de semana", dias: [0, 6] },
];

export default function Agenda() {
  const { dispositivo, efeitos, carregando } = useDados();
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [cenas, setCenas] = useState<Cena[]>([]);
  const [buscando, setBuscando] = useState(true);

  const temCor = dispositivo?.saida === "ws2812";

  const recarregar = useCallback(async () => {
    if (!dispositivo) return;
    const [a, c] = await Promise.all([
      supabase.from("schedules").select("*").eq("device_id", dispositivo.id).order("horario"),
      supabase.from("scenes").select("*").eq("device_id", dispositivo.id).order("ordem"),
    ]);
    setAgendamentos((a.data as Agendamento[]) ?? []);
    setCenas((c.data as Cena[]) ?? []);
    setBuscando(false);
  }, [dispositivo?.id]);

  useEffect(() => {
    if (!dispositivo) {
      setBuscando(false);
      return;
    }
    setBuscando(true);
    void recarregar();
  }, [dispositivo?.id, recarregar]);

  if (carregando || buscando) return <Carregando />;

  if (!dispositivo) {
    return (
      <div className="space-y-6">
        <Topo titulo="Agenda e cenas" />
        <Cartao>
          <Vazio
            icone={<CircuitBoard size={32} strokeWidth={1.5} />}
            titulo="Nenhum dispositivo"
            texto="Cadastre o ESP32 para poder agendar e criar cenas."
          />
        </Cartao>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Topo
        titulo="Agenda e cenas"
        descricao="Horários que o aparelho liga sozinho, e ajustes salvos para aplicar num toque."
      />

      <section>
        <TituloSecao>Cenas</TituloSecao>
        <Cenas
          dispositivoId={dispositivo.id}
          cenas={cenas}
          efeitos={efeitos}
          temCor={temCor}
          aoMudar={recarregar}
        />
      </section>

      <div className="grid gap-8 xl:grid-cols-2">
        <section>
          <TituloSecao>Agendamentos</TituloSecao>
          <Lista agendamentos={agendamentos} aoMudar={recarregar} />
        </section>

        <section>
          <TituloSecao>Novo agendamento</TituloSecao>
          <Cartao>
            <FormAgendamento
              dispositivoId={dispositivo.id}
              temCor={temCor}
              aoCriar={recarregar}
            />
          </Cartao>
        </section>
      </div>

      <Cartao className="space-y-2">
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          Quem executa os agendamentos é o banco, com um cron que roda a cada minuto. Eles
          valem mesmo com este aplicativo fechado e o computador desligado. O horário é o de
          Brasília.
        </p>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          Cenas são aplicadas na hora, por esta janela. Elas não disparam sozinhas: para isso,
          crie um agendamento.
        </p>
      </Cartao>
    </div>
  );
}

// ----------------------------------------------------------------- lista

function Lista({
  agendamentos,
  aoMudar,
}: {
  agendamentos: Agendamento[];
  aoMudar: () => Promise<void>;
}) {
  const [ocupado, setOcupado] = useState(false);

  async function alternar(a: Agendamento) {
    setOcupado(true);
    await supabase.from("schedules").update({ ativo: !a.ativo }).eq("id", a.id);
    await aoMudar();
    setOcupado(false);
  }

  async function apagar(a: Agendamento) {
    // Agendamento apagado não volta, e o nome no aviso evita apagar o errado.
    if (!window.confirm(`Apagar o agendamento "${a.nome}"?`)) return;
    setOcupado(true);
    await supabase.from("schedules").delete().eq("id", a.id);
    await aoMudar();
    setOcupado(false);
  }

  if (agendamentos.length === 0) {
    return (
      <Cartao>
        <Vazio
          icone={<CalendarClock size={28} strokeWidth={1.5} />}
          titulo="Nenhum agendamento"
          texto="Crie um ao lado para o aparelho ligar e desligar sozinho."
        />
      </Cartao>
    );
  }

  return (
    <div className="space-y-3">
      {agendamentos.map((a) => (
        <Cartao key={a.id} className={cn("flex items-center gap-3", !a.ativo && "opacity-55")}>
          <Power
            size={17}
            className={cn(
              "shrink-0",
              a.acao === "ligar" ? "text-[var(--aceso)]" : "text-[var(--texto-fraco)]",
            )}
          />

          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{a.nome}</p>
            <p className="text-sm text-[var(--texto-fraco)]">
              <span className="font-mono tabular-nums">{a.horario.slice(0, 5)}</span>
              {" · "}
              {descreverDias(a.dias)}
              {" · "}
              {a.acao}
            </p>
            {a.ultimo_disparo && (
              <p className="text-xs text-[var(--texto-fraco)]">
                último disparo {quando(a.ultimo_disparo)}
              </p>
            )}
          </div>

          {a.cor_hex && (
            <span
              title={`Liga em ${a.cor_hex}`}
              className="size-5 shrink-0 rounded-full border border-[var(--borda)]"
              style={{ background: a.cor_hex }}
            />
          )}

          <button
            type="button"
            disabled={ocupado}
            onClick={() => void alternar(a)}
            className="shrink-0"
            title={a.ativo ? "Desativar" : "Ativar"}
          >
            <Selo cor={a.ativo ? "aceso" : "neutro"}>{a.ativo ? "ativo" : "pausado"}</Selo>
          </button>

          <button
            type="button"
            disabled={ocupado}
            onClick={() => void apagar(a)}
            title="Apagar"
            className="shrink-0 rounded-lg p-2 text-[var(--texto-fraco)] transition-colors hover:bg-[var(--superficie-2)] hover:text-[var(--perigo)]"
          >
            <Trash2 size={15} />
          </button>
        </Cartao>
      ))}
    </div>
  );
}

// ------------------------------------------------------------ formulário

function FormAgendamento({
  dispositivoId,
  temCor,
  aoCriar,
}: {
  dispositivoId: string;
  temCor: boolean;
  aoCriar: () => Promise<void>;
}) {
  const [nome, setNome] = useState("");
  const [horario, setHorario] = useState("18:30");
  const [dias, setDias] = useState<number[]>([1, 2, 3, 4, 5]);
  const [tipoAcao, setTipoAcao] = useState<"ligar" | "desligar">("ligar");
  const [cor, setCor] = useState("#FFB74D");
  const [brilho, setBrilho] = useState(80);
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    setOk(null);

    if (!nome.trim()) return setErro("Dê um nome para o agendamento.");
    if (!horario) return setErro("Escolha um horário.");
    if (dias.length === 0) return setErro("Escolha pelo menos um dia da semana.");

    setEnviando(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("schedules").insert({
      device_id: dispositivoId,
      user_id: user?.id,
      nome: nome.trim(),
      acao: tipoAcao,
      horario,
      dias,
      // Cor e brilho só fazem sentido quando o agendamento liga o aparelho.
      cor_hex: tipoAcao === "ligar" && temCor ? cor : null,
      brilho: tipoAcao === "ligar" && temCor ? brilho : null,
    });

    setEnviando(false);
    if (error) return setErro(error.message);

    setOk(`"${nome.trim()}" agendado para ${horario}.`);
    setNome("");
    await aoCriar();
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo
        rotulo="Nome"
        placeholder="Acender ao anoitecer"
        required
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="mb-1.5 block text-sm font-medium">Ação</span>
          <div className="grid grid-cols-2 gap-2">
            {(["ligar", "desligar"] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setTipoAcao(a)}
                className={cn(
                  "rounded-lg border px-3 py-2.5 text-sm capitalize transition-colors",
                  tipoAcao === a
                    ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)] font-medium"
                    : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--texto-fraco)]",
                )}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <Campo
          rotulo="Horário"
          type="time"
          required
          value={horario}
          onChange={(e) => setHorario(e.target.value)}
        />
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium">Dias da semana</span>

        <div className="mb-2 flex flex-wrap gap-1.5">
          {ATALHOS.map((a) => (
            <button
              key={a.rotulo}
              type="button"
              onClick={() => setDias(a.dias)}
              className="rounded-md border border-[var(--borda)] px-2 py-1 text-xs text-[var(--texto-fraco)] transition-colors hover:border-[var(--texto-fraco)] hover:text-[var(--texto)]"
            >
              {a.rotulo}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DIAS_SEMANA.map((d) => {
            const ativo = dias.includes(d.n);
            return (
              <button
                key={d.n}
                type="button"
                onClick={() =>
                  setDias((atual) =>
                    atual.includes(d.n) ? atual.filter((x) => x !== d.n) : [...atual, d.n],
                  )
                }
                aria-pressed={ativo}
                className={cn(
                  "w-12 rounded-lg border py-2 text-xs capitalize transition-colors",
                  ativo
                    ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_10%,transparent)] font-medium"
                    : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--texto-fraco)]",
                )}
              >
                {d.curto}
              </button>
            );
          })}
        </div>
      </div>

      {temCor && tipoAcao === "ligar" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="cor-agenda">
              Cor ao ligar
            </label>
            <input
              id="cor-agenda"
              type="color"
              value={cor}
              onChange={(e) => setCor(e.target.value)}
              className="h-11 w-full cursor-pointer rounded-lg border border-[var(--borda)] bg-[var(--fundo)] p-1"
            />
          </div>
          <Campo
            rotulo="Brilho"
            type="number"
            min={0}
            max={100}
            value={brilho}
            onChange={(e) => setBrilho(Number(e.target.value))}
            dica="0 a 100"
          />
        </div>
      )}

      {erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {erro}
        </p>
      )}
      {ok && (
        <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          {ok}
        </p>
      )}

      <Botao type="submit" variante="primario" disabled={enviando}>
        <Plus size={16} />
        {enviando ? "Criando..." : "Criar agendamento"}
      </Botao>
    </form>
  );
}

// ------------------------------------------------------------------ cenas

function Cenas({
  dispositivoId,
  cenas,
  efeitos,
  temCor,
  aoMudar,
}: {
  dispositivoId: string;
  cenas: Cena[];
  efeitos: { slug: string; nome: string }[];
  temCor: boolean;
  aoMudar: () => Promise<void>;
}) {
  const [criando, setCriando] = useState(false);
  const [aplicando, setAplicando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const [nome, setNome] = useState("");
  const [ligado, setLigado] = useState(true);
  const [cor, setCor] = useState("#FFB74D");
  const [brilho, setBrilho] = useState(80);
  const [efeito, setEfeito] = useState("solido");

  async function aplicar(c: Cena) {
    setAplicando(c.id);
    setAviso(null);
    try {
      await chamarApi("/api/comando", {
        dispositivo_id: dispositivoId,
        acao: c.ligado ? "ligar" : "desligar",
        ajuste: {
          ligado: c.ligado,
          ...(temCor ? { cor: c.cor_hex, brilho: c.brilho, efeito: c.efeito } : {}),
        },
        publicar_servidor: true,
        origem: "api",
      });
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "A cena não chegou no dispositivo.");
    } finally {
      setTimeout(() => setAplicando(null), 500);
    }
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (!nome.trim()) return setAviso("Dê um nome para a cena.");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("scenes").insert({
      device_id: dispositivoId,
      user_id: user?.id,
      nome: nome.trim(),
      ligado,
      cor_hex: cor,
      brilho,
      efeito,
    });

    if (error) return setAviso(error.message);
    setNome("");
    setCriando(false);
    setAviso(null);
    await aoMudar();
  }

  async function apagar(c: Cena) {
    if (!window.confirm(`Apagar a cena "${c.nome}"?`)) return;
    await supabase.from("scenes").delete().eq("id", c.id);
    await aoMudar();
  }

  return (
    <div className="space-y-3">
      {cenas.length === 0 && !criando ? (
        <Cartao>
          <Vazio
            icone={<Sparkles size={28} strokeWidth={1.5} />}
            titulo="Nenhuma cena salva"
            texto="Salve combinações de cor, brilho e efeito para aplicar num toque."
          />
          <div className="flex justify-center">
            <Botao variante="primario" onClick={() => setCriando(true)}>
              <Plus size={16} />
              Criar cena
            </Botao>
          </div>
        </Cartao>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cenas.map((c) => (
            <Cartao key={c.id} className="group relative">
              <button
                type="button"
                onClick={() => void aplicar(c)}
                disabled={aplicando !== null}
                className="w-full text-left"
              >
                <span
                  className="mb-3 block h-14 rounded-lg border transition-transform group-hover:scale-[1.02]"
                  style={{
                    background: c.ligado
                      ? `linear-gradient(135deg, ${c.cor_hex}, color-mix(in srgb, ${c.cor_hex} 40%, transparent))`
                      : "var(--superficie-2)",
                    borderColor: c.ligado
                      ? `color-mix(in srgb, ${c.cor_hex} 50%, transparent)`
                      : "var(--borda)",
                    opacity: c.ligado ? Math.max(0.35, c.brilho / 100) : 1,
                  }}
                />
                <span className="block font-medium">{c.nome}</span>
                <span className="block text-xs text-[var(--texto-fraco)]">
                  {c.ligado
                    ? temCor
                      ? `${c.brilho}% · ${efeitos.find((e) => e.slug === c.efeito)?.nome ?? c.efeito}`
                      : "aceso"
                    : "apagado"}
                </span>
                {aplicando === c.id && (
                  <span className="mt-1 flex items-center gap-1 text-xs text-[var(--aceso)]">
                    <Check size={12} /> aplicando
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => void apagar(c)}
                title="Apagar cena"
                className="absolute right-2 top-2 rounded-lg p-1.5 text-[var(--texto-fraco)] opacity-0 transition-opacity hover:text-[var(--perigo)] focus:opacity-100 group-hover:opacity-100"
              >
                <Trash2 size={14} />
              </button>
            </Cartao>
          ))}

          {!criando && (
            <button
              type="button"
              onClick={() => setCriando(true)}
              className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--borda)] text-sm text-[var(--texto-fraco)] transition-colors hover:border-[var(--acento)] hover:text-[var(--texto)]"
            >
              <Plus size={20} />
              Nova cena
            </button>
          )}
        </div>
      )}

      {criando && (
        <Cartao className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Nova cena</h3>
            <button
              type="button"
              onClick={() => setCriando(false)}
              className="rounded-lg p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
              aria-label="Fechar"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={salvar} className="space-y-4">
            <Campo
              rotulo="Nome"
              placeholder="Leitura"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />

            <label className="flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={ligado}
                onChange={(e) => setLigado(e.target.checked)}
                className="size-4"
              />
              A cena deixa o aparelho ligado
            </label>

            {temCor && ligado && (
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium" htmlFor="cor-cena">
                    Cor
                  </label>
                  <input
                    id="cor-cena"
                    type="color"
                    value={cor}
                    onChange={(e) => setCor(e.target.value)}
                    className="h-11 w-full cursor-pointer rounded-lg border border-[var(--borda)] bg-[var(--fundo)] p-1"
                  />
                </div>
                <Campo
                  rotulo="Brilho"
                  type="number"
                  min={0}
                  max={100}
                  value={brilho}
                  onChange={(e) => setBrilho(Number(e.target.value))}
                />
                <div>
                  <label className="mb-1.5 block text-sm font-medium" htmlFor="efeito-cena">
                    Efeito
                  </label>
                  <select
                    id="efeito-cena"
                    value={efeito}
                    onChange={(e) => setEfeito(e.target.value)}
                    className="w-full rounded-lg border border-[var(--borda)] bg-[var(--fundo)] px-3 py-2.5 text-[15px]"
                  >
                    {efeitos.map((e) => (
                      <option key={e.slug} value={e.slug}>
                        {e.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <Botao type="submit" variante="primario">
              <Plus size={16} />
              Salvar cena
            </Botao>
          </form>
        </Cartao>
      )}

      {aviso && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {aviso}
        </p>
      )}
    </div>
  );
}
