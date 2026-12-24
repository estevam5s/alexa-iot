import type { ReactNode } from "react";
import { View } from "react-native";
import { espaco } from "../lib/tema";
import { Texto } from "./ui";
import MenuHamburguer from "./menu";
import SeletorDeDispositivo from "./seletor-dispositivo";

/**
 * Cabeçalho das telas de aba: hambúrguer à esquerda, título e ação opcional.
 * As abas cobrem cinco telas; o menu alcança o resto.
 *
 * O seletor de aparelho vem logo abaixo e se esconde sozinho quando só há um
 * cadastrado. Fica aqui, e não em cada tela, para que trocar da fita para a
 * cafeteira seja o mesmo gesto em qualquer lugar do app.
 */
export default function Cabecalho({
  titulo,
  subtitulo,
  acao,
  semSeletor = false,
}: {
  titulo: string;
  subtitulo?: string;
  acao?: ReactNode;
  semSeletor?: boolean;
}) {
  return (
    <View style={{ gap: espaco.md }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: espaco.md }}>
        <View style={{ paddingTop: 2 }}>
          <MenuHamburguer />
        </View>

        <View style={{ flex: 1 }}>
          <Texto tamanho={21} peso="600">
            {titulo}
          </Texto>
          {subtitulo && (
            <Texto fraco tamanho={13}>
              {subtitulo}
            </Texto>
          )}
        </View>

        {acao}
      </View>

      {!semSeletor && <SeletorDeDispositivo />}
    </View>
  );
}
