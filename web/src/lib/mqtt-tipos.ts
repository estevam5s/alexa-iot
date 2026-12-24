/**
 * Formatos do estado que chega do dispositivo.
 *
 * Separados de `mqtt.ts` porque o aplicativo de computador reaproveita os
 * componentes do painel mas não fala MQTT: lá o gancho é substituído por uma
 * versão desligada, e ela precisa dos mesmos tipos sem arrastar junto o pacote
 * `mqtt` inteiro para dentro do executável.
 */

export type EstadoConexao = "conectando" | "conectado" | "erro" | "desligado";

export type EstadoDispositivo = {
  ligado: boolean | null;
  online: boolean;
  cor: string | null;
  brilho: number | null;
  efeito: string | null;
  rssi: number | null;
  heap: number | null;
  uptime: number | null;
  ip: string | null;
  recebidoEm: number | null;
};

/** O que dá para pedir ao dispositivo numa mensagem só. */
export type Ajuste = {
  ligado?: boolean;
  cor?: string;
  brilho?: number;
  efeito?: string;
};

export const ESTADO_VAZIO: EstadoDispositivo = {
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
