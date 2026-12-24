/**
 * Ponte para o lado Rust: portas seriais e nomes de rede.
 *
 * O navegador só enxerga uma porta depois que a pessoa escolhe qual, e não
 * enxerga rede nenhuma. O aplicativo instalado enxerga as duas coisas sem
 * pedir, e é por isso que reconhecer a placa aqui é instantâneo em vez de um
 * diálogo.
 *
 * O que ele continua não fazendo é ler senha de Wi-Fi. Elas estão no chaveiro
 * do sistema e existe comando para tirá-las de lá; nenhum é usado. Senha salva
 * pertence a quem digitou.
 */

import { invoke, isTauri } from "@tauri-apps/api/core";

export type PortaNativa = {
  caminho: string;
  vid?: number;
  pid?: number;
  descricao?: string;
};

function dentroDoAplicativo(): boolean {
  try {
    return isTauri();
  } catch {
    return false;
  }
}

/**
 * Ponte que o componente de reconhecimento consome.
 *
 * Devolve `null` durante o `vite dev` no navegador, e aí o componente cai para
 * a Web Serial sozinho — em vez de quebrar a tela por um plugin ausente.
 */
export const ponteNativa = dentroDoAplicativo()
  ? {
      listarPortas: () => invoke<PortaNativa[]>("listar_portas"),
      listarRedes: () => invoke<string[]>("listar_redes_conhecidas"),
      redeAtual: () => invoke<string | null>("rede_atual"),
    }
  : null;

export type PonteNativa = NonNullable<typeof ponteNativa>;
