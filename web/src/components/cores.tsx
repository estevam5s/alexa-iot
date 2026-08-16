"use client";

import { useEffect, useRef, useState } from "react";
import { Palette, Sun } from "lucide-react";
import { Cartao, cn } from "@/components/ui";

/**
 * Quanto o seletor de cor espera parado antes de avisar o dispositivo.
 *
 * O seletor nativo não tem "soltei o dedo": ele dispara uma mudança por
 * movimento do cursor lá dentro. Sem esta espera, arrastar por um segundo
 * manda dezenas de comandos, a fita pisca entre tons e parece desobediente.
 * Já aconteceu: a placa passou minutos com o espaçamento mínimo de telemetria
 * saturado por causa de um arraste.
 */
const ESPERA_COR_MS = 350;

/** Presets escolhidos para cobrir o uso real: luz de trabalho, ambiente e cor. */
const PRESETS = [
  { hex: "#FFFFFF", nome: "Branco" },
  { hex: "#FFB74D", nome: "Quente" },
  { hex: "#FFE0B2", nome: "Palha" },
  { hex: "#EF5350", nome: "Vermelho" },
  { hex: "#EC407A", nome: "Rosa" },
  { hex: "#AB47BC", nome: "Roxo" },
  { hex: "#5C6BC0", nome: "Índigo" },
  { hex: "#29B6F6", nome: "Azul" },
  { hex: "#26A69A", nome: "Turquesa" },
  { hex: "#66BB6A", nome: "Verde" },
];

export type Efeito = {
  slug: string;
  nome: string;
  descricao: string;
  usa_cor: boolean;
};

export default function ControlesDeCor({
  cor,
  brilho,
  efeito,
  efeitos,
  desabilitado,
  aoMudarCor,
  aoMudarBrilho,
  aoMudarEfeito,
}: {
  cor: string;
  brilho: number;
  efeito: string;
  efeitos: Efeito[];
  desabilitado: boolean;
  aoMudarCor: (hex: string) => void;
  aoMudarBrilho: (valor: number) => void;
  aoMudarEfeito: (slug: string) => void;
}) {
  // Estado local para o arraste do controle deslizante ficar fluido: só avisa
  // o dispositivo quando o dedo sai, senão vira uma enxurrada de mensagens.
  const [brilhoLocal, setBrilhoLocal] = useState(brilho);
  useEffect(() => setBrilhoLocal(brilho), [brilho]);

  // A cor segue a mesma ideia, mas com relógio em vez de "soltou": ver
  // ESPERA_COR_MS. A bolinha acompanha o cursor; o dispositivo ouve o final.
  const [corLocal, setCorLocal] = useState(cor);
  useEffect(() => setCorLocal(cor), [cor]);

  const relogioDaCor = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (relogioDaCor.current) clearTimeout(relogioDaCor.current);
  }, []);

  /** Escolha contínua, vinda do seletor nativo: espera a mão parar. */
  function arrastarCor(hex: string) {
    setCorLocal(hex);
    if (relogioDaCor.current) clearTimeout(relogioDaCor.current);
    relogioDaCor.current = setTimeout(() => aoMudarCor(hex), ESPERA_COR_MS);
  }

  /** Escolha discreta, de um clique só: não faz sentido esperar. */
  function escolherCor(hex: string) {
    if (relogioDaCor.current) clearTimeout(relogioDaCor.current);
    setCorLocal(hex);
    aoMudarCor(hex);
  }

  const efeitoAtual = efeitos.find((e) => e.slug === efeito);
  const corTemEfeito = efeitoAtual?.usa_cor ?? true;

  return (
    <Cartao className="space-y-6">
      <div>
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--texto-fraco)]">
          <Sun size={13} />
          Brilho
        </h3>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={100}
            value={brilhoLocal}
            disabled={desabilitado}
            onChange={(e) => setBrilhoLocal(Number(e.target.value))}
            onPointerUp={() => aoMudarBrilho(brilhoLocal)}
            onKeyUp={() => aoMudarBrilho(brilhoLocal)}
            className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-[var(--superficie-2)] accent-[var(--acento)] disabled:opacity-50"
            aria-label="Brilho da fita"
          />
          <span className="w-12 text-right text-sm tabular-nums">{brilhoLocal}%</span>
        </div>
      </div>

      <div>
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--texto-fraco)]">
          <Palette size={13} />
          Cor
          {!corTemEfeito && (
            <span className="font-normal normal-case tracking-normal">
              (o efeito atual ignora a cor)
            </span>
          )}
        </h3>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.hex}
              type="button"
              title={p.nome}
              disabled={desabilitado || !corTemEfeito}
              onClick={() => escolherCor(p.hex)}
              style={{ background: p.hex }}
              className={cn(
                "size-9 rounded-full border-2 transition-transform",
                "disabled:cursor-not-allowed disabled:opacity-40",
                corLocal.toUpperCase() === p.hex
                  ? "border-[var(--texto)] scale-110"
                  : "border-[var(--borda)] hover:scale-105",
              )}
              aria-label={`Cor ${p.nome}`}
            />
          ))}

          <label
            className={cn(
              "grid size-9 cursor-pointer place-items-center rounded-full border-2 border-dashed border-[var(--borda)]",
              (desabilitado || !corTemEfeito) && "cursor-not-allowed opacity-40",
            )}
            title="Escolher outra cor"
          >
            <Palette size={15} className="text-[var(--texto-fraco)]" />
            <input
              type="color"
              value={corLocal}
              disabled={desabilitado || !corTemEfeito}
              onChange={(e) => arrastarCor(e.target.value.toUpperCase())}
              // O seletor fechando é a única confirmação clara que ele dá:
              // manda na hora em vez de esperar o relógio.
              onBlur={(e) => escolherCor(e.target.value.toUpperCase())}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--texto-fraco)]">
          Efeito
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {efeitos.map((e) => (
            <button
              key={e.slug}
              type="button"
              disabled={desabilitado}
              onClick={() => aoMudarEfeito(e.slug)}
              className={cn(
                "rounded-lg border px-3 py-2.5 text-left transition-colors",
                "disabled:cursor-not-allowed disabled:opacity-50",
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
    </Cartao>
  );
}
