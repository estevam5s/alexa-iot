import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Lateral from "./lateral";
import { useDados } from "../lib/dados";
import { avisar } from "../lib/area-de-trabalho";

/**
 * O quadro da janela: lateral fixa à esquerda, conteúdo rolando à direita.
 *
 * Diferente do painel, quem rola aqui é só a área de conteúdo. A janela em si
 * não rola, e a lateral fica sempre visível — é o que separa um aplicativo de
 * uma página aberta em tela cheia.
 */
export default function Casca() {
  const { dispositivos } = useDados();
  const caminho = useLocation().pathname;
  const conteudo = useRef<HTMLDivElement>(null);

  // Trocou de tela: volta ao topo. Sem isso, sair de uma tela longa e entrar
  // numa curta deixa a nova rolada pela metade.
  useEffect(() => {
    conteudo.current?.scrollTo({ top: 0 });
  }, [caminho]);

  /**
   * Avisa quando um aparelho cai ou volta.
   *
   * É o motivo de existir uma janela em vez de uma aba: dá para saber que a
   * cafeteira perdeu o Wi-Fi sem estar olhando. O primeiro estado observado não
   * gera aviso — abrir o aplicativo com uma placa já offline não é novidade.
   */
  const anterior = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    if (dispositivos.length === 0) return;

    const agora = new Map(dispositivos.map((d) => [d.id, d.status]));

    if (anterior.current) {
      for (const d of dispositivos) {
        const antes = anterior.current.get(d.id);
        if (!antes || antes === d.status) continue;
        if (d.status === "offline") void avisar("AlexaIoT", `${d.nome} ficou offline.`);
        else if (antes === "offline" && d.status === "online")
          void avisar("AlexaIoT", `${d.nome} voltou.`);
      }
    }

    anterior.current = agora;
  }, [dispositivos]);

  return (
    <div className="flex h-full overflow-hidden bg-[var(--fundo)]">
      <Lateral />

      <div ref={conteudo} className="min-w-0 flex-1 overflow-y-auto">
        <main
          className="mx-auto w-full max-w-[1600px] px-6 pb-14 xl:px-10 2xl:px-14"
          style={{ paddingTop: "calc(var(--altura-titulo) + 1.5rem)" }}
        >
          {/* A chave força a animação de entrada a rodar em cada troca de tela. */}
          <div key={caminho} className="tela">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
