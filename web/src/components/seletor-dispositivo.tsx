"use client";

import { createElement } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Palette, Power, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/components/ui";
import { CATALOGO } from "@/lib/catalogo-projetos";
import { agruparPorComodo, valeAgrupar } from "@/lib/comodos";
import { iconeDoProduto } from "@/lib/icones-produto";
import type { Dispositivo } from "@/lib/tipos";

/**
 * O ícone de um aparelho, pelo catálogo.
 *
 * Era uma sequência de `slug.includes(...)` com três casos, e todo aparelho que
 * não fosse cafeteira ou ar virava uma lâmpada — a cortina motorizada apareceu
 * na lateral com ícone de lâmpada por isso. Pior que feio: numa lista de
 * aparelhos o ícone é o que se lê antes do nome.
 *
 * Agora quem responde é o `CATALOGO`, que já traz o ícone de cada projeto e é o
 * mesmo que a rota `/produtos` usa. Um projeto novo entra com o ícone certo em
 * todo lugar de uma vez, sem ninguém lembrar deste arquivo.
 */
export function iconeDoAparelho(d: Pick<Dispositivo, "slug" | "saida">) {
  const molde = CATALOGO.find((p) => p.slug === d.slug);
  if (molde) return iconeDoProduto(molde.icone);

  // Aparelho cadastrado com slug fora do catálogo: sobra o palpite pela saída,
  // que ao menos distingue quem acende de quem chaveia.
  return d.saida === "ws2812" ? Palette : Power;
}

/**
 * Troca entre os dispositivos do usuário.
 *
 * A escolha vive na URL, não em estado local: assim recarregar a página ou
 * compartilhar o link mantém o aparelho selecionado, e o Server Component
 * consegue buscar os dados certos sem precisar de um round-trip a mais.
 */
export default function SeletorDeDispositivo({
  dispositivos,
  atual,
}: {
  dispositivos: Dispositivo[];
  atual: string;
}) {
  const router = useRouter();
  const params = useSearchParams();

  if (dispositivos.length < 2) return null;

  function trocar(id: string) {
    const novos = new URLSearchParams(params.toString());
    novos.set("d", id);
    router.push(`?${novos.toString()}`, { scroll: false });
  }

  const porComodo = valeAgrupar(dispositivos) ? agruparPorComodo(dispositivos) : null;

  // Agrupado, cada cômodo vira uma faixa com rótulo. Não agrupado, é a mesma
  // fila de sempre — a lista achatada abaixo é a que os dois casos percorrem.
  if (porComodo) {
    return (
      <div className="space-y-2.5">
        {porComodo.map((grupo) => (
          <div key={grupo.rotulo} className="flex flex-wrap items-center gap-2">
            <span className="mr-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--texto-fraco)]">
              {grupo.rotulo}
            </span>
            {grupo.itens.map((d) => (
              <Botao key={d.id} d={d} atual={atual} trocar={trocar} />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {dispositivos.map((d) => (
        <Botao key={d.id} d={d} atual={atual} trocar={trocar} />
      ))}
    </div>
  );
}

/** O botão de um aparelho. Extraído porque as duas formas acima o desenham. */
function Botao({
  d,
  atual,
  trocar,
}: {
  d: Dispositivo;
  atual: string;
  trocar: (id: string) => void;
}) {
  // `createElement` e não `<Icone />`: o ícone vem de uma tabela em tempo de
  // execução, e uma variável maiúscula usada como tag faz o linter entender que
  // um componente novo nasce a cada render — o que resetaria estado, se este
  // ícone tivesse algum. Não tem, mas o aviso está certo sobre o padrão.
  const ativo = d.id === atual;
  const online = d.status === "online";
  const icone = createElement(iconeDoAparelho(d), {
    size: 17,
    className: ativo ? "text-[var(--acento)]" : "text-[var(--texto-fraco)]",
  });

  return (
          <button
            type="button"
            onClick={() => trocar(d.id)}
            aria-pressed={ativo}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors",
              ativo
                ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
            )}
          >
            {icone}
            <span>
              <span className="block text-sm font-medium">{d.nome}</span>
              <span className="flex items-center gap-1 text-[11px] text-[var(--texto-fraco)]">
                {online ? <Wifi size={10} /> : <WifiOff size={10} />}
                {online ? "online" : "offline"}
                {d.local ? ` · ${d.local}` : ""}
              </span>
            </span>
          </button>
  );
}
