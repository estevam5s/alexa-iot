"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Plus } from "lucide-react";
import { criarAgendamento, type EstadoAgenda } from "./acoes";
import { Botao, Campo, cn } from "@/components/ui";
import { DIAS_SEMANA } from "@/lib/tipos";

const ATALHOS = [
  { rotulo: "Todo dia", dias: [0, 1, 2, 3, 4, 5, 6] },
  { rotulo: "Dias úteis", dias: [1, 2, 3, 4, 5] },
  { rotulo: "Fim de semana", dias: [0, 6] },
];

function BotaoEnviar() {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante="primario" disabled={pending}>
      <Plus size={16} />
      {pending ? "Criando..." : "Criar agendamento"}
    </Botao>
  );
}

export default function FormAgendamento({
  dispositivoId,
  temCor,
}: {
  dispositivoId: string;
  temCor: boolean;
}) {
  const [estado, acao] = useActionState<EstadoAgenda, FormData>(criarAgendamento, {});
  const [dias, setDias] = useState<number[]>([1, 2, 3, 4, 5]);
  const [tipoAcao, setTipoAcao] = useState<"ligar" | "desligar">("ligar");

  function alternarDia(n: number) {
    setDias((d) => (d.includes(n) ? d.filter((x) => x !== n) : [...d, n]));
  }

  return (
    <form action={acao} className="space-y-4">
      <input type="hidden" name="dispositivo_id" value={dispositivoId} />
      {dias.map((d) => (
        <input key={d} type="hidden" name={`dia-${d}`} value="on" />
      ))}

      <Campo rotulo="Nome" name="nome" placeholder="Acender ao anoitecer" required />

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
          <input type="hidden" name="acao" value={tipoAcao} />
        </div>

        <Campo rotulo="Horário" name="horario" type="time" defaultValue="18:30" required />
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
                onClick={() => alternarDia(d.n)}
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
              name="cor"
              type="color"
              defaultValue="#FFB74D"
              className="h-11 w-full cursor-pointer rounded-lg border border-[var(--borda)] bg-[var(--fundo)] p-1"
            />
          </div>
          <Campo
            rotulo="Brilho"
            name="brilho"
            type="number"
            min={0}
            max={100}
            defaultValue={80}
            dica="0 a 100"
          />
        </div>
      )}

      {estado.erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {estado.erro}
        </p>
      )}
      {estado.ok && (
        <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          {estado.ok}
        </p>
      )}

      <BotaoEnviar />
    </form>
  );
}
