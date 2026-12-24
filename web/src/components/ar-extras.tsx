/**
 * As seções que só o ar-condicionado tem.
 *
 * Os produtos compartilham a página genérica — capa, ficha, materiais,
 * passos, voz, código e diagnóstico. O ar tem mais: duas montagens possíveis
 * que levam a resultados MUITO diferentes, e a escolha precisa ser feita antes
 * de comprar peça. Uma lista de itens não daria conta dessa decisão, e enfiar
 * isso na página genérica obrigaria os outros dois a carregarem um `if` que
 * nunca é verdade para eles.
 */

import { Check, FileCode2, TriangleAlert, X } from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { Comando, FotoMontagem, Passo, Sintoma } from "@/components/montagem";
import {
  ARQUIVOS,
  CAMINHOS,
  MATERIAIS_AR_RELE,
  PASSOS_AR_RELE,
  PASSOS_RAPIDOS,
  PROTOCOLOS,
  SINTOMAS_AR_RELE,
} from "@/lib/ar-condicionado";

export default function ExtrasDoAr() {
  return (
    <>
    <section>
      <TituloSecao>Dois caminhos, e a escolha vem antes da compra</TituloSecao>
      <div className="grid gap-4 lg:grid-cols-2">
        {CAMINHOS.map((c) => (
          <Cartao key={c.id} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="font-medium">{c.nome}</span>
              <Selo cor={c.id === "ir" ? "aceso" : "neutro"}>
                {c.id === "ir" ? "recomendado" : "limitado"}
              </Selo>
            </div>
            <p className="text-sm text-[var(--texto-fraco)]">{c.resumo}</p>

            <ul className="space-y-1 text-sm">
              {c.controla.map((x) => (
                <li key={x} className="flex items-start gap-2">
                  <Check size={14} className="mt-0.5 shrink-0 text-[var(--aceso)]" />
                  {x}
                </li>
              ))}
              {c.naoControla.map((x) => (
                <li key={x} className="flex items-start gap-2 text-[var(--texto-fraco)]">
                  <X size={14} className="mt-0.5 shrink-0 text-[var(--perigo)]" />
                  {x}
                </li>
              ))}
            </ul>

            <p className="text-xs text-[var(--texto-fraco)]">{c.quandoUsar}</p>

            {c.imagem && (
              <FotoMontagem
                src={c.imagem}
                alt="Ligação do ar-condicionado por relé: ESP32, módulo relé e a rede elétrica"
                legenda="Caminho por relé: o ESP32 só corta e devolve a energia. Repare que não há nada entre o relé e o aparelho além da fase — é por isso que temperatura e modo ficam de fora."
              />
            )}
          </Cartao>
        ))}
      </div>
    </section>


    <section>
      <TituloSecao>Do zero ao primeiro comando</TituloSecao>
      <div className="space-y-3">
        {PASSOS_RAPIDOS.map((p, i) => (
          <Cartao key={p.titulo} className="space-y-2">
            <p className="text-sm font-medium">
              <span className="mr-2 tabular-nums text-[var(--acento)]">{i + 1}.</span>
              {p.titulo}
            </p>
            <Comando>{p.comando}</Comando>
            <p className="text-sm text-[var(--texto-fraco)]">{p.detalhe}</p>
          </Cartao>
        ))}
      </div>
    </section>


    <section>
      <TituloSecao>Protocolos que a biblioteca conhece</TituloSecao>
      <Cartao className="space-y-3">
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <b>Marca não determina protocolo.</b> Um ar da Green pode falar GREE, COOLIX ou
            outro — aparelhos vendidos aqui são remarcados e trocam de placa entre lotes.
            Descubra com o sketch, nunca assuma pelo nome.
          </span>
        </p>
        <dl className="space-y-2 text-sm">
          {PROTOCOLOS.map((p) => (
            <div key={p.nome} className="flex flex-wrap justify-between gap-2">
              <dt className="font-mono text-[13px]">{p.nome}</dt>
              <dd className="text-[var(--texto-fraco)]">{p.cobre}</dd>
            </div>
          ))}
        </dl>
      </Cartao>
    </section>


    <section>
      <TituloSecao>Montagem por relé, se for o seu caso</TituloSecao>
      <Cartao className="mb-3">
        <ul className="space-y-1.5 text-sm">
          {MATERIAIS_AR_RELE.map((m) => (
            <li key={m.item} className="flex flex-wrap items-baseline gap-2">
              <span className="font-medium">{m.item}</span>
              <span className="text-[var(--texto-fraco)]">— {m.detalhe}</span>
            </li>
          ))}
        </ul>
      </Cartao>
      <div className="space-y-3">
        {PASSOS_AR_RELE.map((p, i) => (
          <Passo key={p.titulo} numero={i + 1} titulo={p.titulo} confere={p.confere}>
            {p.paragrafos.map((texto) => (
              <p key={texto}>{texto}</p>
            ))}
            {p.comando && <Comando>{p.comando}</Comando>}
          </Passo>
        ))}
        {SINTOMAS_AR_RELE.map((s) => (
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
      </div>
    </section>


    <section>
      <TituloSecao>Onde as coisas estão</TituloSecao>
      <Cartao>
        <dl className="space-y-2 text-sm">
          {ARQUIVOS.map((a) => (
            <div key={a.caminho} className="flex flex-wrap justify-between gap-2">
              <dt className="flex items-center gap-2 font-mono text-[12.5px]">
                <FileCode2 size={13} className="shrink-0 text-[var(--texto-fraco)]" />
                {a.caminho}
              </dt>
              <dd className="text-[var(--texto-fraco)]">{a.papel}</dd>
            </div>
          ))}
        </dl>
      </Cartao>
    </section>
    </>
  );
}
