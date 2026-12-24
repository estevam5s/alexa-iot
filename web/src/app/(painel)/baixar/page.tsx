import type { Metadata } from "next";
import {
  Apple,
  ArrowDownToLine,
  Beer,
  Check,
  Clock,
  Container,
  Download,
  ExternalLink,
  GitBranch,
  Monitor,
  Package,
  PackageOpen,
  QrCode,
  Smartphone,
  SquareChevronRight,
  SquareTerminal,
  TriangleAlert,
} from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { Comando } from "@/components/montagem";
import {
  ARQUIVOS_DESKTOP,
  ATALHOS_INSTALACAO,
  INSTALACOES,
  PASSOS_APK,
  PLATAFORMAS,
  type Plataforma,
} from "@/lib/downloads";

export const metadata: Metadata = { title: "Baixar o app" };

const ICONES: Record<string, typeof Smartphone> = {
  android: Smartphone,
  "expo-go": QrCode,
  ios: Apple,
  desktop: Monitor,
};

/**
 * Ícone de cada forma de instalar.
 *
 * A lucide não tem marca de Docker nem de Homebrew, e não vale trazer uma
 * biblioteca de logotipos inteira por nove ícones. O contêiner e o chope são
 * as metáforas que as duas ferramentas já usam nos próprios logotipos, então a
 * leitura funciona mesmo sem o desenho oficial.
 */
const ICONES_INSTALACAO: Record<string, typeof Smartphone> = {
  docker: Container,
  git: GitBranch,
  wget: Download,
  curl: ArrowDownToLine,
  apt: Package,
  dnf: PackageOpen,
  powershell: SquareTerminal,
  cmd: SquareChevronRight,
  homebrew: Beer,
};

function CartaoPlataforma({ p }: { p: Plataforma }) {
  const Icone = ICONES[p.id] ?? Download;
  const disponivel = p.estado === "disponivel";

  return (
    <Cartao
      className={
        disponivel ? "flex flex-col gap-3" : "flex flex-col gap-3 opacity-70"
      }
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--superficie-2)]">
            <Icone size={17} className={disponivel ? "text-[var(--acento)]" : undefined} />
          </span>
          <span>
            <span className="block font-semibold">{p.nome}</span>
            <span className="block text-sm text-[var(--texto-fraco)]">{p.detalhe}</span>
          </span>
        </span>

        {p.estado === "disponivel" && (
          <Selo cor="aceso">
            <Check size={11} />
            disponível
          </Selo>
        )}
        {p.estado === "em-breve" && (
          <Selo cor="alerta">
            <Clock size={11} />
            em breve
          </Selo>
        )}
        {p.estado === "indisponivel" && <Selo>ainda não</Selo>}
      </div>

      {(p.versao || p.tamanho) && (
        <p className="text-[13px] text-[var(--texto-fraco)]">
          {p.versao && <>versão {p.versao}</>}
          {p.versao && p.tamanho && " · "}
          {p.tamanho}
        </p>
      )}

      {p.observacao && (
        <p className="text-[13px] text-[var(--texto-fraco)]">{p.observacao}</p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        {p.link ? (
          <a
            href={p.link}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--texto)] bg-[var(--texto)] px-3.5 py-2 text-sm font-medium text-[var(--fundo)] transition-opacity hover:opacity-90"
          >
            <Download size={15} />
            {p.id === "expo-go" ? "Abrir o Expo Go" : "Baixar"}
          </a>
        ) : (
          <span
            aria-disabled
            className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-[var(--borda)] px-3.5 py-2 text-sm font-medium text-[var(--texto-fraco)]"
          >
            <Download size={15} />
            Indisponível
          </span>
        )}

        {p.linkSecundario && (
          <a
            href={p.linkSecundario.href}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--borda)] px-3.5 py-2 text-sm transition-colors hover:border-[var(--texto-fraco)]"
          >
            <ExternalLink size={14} />
            {p.linkSecundario.rotulo}
          </a>
        )}
      </div>
    </Cartao>
  );
}

export default function PaginaBaixar() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Baixar o aplicativo</h1>
        <p className="mt-1 text-sm text-[var(--texto-fraco)]">
          A mesma conta do painel, os mesmos aparelhos. O app serve para controlar de fora de
          casa sem abrir o navegador; tudo o que ele faz o painel também faz.
        </p>
      </div>

      <section>
        <TituloSecao>Escolha a plataforma</TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {PLATAFORMAS.map((p) => (
            <CartaoPlataforma key={p.id} p={p} />
          ))}
        </div>

        <p className="mb-3 mt-6 text-sm text-[var(--texto-fraco)]">
          Ou por linha de comando, se você prefere terminal ou precisa instalar em várias
          máquinas. Clique para ver os comandos.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-9">
          {ATALHOS_INSTALACAO.map((a) => {
            const Icone = ICONES_INSTALACAO[a.icone] ?? Download;
            return (
              <a
                key={a.rotulo}
                href={`#instalar-${a.para}`}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-[var(--borda)] px-2 py-3 text-center transition-colors hover:border-[var(--acento)]"
              >
                <Icone size={20} className="text-[var(--acento)]" />
                <span className="text-[13px] font-medium leading-tight">{a.rotulo}</span>
                <span className="text-[10.5px] leading-tight text-[var(--texto-fraco)]">
                  {a.sistemas}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <section>
        <TituloSecao>Instalando o APK no Android</TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {PASSOS_APK.map((passo, i) => (
            <Cartao key={passo.titulo}>
              <span className="mb-2 grid size-6 place-items-center rounded-full bg-[var(--superficie-2)] text-xs font-semibold tabular-nums">
                {i + 1}
              </span>
              <p className="text-sm font-medium">{passo.titulo}</p>
              <p className="mt-1 text-[13px] text-[var(--texto-fraco)]">{passo.texto}</p>
            </Cartao>
          ))}
        </div>
      </section>

      <section>
        <TituloSecao>Qual arquivo baixar no computador</TituloSecao>
        <Cartao className="py-0">
          {ARQUIVOS_DESKTOP.map((a, i) => (
            <div
              key={a.sistema}
              className={
                i === 0
                  ? "flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-4"
                  : "flex flex-col gap-1 border-t border-[var(--borda)] py-3 sm:flex-row sm:items-baseline sm:gap-4"
              }
            >
              <span className="w-full shrink-0 text-sm font-medium sm:w-32">{a.sistema}</span>
              <code className="w-full shrink-0 font-mono text-[12px] text-[var(--acento)] sm:w-52">
                {a.arquivo}
              </code>
              <span className="flex-1 text-[13px] text-[var(--texto-fraco)]">{a.nota}</span>
            </div>
          ))}
        </Cartao>
        <p className="mt-2 text-xs text-[var(--texto-fraco)]">
          Não existe um instalador único. O aplicativo usa a webview que já vem em cada sistema,
          e nenhuma delas compila a partir de outra: os três primeiros saem da integração
          contínua em máquinas nativas, e o Arch compila da fonte pelo PKGBUILD.
        </p>
      </section>

      <section>
        <TituloSecao>Instalar por linha de comando</TituloSecao>
        <p className="mb-3 text-sm text-[var(--texto-fraco)]">
          Para quem prefere terminal, precisa instalar em várias máquinas ou está num
          servidor sem interface gráfica.
        </p>
        <div className="space-y-3">
          {INSTALACOES.map((i) => {
            const Icone = ICONES_INSTALACAO[i.icone] ?? Download;
            return (
            // A âncora é o destino dos ícones lá de cima. scroll-mt para o
            // cartão não parar embaixo do cabeçalho fixo do celular.
            <Cartao key={i.id} id={`instalar-${i.id}`} className="scroll-mt-20 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Icone size={17} className="shrink-0 text-[var(--acento)]" />
                <span className="font-medium">{i.nome}</span>
                <Selo cor="neutro">{i.sistemas}</Selo>
                {i.estado === "precisa-publicar" && (
                  <Selo cor="alerta">ainda não publicado</Selo>
                )}
              </div>

              <p className="text-sm text-[var(--texto-fraco)]">{i.descricao}</p>

              <Comando>{i.comandos.join("\n")}</Comando>

              {i.observacao && (
                <p className="text-xs text-[var(--texto-fraco)]">{i.observacao}</p>
              )}
            </Cartao>
            );
          })}
        </div>
      </section>

      <section>
        <TituloSecao>Rodar direto do código</TituloSecao>
        <Cartao className="space-y-4">
          <p className="text-sm text-[var(--texto-fraco)]">
            É o caminho para testar no iPhone e para desenvolver. Instale o Expo Go da loja,
            rode o servidor e aponte a câmera para o QR code que aparece no terminal. O celular
            e o computador precisam estar na mesma rede.
          </p>
          <Comando>{`cd App && npm install && npm start`}</Comando>
          <p className="text-sm text-[var(--texto-fraco)]">
            O projeto está no SDK 54, que é a versão que o Expo Go publicado nas lojas aceita
            hoje. Subir de SDK antes do Expo Go acompanhar quebra o teste no celular.
          </p>
        </Cartao>
      </section>

      <Cartao className="border-[var(--borda)]">
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <TriangleAlert size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            O link do arquivo .apk vem da Expo e expira em 30 dias. O botão principal abre a
            página do build, que não expira e traz o QR code para instalar direto no celular.
            Se os dois falharem, gere um APK novo com{" "}
            <code className="font-mono text-[12px]">
              npx eas-cli build --platform android --profile preview
            </code>
            .
          </span>
        </p>
      </Cartao>
    </div>
  );
}
