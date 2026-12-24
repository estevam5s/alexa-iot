"use client";

import { useState } from "react";
import { AlertTriangle, Check, Info, Zap } from "lucide-react";
import { Campo, Selo, cn } from "@/components/ui";
import { FITAS, acharFita, correnteDe, fonteRecomendada, pixelsDe } from "@/lib/fitas";

/**
 * Escolha da fita, com a conta de pixels feita na hora.
 *
 * A contagem de pixels é onde quase todo mundo erra, e o erro só aparece depois
 * de gravar: numa fita de 12V os LEDs andam em grupo de três, e quem digita 150
 * fica com dois terços do rolo apagado. Aqui a pessoa informa o que está escrito
 * no anúncio — densidade e metros — e o número certo aparece antes de salvar.
 *
 * A corrente também sai daqui. É o outro erro caro: comprar uma fonte de 2 A
 * para uma fita que pede 5 e passar semanas achando que a fita veio com defeito.
 */
export default function SeletorDeFita({
  chipInicial,
  ledsPorMetroInicial,
  metrosInicial,
  numLedsInicial,
  gpioRelogioInicial,
}: {
  chipInicial?: string;
  ledsPorMetroInicial?: number;
  metrosInicial?: number;
  numLedsInicial?: number;
  gpioRelogioInicial?: number | null;
}) {
  const [chip, setChip] = useState(chipInicial ?? "ws2812b");
  const [densidade, setDensidade] = useState(ledsPorMetroInicial ?? 60);
  const [metros, setMetros] = useState(metrosInicial ?? 1);

  const fita = acharFita(chip) ?? FITAS[0];
  const calculados = pixelsDe(fita, densidade, metros);
  const pixels = fita.tipo === "monocromatica" ? 0 : calculados;
  const amperes = correnteDe(fita, pixels);

  // Vale para quem já tinha o aparelho cadastrado antes do catálogo: o valor
  // salvo pode não bater com a conta, e trocar em silêncio seria pior.
  const salvo = numLedsInicial;
  const divergente =
    salvo != null && pixels > 0 && salvo !== pixels && fita.id === chipInicial;

  return (
    <div className="space-y-4">
      <div>
        <span className="mb-1.5 block text-sm font-medium">Qual fita você tem</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {FITAS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setChip(f.id)}
              className={cn(
                "rounded-lg border px-3 py-2.5 text-left transition-colors",
                chip === f.id
                  ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                  : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
              )}
            >
              <span className="flex items-center gap-2">
                <span className="text-sm font-medium">{f.nome}</span>
                <Selo>{f.tensao}V</Selo>
                {f.temRelogio && <Selo cor="alerta">2 GPIOs</Selo>}
                {chip === f.id && <Check size={13} className="ml-auto text-[var(--acento)]" />}
              </span>
              <span className="mt-0.5 block text-xs text-[var(--texto-fraco)]">
                {f.apelidos.slice(0, 2).join(" · ")}
              </span>
            </button>
          ))}
        </div>
      </div>

      <input type="hidden" name="chip_fita" value={chip} />

      <p className="flex items-start gap-2 rounded-lg bg-[var(--superficie-2)] px-3 py-2.5 text-[13px] text-[var(--texto-fraco)]">
        <Info size={14} className="mt-0.5 shrink-0 text-[var(--acento)]" />
        <span>
          <span className="font-medium text-[var(--texto)]">Como reconhecer: </span>
          {fita.comoIdentificar}
        </span>
      </p>

      {fita.tipo !== "monocromatica" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              rotulo="LEDs por metro"
              name="leds_por_metro"
              type="number"
              min={1}
              max={300}
              value={densidade}
              onChange={(e) => setDensidade(Number(e.target.value) || 0)}
              dica="Está no anúncio: 30, 60, 96 ou 144."
            />
            <Campo
              rotulo="Metros de fita"
              name="metros_fita"
              type="number"
              min={0.1}
              max={50}
              step={0.1}
              value={metros}
              onChange={(e) => setMetros(Number(e.target.value) || 0)}
              dica="O comprimento que você vai ligar de fato."
            />
          </div>

          {/* O firmware recebe o número calculado, não o digitado. */}
          <input type="hidden" name="num_leds" value={pixels} />

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                r: "Pixels endereçáveis",
                v: String(pixels),
                n:
                  fita.ledsPorPixel > 1
                    ? `${densidade * metros} LEDs em grupos de ${fita.ledsPorPixel}`
                    : "um LED por pixel",
              },
              {
                r: "Corrente no branco",
                v: `${amperes.toFixed(1)} A`,
                n: "com tudo aceso no máximo",
              },
              { r: "Fonte necessária", v: fonteRecomendada(fita, pixels), n: "já com folga" },
            ].map((m) => (
              <div key={m.r} className="rounded-lg border border-[var(--borda)] px-3 py-2.5">
                <p className="text-xs text-[var(--texto-fraco)]">{m.r}</p>
                <p className="text-base font-semibold tabular-nums">{m.v}</p>
                <p className="text-[11px] text-[var(--texto-fraco)]">{m.n}</p>
              </div>
            ))}
          </div>

          {divergente && (
            <p className="flex items-start gap-2 text-[13px] text-[var(--acento)]">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              O aparelho está salvo com {salvo} pixels e a conta dá {pixels}. Salvando, o valor
              calculado passa a valer e a placa recebe a correção.
            </p>
          )}

          {fita.temRelogio && (
            <Campo
              rotulo="GPIO do relógio"
              name="gpio_relogio"
              type="number"
              min={0}
              max={39}
              defaultValue={gpioRelogioInicial ?? 14}
              dica="Esta fita separa dado e relógio, então gasta um segundo pino."
            />
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <p className="flex items-start gap-1.5 text-[13px] text-[var(--texto-fraco)]">
              <Check size={13} className="mt-0.5 shrink-0 text-[var(--aceso)]" />
              {fita.vantagem}
            </p>
            <p className="flex items-start gap-1.5 text-[13px] text-[var(--texto-fraco)]">
              <Zap size={13} className="mt-0.5 shrink-0 text-[var(--acento)]" />
              {fita.limite}
            </p>
          </div>
        </>
      )}

      {fita.tipo === "monocromatica" && (
        <>
          <input type="hidden" name="num_leds" value={0} />
          <input type="hidden" name="leds_por_metro" value={densidade} />
          <input type="hidden" name="metros_fita" value={metros} />
          <p className="text-[13px] text-[var(--texto-fraco)]">
            Fita de cor única não tem pixel: quem liga e desliga é o relé. Se você escolheu esta,
            o tipo de saída do aparelho deve ser relé, e não fita endereçável.
          </p>
        </>
      )}
    </div>
  );
}
