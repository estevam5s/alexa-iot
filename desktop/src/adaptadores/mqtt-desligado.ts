/**
 * Substitui `@/lib/mqtt` na janela do aplicativo.
 *
 * O painel tem um caminho de desenvolvimento em que o navegador publica direto
 * no broker, mais rápido para depurar firmware. O aplicativo instalado nunca faz
 * isso: a senha do broker viraria parte do executável, que é tão inspecionável
 * quanto um bundle de página.
 *
 * Sem este arquivo, o pacote `mqtt` seria empacotado inteiro — cerca de meio
 * megabyte — só para atender um caminho que nunca roda. O gancho devolve
 * "desligado" e o `useEstadoAoVivo` cai sozinho no modo servidor, que é o
 * comportamento de produção.
 *
 * Os tipos são reexportados do original para nada divergir.
 */

export type { EstadoConexao, EstadoDispositivo, Ajuste } from "@/lib/mqtt-tipos";

import type { Ajuste, EstadoConexao, EstadoDispositivo } from "@/lib/mqtt-tipos";

const VAZIO: EstadoDispositivo = {
  ligado: null,
  online: false,
  cor: null,
  brilho: null,
  efeito: null,
  rssi: null,
  heap: null,
  uptime: null,
  ip: null,
  recebidoEm: null,
};

export function useMqtt(_mqttBase: string | null) {
  return {
    conexao: "desligado" as EstadoConexao,
    estado: VAZIO,
    // Devolver false é o que faz o chamador marcar `publicar_servidor: true`.
    publicar: (_acao: string) => false,
    ajustar: (_ajuste: Ajuste) => false,
  };
}
