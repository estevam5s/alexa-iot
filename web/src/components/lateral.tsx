"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronsLeft, ChevronsRight, Globe, LogOut, Menu, X } from "lucide-react";
import { cn } from "@/components/ui";
import { Marca, MarcaComNome } from "@/components/marca";
import { estaAtivo, GRUPOS_NAV, ITENS_NAV, NAV_PRINCIPAL } from "@/lib/navegacao";

const CHAVE = "painel:lateral-recolhida";

type Resumo = { online: number; total: number };

function Rodape({
  recolhida,
  nome,
  email,
}: {
  recolhida: boolean;
  nome: string;
  email: string;
}) {
  const inicial = nome.charAt(0).toUpperCase();

  return (
    <div className={cn("mt-auto border-t border-[var(--borda)] pt-3", recolhida ? "px-2" : "px-3")}>
      <Link
        href="/"
        title={recolhida ? "Voltar ao site" : undefined}
        className={cn(
          "mb-1 flex items-center gap-3 rounded-lg py-2.5 text-sm text-[var(--texto-fraco)] transition-colors hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]",
          recolhida ? "justify-center px-2" : "px-3",
        )}
      >
        <Globe size={17} className="shrink-0" />
        {!recolhida && "Voltar ao site"}
      </Link>

      <div className={cn("flex items-center gap-3 py-2", recolhida ? "flex-col px-0" : "px-3")}>
        <span
          title={recolhida ? `${nome} · ${email}` : undefined}
          className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--superficie-2)] text-sm font-medium"
        >
          {inicial}
        </span>
        {!recolhida && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{nome}</p>
            <p className="truncate text-xs text-[var(--texto-fraco)]">{email}</p>
          </div>
        )}
        <form action="/auth/sair" method="post">
          <button
            type="submit"
            title="Sair"
            aria-label="Sair da conta"
            className="rounded-lg p-2 text-[var(--texto-fraco)] transition-colors hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]"
          >
            <LogOut size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}

function Itens({
  recolhida,
  aoNavegar,
}: {
  recolhida: boolean;
  aoNavegar?: () => void;
}) {
  const caminho = usePathname();

  return (
    // min-h-0 é o que deixa o overflow funcionar: sem ele um filho flex cresce
    // até o conteúdo e empurra o rodapé para fora da gaveta.
    <nav
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain",
        recolhida ? "px-2" : "px-3",
      )}
    >
      {GRUPOS_NAV.map((grupo) => (
        <div key={grupo.titulo}>
          {!recolhida && (
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--texto-fraco)]">
              {grupo.titulo}
            </p>
          )}
          {recolhida && (
            <div className="mx-2 mb-1 border-t border-[var(--borda)] first:border-0" />
          )}

          <div className="flex flex-col gap-0.5">
            {grupo.itens.map(({ href, rotulo, icone: Icone, descricao }) => {
              const ativo = estaAtivo(caminho, href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={aoNavegar}
                  title={recolhida ? rotulo : descricao}
                  aria-current={ativo ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg py-2.5 text-sm transition-colors",
                    recolhida ? "justify-center px-2" : "px-3",
                    ativo
                      ? "bg-[var(--superficie-2)] font-medium text-[var(--texto)]"
                      : "text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]",
                  )}
                >
                  {/* Marcador na borda: mostra o item ativo mesmo recolhido. */}
                  {ativo && (
                    <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-r bg-[var(--acento)]" />
                  )}
                  <Icone size={17} className={cn("shrink-0", ativo && "text-[var(--acento)]")} />
                  {!recolhida && rotulo}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function BarraLateral({
  nome,
  email,
  resumo,
}: {
  nome: string;
  email: string;
  resumo: Resumo;
}) {
  const [recolhida, setRecolhida] = useState(false);
  const [pronta, setPronta] = useState(false);

  // A preferência é lida depois da montagem: ler no servidor causaria diferença
  // entre o HTML enviado e o que o React monta.
  useEffect(() => {
    setRecolhida(localStorage.getItem(CHAVE) === "1");
    setPronta(true);
  }, []);

  function alternar() {
    setRecolhida((r) => {
      const novo = !r;
      localStorage.setItem(CHAVE, novo ? "1" : "0");
      return novo;
    });
  }

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh flex-col border-r border-[var(--borda)] bg-[var(--superficie)] py-4 lg:flex",
        pronta && "transition-[width] duration-200",
        recolhida ? "w-[68px]" : "w-[252px]",
      )}
    >
      {/*
        Recolhida, a barra tem 68px úteis. Logo e botão cabem lado a lado, mas
        ficam encostados um no outro e desalinhados do resto da coluna, que é
        toda centrada. Empilhados, os dois seguem o mesmo eixo dos ícones de
        navegação e a marca continua servindo de atalho para o painel.
      */}
      <div
        className={cn(
          "mb-4 flex",
          recolhida ? "flex-col items-center gap-2 px-2" : "items-center px-5",
        )}
      >
        <Link
          href="/painel"
          className={cn("flex items-center", !recolhida && "flex-1")}
          title={recolhida ? "AlexaIoT" : undefined}
        >
          {recolhida ? <Marca tamanho={30} /> : <MarcaComNome tamanho={30} />}
        </Link>
        <button
          type="button"
          onClick={alternar}
          title={recolhida ? "Expandir menu" : "Recolher menu"}
          aria-label={recolhida ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!recolhida}
          className="rounded-lg p-2 text-[var(--texto-fraco)] transition-colors hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]"
        >
          {recolhida ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}
        </button>
      </div>

      {/* Estado dos aparelhos, visível de qualquer página. */}
      {!recolhida ? (
        <div className="mx-3 mb-4 flex items-center gap-2 rounded-lg bg-[var(--superficie-2)] px-3 py-2">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              resumo.online > 0 ? "bg-[var(--aceso)]" : "bg-[var(--apagado)]",
            )}
          />
          <span className="text-xs text-[var(--texto-fraco)]">
            {resumo.online} de {resumo.total} {resumo.total === 1 ? "aparelho" : "aparelhos"}{" "}
            online
          </span>
        </div>
      ) : (
        // Recolhida, um ponto sozinho não diz nada. O número cabe e responde a
        // pergunta que o ponto só insinuava.
        <div
          className="mx-2 mb-4 flex items-center justify-center gap-1 rounded-lg bg-[var(--superficie-2)] py-1.5"
          title={`${resumo.online} de ${resumo.total} online`}
        >
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              resumo.online > 0 ? "bg-[var(--aceso)]" : "bg-[var(--apagado)]",
            )}
          />
          <span className="text-[11px] font-medium tabular-nums text-[var(--texto-fraco)]">
            {resumo.online}/{resumo.total}
          </span>
        </div>
      )}

      <Itens recolhida={recolhida} />
      <Rodape recolhida={recolhida} nome={nome} email={email} />
    </aside>
  );
}

/**
 * Menu completo em gaveta, para telas onde a lateral não cabe.
 *
 * A gaveta vai para um portal no body de propósito. O botão vive dentro de um
 * cabeçalho com `backdrop-blur`, e `backdrop-filter` faz do elemento o bloco de
 * contenção dos descendentes `fixed`: a gaveta ficava presa na faixa de 56px do
 * cabeçalho, recortada, com a página aparecendo por trás dos itens.
 */
export function MenuMobile({ nome, email }: { nome: string; email: string }) {
  const [aberto, setAberto] = useState(false);
  const [montado, setMontado] = useState(false);
  const caminho = usePathname();

  // O portal precisa do document, que só existe depois da montagem no cliente.
  useEffect(() => setMontado(true), []);

  // Navegou: fecha a gaveta, senão ela cobre a página de destino.
  useEffect(() => setAberto(false), [caminho]);

  // Gaveta aberta trava a rolagem do fundo, senão a página escorrega atrás.
  useEffect(() => {
    if (!aberto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [aberto]);

  // Esc fecha, como em qualquer diálogo.
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  const gaveta = (
    <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true">
      <div
        className="absolute inset-0 bg-black/60"
        onClick={() => setAberto(false)}
        aria-hidden
      />
      <div className="absolute inset-y-0 left-0 flex h-dvh w-[280px] max-w-[85vw] flex-col border-r border-[var(--borda)] bg-[var(--superficie)] py-4 shadow-2xl">
        <div className="mb-4 flex shrink-0 items-center justify-between px-5">
          <MarcaComNome tamanho={30} />
          <button
            type="button"
            onClick={() => setAberto(false)}
            aria-label="Fechar menu"
            className="rounded-lg p-2 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
          >
            <X size={18} />
          </button>
        </div>

        <Itens recolhida={false} aoNavegar={() => setAberto(false)} />
        <Rodape recolhida={false} nome={nome} email={email} />
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Abrir menu"
        aria-expanded={aberto}
        className="rounded-lg p-2 text-[var(--texto-fraco)] transition-colors hover:bg-[var(--superficie-2)] hover:text-[var(--texto)] lg:hidden"
      >
        <Menu size={20} />
      </button>

      {aberto && montado && createPortal(gaveta, document.body)}
    </>
  );
}

/** Barra fixa no rodapé, com os itens mais usados. */
export function NavegacaoInferior() {
  const caminho = usePathname();
  const principais = ITENS_NAV.filter((i) => NAV_PRINCIPAL.includes(i.href));

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--borda)] bg-[var(--superficie)] lg:hidden">
      <ul className="flex">
        {principais.map(({ href, rotulo, icone: Icone }) => {
          const ativo = estaAtivo(caminho, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[11px] transition-colors",
                  ativo ? "text-[var(--acento)]" : "text-[var(--texto-fraco)]",
                )}
              >
                <Icone size={19} />
                {rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
