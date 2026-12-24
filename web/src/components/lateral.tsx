"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronsLeft, ChevronsRight, Globe, LogOut, Menu, X } from "lucide-react";
import { cn } from "@/components/ui";
import { Marca, MarcaComNome } from "@/components/marca";
import { iconeDoAparelho } from "@/components/seletor-dispositivo";
import { agruparPorComodo, valeAgrupar } from "@/lib/comodos";
import {
  estaAtivo,
  GRUPOS_NAV,
  ITENS_NAV,
  NAV_PRINCIPAL,
  type ItemNav,
} from "@/lib/navegacao";

const CHAVE = "painel:lateral-recolhida";

/** O que a lateral precisa saber de cada aparelho. */
export type AparelhoNaLateral = {
  id: string;
  nome: string;
  slug: string;
  saida: "rele" | "ws2812";
  status: string;
  ligado: boolean;
  local: string | null;
};

/**
 * Os aparelhos, com nome e estado, direto na lateral.
 *
 * Aqui havia um "1 de 3 aparelhos online". A frase é verdadeira e inútil: ela
 * não diz qual dos três, e essa é justamente a pergunta de quem tem mais de uma
 * placa na bancada. Já custou horas de diagnóstico — a placa no cabo estava com
 * o firmware de outro projeto e a tela não tinha como contar isso.
 *
 * Cada linha leva para o painel daquele aparelho, então a lateral também virou
 * o caminho mais curto para trocar de aparelho de qualquer página.
 */
function Aparelhos({
  aparelhos,
  recolhida,
  aoNavegar,
}: {
  aparelhos: AparelhoNaLateral[];
  recolhida: boolean;
  aoNavegar?: () => void;
}) {
  const busca = useSearchParams();
  const caminho = usePathname();
  const escolhido = busca.get("d");

  const mostrarComodos = valeAgrupar(aparelhos);
  const agrupado = mostrarComodos
    ? agruparPorComodo(aparelhos)
    : [{ rotulo: "", comodo: undefined, itens: aparelhos }];

  if (aparelhos.length === 0) return null;

  return (
    <div className={cn("mb-3", recolhida ? "px-2" : "px-3")}>
      {!recolhida && (
        <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--texto-fraco)]">
          Aparelhos
        </p>
      )}

      {/* Agrupado por cômodo quando há mais de um — com dois ar-condicionados
          numa casa, o nome sozinho deixa de responder "qual deles". Com poucos
          aparelhos os cabeçalhos custariam mais espaço do que resolvem, e é o
          que `valeAgrupar` decide. */}
      <div className="flex flex-col gap-0.5">
        {agrupado.map((grupo) => (
          <div key={grupo.rotulo} className="flex flex-col gap-0.5">
            {mostrarComodos && !recolhida && (
              <p className="mt-2 px-3 text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--texto-fraco)] first:mt-0">
                {grupo.rotulo}
              </p>
            )}
            {mostrarComodos && recolhida && (
              <span className="mx-auto my-1.5 h-px w-4 bg-[var(--borda)] first:hidden" />
            )}
            {grupo.itens.map((a) => {
          const Icone = iconeDoAparelho(a);
          const online = a.status === "online";
          // Só marca como selecionado quem está numa página que de fato
          // responde ao `?d=`; no resto, destacar um aparelho seria mentira.
          const ativo = escolhido === a.id && caminho !== "/";

          return (
            <Link
              key={a.id}
              href={`/painel?d=${a.id}`}
              onClick={aoNavegar}
              title={`${a.nome} · ${online ? "online" : "offline"}${a.local ? ` · ${a.local}` : ""}`}
              className={cn(
                "group flex items-center gap-2.5 rounded-lg py-1.5 transition-colors",
                recolhida ? "justify-center px-2" : "px-3",
                ativo
                  ? "bg-[var(--superficie-2)]"
                  : "hover:bg-[var(--superficie-2)]",
              )}
            >
              <span className="relative shrink-0">
                <Icone
                  size={16}
                  className={online ? "text-[var(--texto)]" : "text-[var(--texto-fraco)]"}
                />
                {/* O ponto encostado no ícone: recolhida, é a única informação
                    de estado que ainda cabe. */}
                <span
                  className={cn(
                    "absolute -right-1 -top-0.5 size-1.5 rounded-full ring-2 ring-[var(--superficie)]",
                    online ? "bg-[var(--aceso)]" : "bg-[var(--apagado)]",
                  )}
                />
              </span>

              {!recolhida && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-[var(--texto)]">
                    {a.nome}
                  </span>
                  <span className="block truncate text-[10.5px] text-[var(--texto-fraco)]">
                    {online ? (a.ligado ? "ligado" : "desligado") : "offline"}
                    {a.local ? ` · ${a.local}` : ""}
                  </span>
                </span>
              )}
            </Link>
          );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function Rodape({
  recolhida,
  nome,
  email,
  avatar,
}: {
  recolhida: boolean;
  nome: string;
  email: string;
  avatar?: string | null;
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
          className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--superficie-2)] text-sm font-medium"
        >
          {avatar ? (
            <Image
              src={avatar}
              alt=""
              width={32}
              height={32}
              unoptimized
              className="size-8 object-cover"
            />
          ) : (
            inicial
          )}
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

/**
 * Um item da navegação, e os filhos dele quando existem.
 *
 * Os três produtos aparecem recuados sob "Os três projetos" em vez de virarem
 * três itens soltos: a lateral já tem catorze linhas, e três a mais sem
 * hierarquia esconderiam que eles são o mesmo assunto. Recolhida, os filhos
 * somem — 68px não comportam recuo, e os ícones deles ficariam indistinguíveis
 * dos de primeiro nível.
 */
function ItemComFilhos({
  item,
  caminho,
  recolhida,
  aoNavegar,
}: {
  item: ItemNav;
  caminho: string;
  recolhida: boolean;
  aoNavegar?: () => void;
}) {
  const { href, rotulo, icone: Icone, descricao, filhos } = item;
  const ativo = estaAtivo(caminho, href);
  // Com filhos, o pai só se marca quando ele mesmo está aberto: senão os dois
  // acendem juntos e não dá para ver em qual produto se está.
  const destacado = filhos ? caminho === href : ativo;

  return (
    <>
      <Link
        href={href}
        onClick={aoNavegar}
        title={recolhida ? rotulo : descricao}
        aria-current={destacado ? "page" : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg py-2 text-sm transition-colors",
          recolhida ? "justify-center px-2" : "px-3",
          destacado
            ? "bg-[var(--superficie-2)] font-medium text-[var(--texto)]"
            : "text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]",
        )}
      >
        {/* Marcador na borda: mostra o item ativo mesmo recolhido. */}
        {destacado && (
          <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-r bg-[var(--acento)]" />
        )}
        <Icone size={17} className={cn("shrink-0", ativo && "text-[var(--acento)]")} />
        {!recolhida && rotulo}
      </Link>

      {filhos && !recolhida && (
        <div className="ml-[26px] flex flex-col gap-0.5 border-l border-[var(--borda)] pl-2">
          {filhos.map((f) => {
            const FilhoIcone = f.icone;
            const filhoAtivo = estaAtivo(caminho, f.href);
            return (
              <Link
                key={f.href}
                href={f.href}
                onClick={aoNavegar}
                title={f.descricao}
                aria-current={filhoAtivo ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] transition-colors",
                  filhoAtivo
                    ? "bg-[var(--superficie-2)] font-medium text-[var(--texto)]"
                    : "text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]",
                )}
              >
                <FilhoIcone
                  size={15}
                  className={cn("shrink-0", filhoAtivo && "text-[var(--acento)]")}
                />
                {f.rotulo}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

function Itens({
  recolhida,
  aoNavegar,
  admin,
}: {
  recolhida: boolean;
  aoNavegar?: () => void;
  admin: boolean;
}) {
  const caminho = usePathname();

  return (
    // min-h-0 é o que deixa o overflow funcionar: sem ele um filho flex cresce
    // até o conteúdo e empurra o rodapé para fora da gaveta.
    <nav
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain",
        recolhida ? "px-2" : "px-3",
      )}
    >
      {GRUPOS_NAV.map((grupo) => {
        const itens = grupo.itens.filter((i) => !i.soAdmin || admin);
        if (itens.length === 0) return null;
        return (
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
            {itens.map((item) => (
              <ItemComFilhos
                key={item.href}
                item={item}
                caminho={caminho}
                recolhida={recolhida}
                aoNavegar={aoNavegar}
              />
            ))}
          </div>
        </div>
        );
      })}
    </nav>
  );
}

export function BarraLateral({
  nome,
  email,
  avatar,
  aparelhos,
  admin,
}: {
  nome: string;
  email: string;
  avatar?: string | null;
  aparelhos: AparelhoNaLateral[];
  admin: boolean;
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
          "mb-3 flex",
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

      <Aparelhos aparelhos={aparelhos} recolhida={recolhida} />

      <Itens recolhida={recolhida} admin={admin} />
      <Rodape recolhida={recolhida} nome={nome} email={email} avatar={avatar} />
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
export function MenuMobile({
  nome,
  email,
  avatar,
  aparelhos,
  admin,
}: {
  nome: string;
  email: string;
  avatar?: string | null;
  aparelhos: AparelhoNaLateral[];
  admin: boolean;
}) {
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

        <Aparelhos
          aparelhos={aparelhos}
          recolhida={false}
          aoNavegar={() => setAberto(false)}
        />
        <Itens recolhida={false} admin={admin} aoNavegar={() => setAberto(false)} />
        <Rodape recolhida={false} nome={nome} email={email} avatar={avatar} />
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
