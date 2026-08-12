import type { ComponentProps, ReactNode } from "react";

export function cn(...partes: (string | false | null | undefined)[]) {
  return partes.filter(Boolean).join(" ");
}

export function Cartao({
  children,
  className,
  ...resto
}: { children: ReactNode } & ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-xl border p-5",
        "border-[var(--borda)] bg-[var(--superficie)]",
        className,
      )}
      {...resto}
    >
      {children}
    </div>
  );
}

export function TituloSecao({ children, acao }: { children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--texto-fraco)]">
        {children}
      </h2>
      {acao}
    </div>
  );
}

type VarianteBotao = "primario" | "neutro" | "sutil" | "perigo";

const ESTILOS: Record<VarianteBotao, string> = {
  primario:
    "bg-[var(--texto)] text-[var(--fundo)] border-[var(--texto)] hover:opacity-90",
  neutro:
    "bg-[var(--superficie)] text-[var(--texto)] border-[var(--borda)] hover:border-[var(--texto)]",
  sutil:
    "bg-transparent text-[var(--texto-fraco)] border-transparent hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]",
  perigo:
    "bg-transparent text-[var(--perigo)] border-[var(--borda)] hover:border-[var(--perigo)]",
};

export function Botao({
  variante = "neutro",
  className,
  children,
  ...resto
}: { variante?: VarianteBotao } & ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5",
        "text-sm font-medium transition-colors",
        "disabled:pointer-events-none disabled:opacity-50",
        ESTILOS[variante],
        className,
      )}
      {...resto}
    >
      {children}
    </button>
  );
}

export function Campo({
  rotulo,
  dica,
  erro,
  className,
  ...resto
}: { rotulo: string; dica?: string; erro?: string } & ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{rotulo}</span>
      <input
        className={cn(
          "w-full rounded-lg border px-3 py-2.5 text-[15px]",
          "border-[var(--borda)] bg-[var(--fundo)] text-[var(--texto)]",
          "placeholder:text-[var(--texto-fraco)]",
          erro && "border-[var(--perigo)]",
          className,
        )}
        {...resto}
      />
      {dica && !erro && (
        <span className="mt-1 block text-xs text-[var(--texto-fraco)]">{dica}</span>
      )}
      {erro && <span className="mt-1 block text-xs text-[var(--perigo)]">{erro}</span>}
    </label>
  );
}

export function Selo({
  cor = "neutro",
  children,
}: {
  cor?: "neutro" | "aceso" | "apagado" | "alerta";
  children: ReactNode;
}) {
  const cores = {
    neutro: "bg-[var(--superficie-2)] text-[var(--texto-fraco)]",
    aceso: "bg-[color-mix(in_srgb,var(--aceso)_15%,transparent)] text-[var(--aceso)]",
    apagado: "bg-[var(--superficie-2)] text-[var(--texto-fraco)]",
    alerta: "bg-[color-mix(in_srgb,var(--acento)_15%,transparent)] text-[var(--acento)]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium",
        cores[cor],
      )}
    >
      {children}
    </span>
  );
}

export function Vazio({
  icone,
  titulo,
  texto,
}: {
  icone: ReactNode;
  titulo: string;
  texto: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <div className="text-[var(--texto-fraco)]">{icone}</div>
      <p className="font-medium">{titulo}</p>
      <p className="max-w-sm text-sm text-[var(--texto-fraco)]">{texto}</p>
    </div>
  );
}
