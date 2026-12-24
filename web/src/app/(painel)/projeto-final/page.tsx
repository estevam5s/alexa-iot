import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Box,
  Boxes,
  CircuitBoard,
  Download,
  FileCode,
  Info,
  Package,
  Printer,
  Ruler,
  Sparkles,
  TriangleAlert,
  Wrench,
  Zap,
} from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { Comando, Passo } from "@/components/montagem";
import MaqueteCaixa from "@/components/maquete-caixa";
import { EsquemaEletrico, MapaDaPlaca } from "@/components/esquema-placa";
import {
  CAIXA,
  CAIXAS,
  COMPONENTES,
  CUSTO_TOTAL,
  IMPRESSAO,
  LIGACOES,
  PASSOS_SOLDA,
  PECAS,
  POR_QUE_SAIR_DA_PROTOBOARD,
} from "@/lib/projeto-final";

export const metadata: Metadata = { title: "Projeto final" };

export default function PaginaProjetoFinal() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Package size={22} className="text-[var(--acento)]" />
          Projeto final
        </h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          Placa soldada dentro de uma caixa impressa. A protoboard serviu para descobrir se a
          ideia funcionava; daqui em diante ela é o que impede o projeto de ser um produto.
        </p>
      </div>

      {/* ------------------------------------------------ as três caixas */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Boxes size={13} />
            Uma caixa por projeto
          </span>
        </TituloSecao>
        <p className="mb-4 max-w-3xl text-sm text-[var(--texto-fraco)]">
          Esta página descrevia uma caixa só, e ela era a da fita. Com mais de um produto isso
          deixou de bastar por um motivo que não é de acabamento: na caixa da cafeteira e na
          da cortina passa <b className="text-[var(--texto)]">127 V</b>, e aí ela deixa de ser
          invólucro e vira o que separa a rede elétrica de quem encosta. O restante desta
          página detalha a primeira, que é a única com STL gerado e malha conferida.
        </p>
        <div className="grid gap-4 lg:grid-cols-3">
          {CAIXAS.map((c) => (
            <Cartao key={c.slug} className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">{c.nome}</h3>
                  <p className="mt-0.5 text-xs text-[var(--texto-fraco)]">{c.placa}</p>
                </div>
                <Selo cor={c.estado === "gerada" ? "aceso" : "neutro"}>
                  {c.estado === "gerada" ? "STL conferido" : "dimensionada"}
                </Selo>
              </div>

              <p className="text-[13px] leading-relaxed text-[var(--texto-fraco)]">{c.porque}</p>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-[var(--borda)] pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--texto-fraco)]">externo</dt>
                  <dd className="font-mono">
                    {c.externoLargura}×{c.externoProfundidade}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--texto-fraco)]">altura</dt>
                  <dd className="font-mono">{c.alturaFechada} mm</dd>
                </div>
                <div className="col-span-2 flex justify-between gap-2">
                  <dt className="text-[var(--texto-fraco)]">PLA estimado</dt>
                  <dd className="font-mono">{c.gramasPla} g</dd>
                </div>
              </dl>

              <ul className="space-y-1.5">
                {c.diferencas.map((d) => (
                  <li key={d} className="flex gap-2 text-xs text-[var(--texto-fraco)]">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--acento)]" />
                    {d}
                  </li>
                ))}
              </ul>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ por que sair */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Sparkles size={13} />O que muda ao sair da protoboard
          </span>
        </TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {POR_QUE_SAIR_DA_PROTOBOARD.map((p) => (
            <Cartao key={p.titulo}>
              <p className="text-sm font-medium">{p.titulo}</p>
              <p className="mt-1 text-[13px] text-[var(--texto-fraco)]">{p.texto}</p>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ maquete */}
      <section>
        <TituloSecao
          acao={
            <span className="text-xs text-[var(--texto-fraco)]">
              arraste para girar, role para aproximar
            </span>
          }
        >
          <span className="flex items-center gap-1.5">
            <Box size={13} />
            Como fica montado, por dentro
          </span>
        </TituloSecao>
        <Cartao>
          <p className="mb-4 text-sm text-[var(--texto-fraco)]">
            A caixa aberta em camadas, na ordem em que cada peça entra. Clique numa peça para
            isolá-la, ou feche a vista explodida para ver o aparelho pronto.
          </p>
          <MaqueteCaixa />
        </Cartao>
      </section>

      {/* ------------------------------------------------ medidas */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Ruler size={13} />
            Medidas da caixa
          </span>
        </TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              r: "Externo",
              v: `${CAIXA.externoLargura} × ${CAIXA.externoProfundidade} × ${CAIXA.alturaFechada} mm`,
              n: "fechada, com a tampa",
            },
            {
              r: "Interno",
              v: `${CAIXA.internoLargura} × ${CAIXA.internoProfundidade} mm`,
              n: `${CAIXA.alturaLivre} mm livres acima da placa`,
            },
            {
              r: "Parede",
              v: `${CAIXA.parede} mm`,
              n: "sai maciça em bico de 0,4 mm",
            },
            {
              r: "Material",
              v: `${CAIXA.gramasPla} g de PLA`,
              n: `${CAIXA.volumeBase + CAIXA.volumeTampa} cm³ nas duas peças`,
            },
          ].map((m) => (
            <Cartao key={m.r}>
              <p className="text-xs text-[var(--texto-fraco)]">{m.r}</p>
              <p className="text-lg font-semibold tabular-nums">{m.v}</p>
              <p className="text-xs text-[var(--texto-fraco)]">{m.n}</p>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ arquivos */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Printer size={13} />
            Arquivos para a impressora
          </span>
        </TituloSecao>

        <Cartao className="mb-3">
          <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
            <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              A impressora não recebe o modelo: ela recebe G-code, que sai do seu fatiador. O
              caminho é baixar o <span className="font-medium">.stl</span>, abrir no
              PrusaSlicer, Cura, Orca ou Bambu Studio com os ajustes da tabela abaixo, e mandar
              fatiar. O <span className="font-medium">.scad</span> só é necessário se você
              quiser mudar alguma medida.
            </span>
          </p>
        </Cartao>

        <div className="grid gap-3 sm:grid-cols-2">
          {PECAS.map((p) => (
            <Cartao key={p.arquivo} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{p.nome}</p>
                  <p className="mt-0.5 text-[13px] text-[var(--texto-fraco)]">{p.descricao}</p>
                </div>
                <Selo cor="alerta">{p.gramas} g</Selo>
              </div>
              <p className="text-xs text-[var(--texto-fraco)]">{p.tempo} de impressão</p>
              <a
                href={`/impressao3d/${p.arquivo}`}
                download
                className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--texto)] bg-[var(--texto)] px-3.5 py-2 text-sm font-medium text-[var(--fundo)] transition-opacity hover:opacity-90"
              >
                <Download size={15} />
                {p.arquivo}
              </a>
            </Cartao>
          ))}
        </div>

        <Cartao className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm">
            <FileCode size={16} className="text-[var(--acento)]" />
            <span>
              <span className="font-medium">caixa.scad</span> — o modelo paramétrico, para
              trocar de placa ilhada ou mexer nos entalhes.
            </span>
          </p>
          <a
            href="/impressao3d/caixa.scad"
            download
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--borda)] px-3.5 py-2 text-sm transition-colors hover:border-[var(--texto)]"
          >
            <Download size={14} />
            Baixar o código
          </a>
        </Cartao>

        <div className="mt-4">
          <p className="mb-2 text-sm font-medium">Ajustes de fatiamento</p>
          <Cartao className="py-0">
            {IMPRESSAO.map((a, i) => (
              <div
                key={a.item}
                className={
                  i === 0
                    ? "flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-4"
                    : "flex flex-col gap-1 border-t border-[var(--borda)] py-3 sm:flex-row sm:items-baseline sm:gap-4"
                }
              >
                <span className="w-full shrink-0 text-sm font-medium sm:w-44">{a.item}</span>
                <span className="w-full shrink-0 text-sm text-[var(--acento)] sm:w-52">
                  {a.valor}
                </span>
                <span className="flex-1 text-[13px] text-[var(--texto-fraco)]">{a.nota}</span>
              </div>
            ))}
          </Cartao>
        </div>

        <Cartao className="mt-3">
          <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
            <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            Todas as aberturas são entalhes abertos no topo das paredes, e não furos no meio
            delas. Furo no meio de parede vertical obriga a impressora a fazer ponte sobre o
            vão, o que numa parede de 2,5 mm sai torto. Entalhe imprime perfeito, e a tampa
            fecha por cima cumprindo o mesmo papel.
          </p>
        </Cartao>
      </section>

      {/* ------------------------------------------------ circuito */}
      <section>
        <TituloSecao>
          <span className="flex items-center gap-1.5">
            <Zap size={13} />O circuito definitivo
          </span>
        </TituloSecao>
        <Cartao>
          <p className="mb-4 text-sm text-[var(--texto-fraco)]">
            Duas diferenças em relação ao protótipo. O regulador tira os 5 V do próprio 12 V da
            fonte, o que elimina o cabo USB; e o buffer entrega o dado em 5 V, que é o nível
            que a WS2811 reconhece com folga em vez de na margem.
          </p>
          <EsquemaEletrico />
        </Cartao>
      </section>

      {/* ------------------------------------------------ componentes */}
      <section>
        <TituloSecao
          acao={<span className="text-xs text-[var(--texto-fraco)]">{CUSTO_TOTAL}</span>}
        >
          <span className="flex items-center gap-1.5">
            <CircuitBoard size={13} />
            Lista de componentes
          </span>
        </TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {COMPONENTES.map((c) => (
            <Cartao key={c.ref} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium">{c.item}</p>
                <Selo>{c.ref}</Selo>
              </div>
              <p className="text-[13px] text-[var(--texto-fraco)]">{c.papel}</p>
              {c.atencao && (
                <p className="flex items-start gap-1.5 text-[13px] text-[var(--acento)]">
                  <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                  {c.atencao}
                </p>
              )}
              <p className="text-xs text-[var(--texto-fraco)]">{c.preco}</p>
            </Cartao>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ mapa da placa */}
      <section>
        <TituloSecao>Onde cada peça fica na placa</TituloSecao>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,auto)_minmax(0,1fr)]">
          <Cartao>
            <MapaDaPlaca />
          </Cartao>
          <Cartao className="py-0">
            <p className="border-b border-[var(--borda)] py-3 text-sm font-medium">
              Todas as ligações, para conferir contra a placa
            </p>
            {LIGACOES.map((l, i) => (
              <div
                key={`${l.de}-${i}`}
                className="flex flex-col gap-0.5 border-b border-[var(--borda)] py-2.5 last:border-0"
              >
                <p className="flex flex-wrap items-baseline gap-1.5 text-[13px]">
                  <span className="font-mono font-medium">{l.de}</span>
                  <span className="text-[var(--texto-fraco)]">→</span>
                  <span className="font-mono font-medium">{l.para}</span>
                  {l.grossa && <Selo cor="alerta">fio 20 AWG</Selo>}
                </p>
                <p className="text-xs text-[var(--texto-fraco)]">{l.nota}</p>
              </div>
            ))}
          </Cartao>
        </div>
      </section>

      {/* ------------------------------------------------ solda */}
      <section>
        <TituloSecao
          acao={
            <span className="text-xs text-[var(--texto-fraco)]">clique no número para marcar</span>
          }
        >
          <span className="flex items-center gap-1.5">
            <Wrench size={13} />
            Montagem, passo a passo
          </span>
        </TituloSecao>
        <div className="space-y-3">
          {PASSOS_SOLDA.map((p, i) => (
            <Passo key={p.titulo} numero={i + 1} titulo={p.titulo} confere={p.confere}>
              {p.perigo && (
                <p className="flex items-start gap-2 font-medium text-[var(--perigo)]">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  Errar aqui custa um componente, não cinco minutos.
                </p>
              )}
              {p.paragrafos.map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
              {p.comando && <Comando>{p.comando}</Comando>}
            </Passo>
          ))}
        </div>
      </section>

      <Cartao>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Info size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            O firmware não muda: é o mesmo de{" "}
            <Link href="/hardware" className="underline underline-offset-4">
              Ligação
            </Link>
            . Só o GPIO continua sendo o 13, e a configuração continua chegando pelo painel. O
            que mudou foi a forma física do que já funcionava.
          </span>
        </p>
      </Cartao>
    </div>
  );
}
