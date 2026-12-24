import { useEffect, useState } from "react";
import {
  Apple,
  Check,
  Clock,
  Download,
  ExternalLink,
  Monitor,
  QrCode,
  Smartphone,
  TriangleAlert,
} from "lucide-react";
import { Cartao, Selo, TituloSecao } from "@/components/ui";
import { PASSOS_APK, PLATAFORMAS, type Plataforma } from "@/lib/downloads";
import { abrirExterno, naJanela } from "../lib/area-de-trabalho";
import { Topo } from "../componentes/base";

/**
 * Onde baixar o aplicativo nas outras plataformas.
 *
 * A lista é a mesma do painel, importada de `@/lib/downloads`. A diferença é
 * que aqui a linha de computador não diz "ainda não existe": você está dentro
 * dela. Ela passa a mostrar em qual sistema esta janela está rodando, e os
 * instaladores dos outros.
 */

const ICONES: Record<string, typeof Smartphone> = {
  android: Smartphone,
  "expo-go": QrCode,
  ios: Apple,
  desktop: Monitor,
};

const NOME_SISTEMA: Record<string, string> = {
  macos: "macOS",
  windows: "Windows",
  linux: "Linux",
};

function CartaoPlataforma({ p, aqui }: { p: Plataforma; aqui: boolean }) {
  const Icone = ICONES[p.id] ?? Download;
  const disponivel = aqui || p.estado === "disponivel";

  return (
    <Cartao className={disponivel ? "flex flex-col gap-3" : "flex flex-col gap-3 opacity-70"}>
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

        {aqui ? (
          <Selo cor="aceso">
            <Check size={11} />
            você está aqui
          </Selo>
        ) : p.estado === "disponivel" ? (
          <Selo cor="aceso">
            <Check size={11} />
            disponível
          </Selo>
        ) : p.estado === "em-breve" ? (
          <Selo cor="alerta">
            <Clock size={11} />
            em breve
          </Selo>
        ) : (
          <Selo>ainda não</Selo>
        )}
      </div>

      {(p.versao || p.tamanho) && (
        <p className="text-[13px] text-[var(--texto-fraco)]">
          {p.versao && <>versão {p.versao}</>}
          {p.versao && p.tamanho && " · "}
          {p.tamanho}
        </p>
      )}

      {p.observacao && <p className="text-[13px] text-[var(--texto-fraco)]">{p.observacao}</p>}

      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        {p.link && !aqui ? (
          <button
            type="button"
            onClick={() => abrirExterno(p.link!)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--texto)] bg-[var(--texto)] px-3.5 py-2 text-sm font-medium text-[var(--fundo)] transition-opacity hover:opacity-90"
          >
            <Download size={15} />
            {p.id === "expo-go" ? "Abrir o Expo Go" : "Baixar"}
          </button>
        ) : null}

        {p.linkSecundario && !aqui && (
          <button
            type="button"
            onClick={() => abrirExterno(p.linkSecundario!.href)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--borda)] px-3.5 py-2 text-sm transition-colors hover:border-[var(--texto-fraco)]"
          >
            <ExternalLink size={14} />
            {p.linkSecundario.rotulo}
          </button>
        )}
      </div>
    </Cartao>
  );
}

export default function Baixar() {
  const [sistema, setSistema] = useState<string | null>(null);

  useEffect(() => {
    if (!naJanela()) return;
    void import("@tauri-apps/plugin-os").then((os) => setSistema(os.platform()));
  }, []);

  // A linha de computador some do estado "indisponível": ela é justamente
  // este aplicativo, e dizer que não existe seria contraditório com a janela
  // em que a frase está sendo lida.
  const plataformas = PLATAFORMAS.map((p) =>
    p.id === "desktop"
      ? {
          ...p,
          nome: "Windows, Linux e macOS",
          detalhe: "Aplicativo de computador, com bandeja e avisos do sistema.",
          estado: "disponivel" as const,
          observacao: sistema
            ? `Você está usando a versão para ${NOME_SISTEMA[sistema] ?? sistema}. Os instaladores dos outros sistemas saem do mesmo código, publicados junto de cada versão.`
            : "Os instaladores de cada sistema saem do mesmo código, publicados junto de cada versão.",
        }
      : p,
  );

  return (
    <div className="space-y-10">
      <Topo
        titulo="Baixar o aplicativo"
        descricao="A mesma conta, os mesmos aparelhos, em qualquer lugar."
        comSeletor={false}
      />

      <section>
        <TituloSecao>Escolha a plataforma</TituloSecao>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {plataformas.map((p) => (
            <CartaoPlataforma key={p.id} p={p} aqui={p.id === "desktop"} />
          ))}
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

      <Cartao>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <TriangleAlert size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          <span>
            Os instaladores de computador são publicados nas releases do repositório, um por
            sistema: <code className="font-mono text-[12px]">.dmg</code> para macOS,{" "}
            <code className="font-mono text-[12px]">.msi</code> e{" "}
            <code className="font-mono text-[12px]">.exe</code> para Windows,{" "}
            <code className="font-mono text-[12px]">.AppImage</code>,{" "}
            <code className="font-mono text-[12px]">.deb</code> e{" "}
            <code className="font-mono text-[12px]">.rpm</code> para Linux, e um PKGBUILD para
            Arch.
          </span>
        </p>
      </Cartao>
    </div>
  );
}
