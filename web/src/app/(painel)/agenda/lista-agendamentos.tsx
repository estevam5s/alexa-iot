"use client";

import { useTransition } from "react";
import { CalendarClock, Power, Trash2 } from "lucide-react";
import { alternarAgendamento, apagarAgendamento } from "./acoes";
import { Cartao, Selo, Vazio, cn } from "@/components/ui";
import { descreverDias, type Agendamento } from "@/lib/tipos";

export default function ListaAgendamentos({
  agendamentos,
}: {
  agendamentos: Agendamento[];
}) {
  const [pendente, iniciar] = useTransition();

  if (agendamentos.length === 0) {
    return (
      <Cartao>
        <Vazio
          icone={<CalendarClock size={28} strokeWidth={1.5} />}
          titulo="Nenhum agendamento"
          texto="Crie um ao lado para a fita ligar e desligar sozinha."
        />
      </Cartao>
    );
  }

  return (
    <div className="space-y-3">
      {agendamentos.map((a) => (
        <Cartao
          key={a.id}
          className={cn("flex items-center gap-3", !a.ativo && "opacity-55")}
        >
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
                último disparo{" "}
                {new Date(a.ultimo_disparo).toLocaleString("pt-BR", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            )}
          </div>

          {a.acao === "ligar" && (a.cor_hex || a.brilho != null || a.efeito) && (
            <span
              // Mostrar só a bolinha de cor escondia metade do que o
              // agendamento faz: quem salvou "arco-íris a 30%" não via nem o
              // efeito nem o brilho ao reler a lista.
              title={[
                a.cor_hex && `cor ${a.cor_hex}`,
                a.brilho != null && `brilho ${a.brilho}%`,
                a.efeito && `efeito ${a.efeito}`,
              ]
                .filter(Boolean)
                .join(", ")}
              className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--texto-fraco)]"
            >
              {a.cor_hex && (
                <span
                  className="size-4 rounded-full border border-[var(--borda)]"
                  style={{ background: a.cor_hex }}
                />
              )}
              {a.brilho != null && <span className="tabular-nums">{a.brilho}%</span>}
              {a.efeito && a.efeito !== "solido" && <span>{a.efeito}</span>}
            </span>
          )}

          <button
            type="button"
            disabled={pendente}
            onClick={() => iniciar(() => void alternarAgendamento(a.id, !a.ativo))}
            className="shrink-0"
            title={a.ativo ? "Desativar" : "Ativar"}
          >
            <Selo cor={a.ativo ? "aceso" : "neutro"}>{a.ativo ? "ativo" : "pausado"}</Selo>
          </button>

          <button
            type="button"
            disabled={pendente}
            onClick={() => iniciar(() => void apagarAgendamento(a.id))}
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
