import { redirect } from "next/navigation";

/**
 * O ar-condicionado virou subrota de `/produtos` junto com os outros dois.
 *
 * Este arquivo fica porque o endereço antigo já foi publicado e está em link
 * dentro do painel, no aplicativo e no repositório. Apagar a rota devolveria
 * 404 para quem guardou o endereço; redirecionar custa um arquivo de três
 * linhas e não quebra nada.
 */
export default function ArCondicionadoMudouDeLugar() {
  redirect("/produtos/ar-condicionado");
}
