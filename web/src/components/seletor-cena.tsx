"use client";

import { useState } from "react";
import { Palette } from "lucide-react";
import { PRESETS } from "@/components/cores";
import { cn } from "@/components/ui";
import type { Efeito } from "@/lib/tipos";

/**
 * Cor, brilho e efeito num bloco só, para formulário.
 *
 * Existe porque agendamento e cena querem exatamente a mesma escolha, e antes
 * cada um tinha a sua meia versão: a cena oferecia efeito e o agendamento não,
 * embora a coluna `efeito` de `schedules` esteja lá desde a migração 09. Dava
 * para salvar uma cena em arco-íris e não dava para agendar a mesma coisa.
 *
 * Emite os campos com os nomes `cor`, `brilho` e `efeito`, que são os que as
 * duas ações do servidor já leem — por isso ele entra nos dois formulários sem
 * mexer em nenhuma delas.
 *
 * Diferente do controle do painel, aqui não há placa do outro lado: nada é
 * enviado enquanto se escolhe, só quando o formulário é submetido. Por isso não
 * precisa do represamento que o seletor do painel precisa.
 */
export default function SeletorCena({
  efeitos,
  cor: corInicial = "#FFB74D",
  brilho: brilhoInicial = 80,
  efeito: efeitoInicial = "solido",
}: {
  efeitos: Efeito[];
  cor?: string;
  brilho?: number;
  efeito?: string;
}) {
  const [cor, setCor] = useState(corInicial);
  const [brilho, setBrilho] = useState(brilhoInicial);
  const [efeito, setEfeito] = useState(efeitoInicial);

  const escolhido = efeitos.find((e) => e.slug === efeito);
  // Alguns efeitos pintam a própria paleta: mostrar um seletor de cor que não
  // vai ser obedecido é o tipo de mentira de interface que já custou caro aqui.
  const usaCor = escolhido?.usa_cor ?? true;

  return (
    <div className="space-y-4">
      <input type="hidden" name="cor" value={cor} />
      <input type="hidden" name="brilho" value={brilho} />
      <input type="hidden" name="efeito" value={efeito} />

      <div>
        <span className="mb-1.5 block text-sm font-medium">
          Cor
          {!usaCor && (
            <span className="ml-2 font-normal text-xs text-[var(--texto-fraco)]">
              o efeito escolhido ignora a cor
            </span>
          )}
        </span>

        <div className={cn("flex flex-wrap gap-2", !usaCor && "opacity-40")}>
          {PRESETS.map((p) => (
            <button
              key={p.hex}
              type="button"
              title={p.nome}
              disabled={!usaCor}
              onClick={() => setCor(p.hex)}
              style={{ background: p.hex }}
              className={cn(
                "size-8 rounded-full border-2 transition-transform",
                "disabled:cursor-not-allowed",
                cor.toUpperCase() === p.hex
                  ? "border-[var(--texto)] scale-110"
                  : "border-[var(--borda)] hover:scale-105",
              )}
              aria-label={`Cor ${p.nome}`}
            />
          ))}

          <label
            className={cn(
              "grid size-8 cursor-pointer place-items-center rounded-full",
              "border-2 border-dashed border-[var(--borda)]",
              !usaCor && "cursor-not-allowed",
            )}
            title="Escolher outra cor"
          >
            <Palette size={13} className="text-[var(--texto-fraco)]" />
            <input
              type="color"
              value={cor}
              disabled={!usaCor}
              onChange={(e) => setCor(e.target.value.toUpperCase())}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-sm font-medium">Brilho</span>
          <span className="text-sm tabular-nums text-[var(--texto-fraco)]">{brilho}%</span>
        </div>
        <input
          type="range"
          min={1}
          max={100}
          value={brilho}
          onChange={(e) => setBrilho(Number(e.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--superficie-2)] accent-[var(--acento)]"
          aria-label="Brilho"
        />
      </div>

      {efeitos.length > 0 && (
        <div>
          <span className="mb-1.5 block text-sm font-medium">Efeito</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {efeitos.map((e) => (
              <button
                key={e.slug}
                type="button"
                onClick={() => setEfeito(e.slug)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left transition-colors",
                  efeito === e.slug
                    ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                    : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
                )}
              >
                <span className="block text-sm font-medium">{e.nome}</span>
                <span className="block text-xs text-[var(--texto-fraco)]">{e.descricao}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <span className="mb-1.5 block text-xs text-[var(--texto-fraco)]">Prévia</span>
        <div
          className="h-8 rounded-lg border border-[var(--borda)]"
          style={{
            background: usaCor
              ? `linear-gradient(90deg, ${cor}, color-mix(in srgb, ${cor} 35%, transparent))`
              : "linear-gradient(90deg,#FF0000,#FFFF00,#00FF00,#00FFFF,#0000FF,#FF00FF)",
            opacity: Math.max(0.25, brilho / 100),
          }}
        />
      </div>
    </div>
  );
}
