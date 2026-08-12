import type { ReactNode } from "react";
import { View } from "react-native";
import { espaco } from "../lib/tema";
import { Texto } from "./ui";
import MenuHamburguer from "./menu";

/**
 * Cabeçalho das telas de aba: hambúrguer à esquerda, título e ação opcional.
 * As abas cobrem cinco telas; o menu alcança o resto.
 */
export default function Cabecalho({
  titulo,
  subtitulo,
  acao,
}: {
  titulo: string;
  subtitulo?: string;
  acao?: ReactNode;
}) {
  return (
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
  );
}
