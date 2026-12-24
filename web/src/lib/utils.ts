import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Junta classes, resolvendo conflito do Tailwind.
 *
 * Existe além do `cn` de `components/ui.tsx` porque os componentes que vieram
 * do arduino-iot-saas são shadcn, e shadcn passa variantes que se sobrepõem —
 * `px-4` do componente contra `px-6` de quem o usa. O `cn` do painel concatena
 * e deixa as duas, o que faz a última do CSS ganhar em vez da última escrita.
 * O `twMerge` resolve pela ordem certa.
 *
 * O painel não migra para este: o `cn` de lá é usado em centenas de lugares e
 * nunca precisou disso.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
