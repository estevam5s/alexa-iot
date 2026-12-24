import { Redirect } from "expo-router";
import { useSessao } from "../lib/sessao";
import { Carregando } from "../components/ui";

/** Porta de entrada: manda para o painel ou para o login. */
export default function Inicio() {
  const { sessao, carregando } = useSessao();

  if (carregando) return <Carregando />;
  return <Redirect href={sessao ? "/(tabs)/painel" : "/entrar"} />;
}
