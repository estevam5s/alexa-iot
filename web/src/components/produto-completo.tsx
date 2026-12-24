/**
 * Um produto, inteiro, sem nada de servidor.
 *
 * Fica separado da página porque o aplicativo de computador precisa do mesmo
 * conteúdo e não tem App Router: lá a rota é `react-router`, e um componente
 * `async` que recebe `params: Promise<...>` não serve. Com o miolo aqui, os
 * dois lados renderizam exatamente a mesma coisa — que é o combinado deste
 * projeto, e o que o `npm run tipos` do desktop cobra.
 */

import Link from "next/link";
import { Check, FileCode2, Mic, Package, TriangleAlert, Wrench } from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { Comando, FotoMontagem, Passo, Sintoma } from "@/components/montagem";
import CodigoFonte from "@/components/codigo-fonte";
import ExtrasDoAr from "@/components/ar-extras";
import { iconeDoProduto } from "@/lib/icones-produto";
import { codigosDe } from "@/lib/codigos-firmware";
import { gruposDeVoz } from "@/lib/comandos-voz";
import type { Produto } from "@/lib/produtos";

export default function ProdutoCompleto({ produto }: { produto: Produto }) {
  const Icone = iconeDoProduto(produto.icone);
  const codigos = produto.firmware.map(codigosDe).filter((g) => g !== undefined);
  // As frases vêm do mesmo catálogo que a rota da Alexa usa. Uma segunda lista
  // aqui divergiria na primeira correção feita só de um lado.
  const voz = gruposDeVoz(produto.nome.toLowerCase(), produto.tipoVoz).filter(
    (g) => !g.indisponivel,
  );

  return (
    <div className="space-y-8">
      {/* ------------------------------------------------------------- capa */}
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Icone size={22} className="text-[var(--acento)]" />
            {produto.nome}
          </h1>
          <Selo cor={produto.estado === "funcionando" ? "aceso" : "alerta"}>
            {produto.estado === "funcionando" && <Check size={11} />}
            {produto.selo}
          </Selo>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-[var(--texto-fraco)]">{produto.chamada}</p>
      </div>

      {/* ------------------------------------------------------ ficha técnica */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {produto.numeros.map((n) => (
          <Cartao key={n.rotulo}>
            <p className="text-xs text-[var(--texto-fraco)]">{n.rotulo}</p>
            <p className="mt-0.5 text-sm font-medium">{n.valor}</p>
          </Cartao>
        ))}
      </div>

      {/* --------------------------------------------------- a foto e o texto */}
      <section>
        <TituloSecao>Como funciona</TituloSecao>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <Cartao>
            <FotoMontagem
              src={produto.foto}
              alt={produto.fotoAlt}
              legenda={produto.fotoLegenda}
            />
          </Cartao>
          <Cartao className="space-y-3">
            {produto.comoFunciona.map((p) => (
              <p key={p} className="text-sm text-[var(--texto-fraco)]">
                {p}
              </p>
            ))}
          </Cartao>
        </div>
      </section>

      {/* ---------------------------------------------------------- ressalva */}
      <Cartao className="border-[var(--acento)]">
        <p className="flex items-start gap-2 text-sm">
          <TriangleAlert size={16} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>{produto.ressalva}</span>
        </p>
      </Cartao>

      {/* --------------------------------------------------------- materiais */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Package size={13} />
            O que precisa
          </span>
        </TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {produto.materiais.map((m) => (
            <Cartao key={m.item} className="flex items-start gap-3">
              <span
                className={
                  m.obrigatorio
                    ? "mt-1.5 size-2 shrink-0 rounded-full bg-[var(--acento)]"
                    : "mt-1.5 size-2 shrink-0 rounded-full border border-[var(--texto-fraco)]"
                }
              />
              <div className="min-w-0">
                <p className="text-sm font-medium">{m.item}</p>
                <p className="text-xs text-[var(--texto-fraco)]">{m.detalhe}</p>
                {!m.obrigatorio && (
                  <span className="mt-1 inline-block text-[11px] text-[var(--texto-fraco)]">
                    opcional
                  </span>
                )}
              </div>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------- montagem */}
      <section>
        <TituloSecao
          acao={
            <span className="text-xs text-[var(--texto-fraco)]">
              clique no número para marcar
            </span>
          }
        >
          <span className="flex items-center gap-1.5">
            <Wrench size={13} />
            Montagem, passo a passo
          </span>
        </TituloSecao>
        <div className="space-y-3">
          {produto.passos.map((p, i) => (
            <Passo key={p.titulo} numero={i + 1} titulo={p.titulo} confere={p.confere}>
              {p.paragrafos.map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
              {p.comando && <Comando>{p.comando}</Comando>}
            </Passo>
          ))}
        </div>
      </section>

      {/* O ar tem duas montagens possíveis e uma tabela de protocolos; os
          outros dois não têm equivalente disso. */}
      {produto.slug === "ar-condicionado" && <ExtrasDoAr />}

      {/* --------------------------------------------------------------- voz */}
      <section>
        <TituloSecao acao={<Selo>{produto.sinric} no Sinric</Selo>}>
          <span className="flex items-center gap-1.5">
            <Mic size={13} />O que a Alexa entende
          </span>
        </TituloSecao>
        <p className="mb-3 text-sm text-[var(--texto-fraco)]">
          As frases dependem do tipo de device cadastrado no Sinric Pro. Com o tipo errado a
          Alexa responde que não entendeu, e parece problema do aparelho.{" "}
          <Link href="/alexa" className="underline underline-offset-4">
            A lista completa, com diagnóstico
          </Link>
          .
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          {voz.map((g) => (
            <Cartao key={g.id} className="space-y-2">
              <p className="text-sm font-medium">{g.titulo}</p>
              <p className="text-xs text-[var(--texto-fraco)]">{g.descricao}</p>
              <ul className="space-y-1 pt-1">
                {g.frases.slice(0, 4).map((f) => (
                  <li key={f} className="text-sm italic text-[var(--texto-fraco)]">
                    &ldquo;{f}&rdquo;
                  </li>
                ))}
              </ul>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ código */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <FileCode2 size={13} />O firmware
          </span>
        </TituloSecao>
        <Cartao className="mb-3">
          <p className="mb-2 text-sm text-[var(--texto-fraco)]">
            Gravar este produto na placa:
          </p>
          <Comando>{produto.gravar}</Comando>
        </Cartao>

        <div className="space-y-5">
          {codigos.map((g) => (
            <div key={g.pasta}>
              <p className="text-sm font-medium">{g.titulo}</p>
              {g.resumo && <p className="mb-2 text-xs text-[var(--texto-fraco)]">{g.resumo}</p>}
              <div className="space-y-2">
                {g.arquivos.map((a) => (
                  <CodigoFonte
                    key={a.caminho}
                    titulo={a.nome}
                    caminho={a.caminho}
                    codigo={a.codigo}
                    linhas={a.linhas}
                    redigido={a.redigido}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------- diagnóstico */}
      <section>
        <TituloSecao>Quando não funciona</TituloSecao>
        <Cartao className="py-0">
          {produto.sintomas.map((s) => (
            <Sintoma key={s.titulo} titulo={s.titulo}>
              <p>
                <span className="font-medium text-[var(--texto)]">Causa provável: </span>
                {s.causa}
              </p>
              <p>
                <span className="font-medium text-[var(--texto)]">O que fazer: </span>
                {s.solucao}
              </p>
            </Sintoma>
          ))}
        </Cartao>
      </section>
    </div>
  );
}
