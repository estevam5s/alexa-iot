import {
  AirVent,
  Blinds,
  Coffee,
  Droplets,
  Gauge,
  Lightbulb,
  Lock,
  type LucideIcon,
  Package,
  Palette,
  Plug,
  PlugZap,
  Radar,
  Thermometer,
} from "lucide-react";

/**
 * Ícone de cada produto.
 *
 * Este arquivo NÃO leva `"use client"`, e a razão é a que derrubou a rota
 * `/produtos` em produção: quando um Server Component importa de um módulo
 * marcado como cliente, ele não recebe a função — recebe uma referência que o
 * bundler resolve só no navegador. Componentes atravessam essa fronteira sem
 * problema (é para isso que ela existe), mas *chamar* uma função dali durante o
 * render do servidor estoura com "a server error occurred".
 *
 * O detalhe cruel é que isso compila. `next build` passa, `tsc` passa, e o erro
 * só aparece quando alguém abre a página.
 *
 * Mora em `lib/` e não em `components/` porque não desenha nada: é uma tabela.
 */
export const ICONES_PRODUTO: Record<string, LucideIcon> = {
  palette: Palette,
  coffee: Coffee,
  "air-vent": AirVent,
  blinds: Blinds,
  lightbulb: Lightbulb,
  thermometer: Thermometer,
  radar: Radar,
  lock: Lock,
  plug: Plug,
  "plug-zap": PlugZap,
  gauge: Gauge,
  droplets: Droplets,
};

export function iconeDoProduto(chave: string): LucideIcon {
  return ICONES_PRODUTO[chave] ?? Package;
}
