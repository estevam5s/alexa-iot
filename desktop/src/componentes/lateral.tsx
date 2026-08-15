import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronsLeft, ChevronsRight, Globe, LogOut, Power } from "lucide-react";
import { cn } from "@/components/ui";
import { Marca, MarcaComNome } from "@/components/marca";
import { GRUPOS_NAV, estaAtivo } from "@/lib/navegacao";
import { useSessao } from "../lib/sessao";
import { useDados } from "../lib/dados";
import { abrirExterno } from "../lib/area-de-trabalho";

/**
 * Barra lateral da janela.
 *
 * As rotas, os rótulos, os ícones e o agrupamento vêm de `@/lib/navegacao`, o
 * mesmo módulo que desenha o menu do painel: acrescentar uma rota lá faz ela
 * aparecer aqui sem tocar neste arquivo.
 *
 * O que não dá para reaproveitar é o comportamento. A lateral do painel sai da
 * conta por um formulário que faz POST numa rota do servidor, e o topo dela
 * encosta na barra de endereço do navegador. Numa janela, sair é uma chamada
 * local e o topo precisa desviar do semáforo do macOS.
 */

const CHAVE = "alexaiot:lateral-recolhida";

export default function Lateral() {
  const [recolhida, setRecolhida] = useState(() => localStorage.getItem(CHAVE) === "1");
  const { nome, email, sair } = useSessao();
  const { dispositivos } = useDados();
  const caminho = useLocation().pathname;

  const online = dispositivos.filter((d) => d.status === "online").length;

  useEffect(() => {
    localStorage.setItem(CHAVE, recolhida ? "1" : "0");
  }, [recolhida]);

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-[var(--borda)] bg-[var(--superficie)] pb-4 transition-[width] duration-200",
        recolhida ? "w-[68px]" : "w-[236px]",
      )}
      // O semáforo do macOS flutua sobre o conteúdo; sem este respiro os botões
      // ficariam por cima do logo.
      style={{ paddingTop: "calc(var(--altura-titulo) + 1rem)" }}
    >
      {/* Arrastar pela lateral move a janela, como em qualquer aplicativo. */}
      {/*
        Recolhida a barra tem 68px e sobram 52 úteis; logo e botão lado a lado
        pedem 65 e um acabava por cima do outro. Empilhados, cada um fica no
        seu lugar.
      */}
      <div
        data-tauri-drag-region
        className={cn(
          "mb-4 flex",
          recolhida ? "flex-col items-center gap-2 px-2" : "items-center px-4",
        )}
      >
        {recolhida ? (
          <Marca tamanho={30} />
        ) : (
          <span className="flex-1">
            <MarcaComNome tamanho={28} />
          </span>
        )}
        <button
          type="button"
          onClick={() => setRecolhida((r) => !r)}
          title={recolhida ? "Expandir menu" : "Recolher menu"}
          aria-label={recolhida ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!recolhida}
          className="rounded-lg p-2 text-[var(--texto-fraco)] transition-colors hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]"
        >
          {recolhida ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
        </button>
      </div>

      {!recolhida ? (
        <div className="mx-3 mb-4 flex items-center gap-2 rounded-lg bg-[var(--superficie-2)] px-3 py-2">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              online > 0 ? "bg-[var(--aceso)] pulsando" : "bg-[var(--apagado)]",
            )}
          />
          <span className="truncate text-xs text-[var(--texto-fraco)]">
            {online} de {dispositivos.length}{" "}
            {dispositivos.length === 1 ? "aparelho" : "aparelhos"} online
          </span>
        </div>
      ) : (
        <div
          className="mx-2 mb-4 flex items-center justify-center gap-1 rounded-lg bg-[var(--superficie-2)] py-1.5"
          title={`${online} de ${dispositivos.length} online`}
        >
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              online > 0 ? "bg-[var(--aceso)] pulsando" : "bg-[var(--apagado)]",
            )}
          />
          <span className="text-[11px] font-medium tabular-nums text-[var(--texto-fraco)]">
            {online}/{dispositivos.length}
          </span>
        </div>
      )}

      <nav
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto",
          recolhida ? "px-2" : "px-3",
        )}
      >
        {GRUPOS_NAV.map((grupo, iGrupo) => (
          <div key={grupo.titulo}>
            {!recolhida ? (
              <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--texto-fraco)]">
                {grupo.titulo}
              </p>
            ) : (
              <div className="mx-2 mb-1 border-t border-[var(--borda)] first:border-0" />
            )}

            <div className="flex flex-col gap-0.5">
              {grupo.itens.map(({ href, rotulo, icone: Icone, descricao }, i) => {
                const ativo = estaAtivo(caminho, href);
                return (
                  <NavLink
                    key={href}
                    to={href}
                    title={recolhida ? rotulo : descricao}
                    style={{ animationDelay: `${(iGrupo * 4 + i) * 18}ms` }}
                    className={cn(
                      "item-lateral group relative flex items-center gap-3 rounded-lg py-2 text-sm transition-colors",
                      recolhida ? "justify-center px-2" : "px-3",
                      ativo
                        ? "bg-[var(--superficie-2)] font-medium text-[var(--texto)]"
                        : "text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]",
                    )}
                  >
                    {ativo && (
                      <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-r bg-[var(--acento)]" />
                    )}
                    <Icone size={16} className={cn("shrink-0", ativo && "text-[var(--acento)]")} />
                    {!recolhida && rotulo}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div
        className={cn(
          "mt-auto border-t border-[var(--borda)] pt-3",
          recolhida ? "px-2" : "px-3",
        )}
      >
        <button
          type="button"
          onClick={() => abrirExterno("https://iot-fita-led.vercel.app")}
          title={recolhida ? "Abrir o painel no navegador" : undefined}
          className={cn(
            "mb-1 flex w-full items-center gap-3 rounded-lg py-2 text-sm text-[var(--texto-fraco)] transition-colors hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]",
            recolhida ? "justify-center px-2" : "px-3",
          )}
        >
          <Globe size={16} className="shrink-0" />
          {!recolhida && "Abrir no navegador"}
        </button>

        <div className={cn("flex items-center gap-3 py-1", recolhida ? "flex-col px-0" : "px-3")}>
          <span
            title={recolhida ? `${nome} · ${email}` : undefined}
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--superficie-2)] text-sm font-medium"
          >
            {(nome || email).charAt(0).toUpperCase()}
          </span>
          {!recolhida && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{nome}</p>
              <p className="truncate text-xs text-[var(--texto-fraco)]">{email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void sair()}
            title="Sair da conta"
            aria-label="Sair da conta"
            className="rounded-lg p-2 text-[var(--texto-fraco)] transition-colors hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]"
          >
            {recolhida ? <Power size={15} /> : <LogOut size={15} />}
          </button>
        </div>
      </div>
    </aside>
  );
}
