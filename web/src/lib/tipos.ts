export type StatusDispositivo = "online" | "offline" | "desconhecido";
export type OrigemComando = "web" | "alexa" | "mqtt" | "api" | "automacao";
export type Acao = "ligar" | "desligar" | "alternar" | "cor" | "brilho" | "efeito";

export type Efeito = {
  slug: string;
  nome: string;
  descricao: string;
  usa_cor: boolean;
  ordem: number;
};

export type Perfil = {
  id: string;
  nome: string | null;
  email: string;
  avatar_url: string | null;
  criado_em: string;
};

export type Dispositivo = {
  id: string;
  user_id: string;
  nome: string;
  slug: string;
  descricao: string | null;
  placa: string;
  mqtt_base: string;
  device_token: string;
  sinric_device_id: string | null;
  ip_local: string | null;
  ip_publico: string | null;
  status: StatusDispositivo;
  saida: "rele" | "ws2812";
  /** Identificador do catálogo em `@/lib/fitas`: ws2812b, ws2811, ws2815, sk6812... */
  chip_fita: string;
  leds_por_metro: number;
  metros_fita: number;
  /** Só nas fitas com relógio separado do dado. */
  gpio_relogio: number | null;
  /** baixa_tensao: 5V ou 12V. rede_eletrica: 127V ou 220V, exige cuidado. */
  carga: "baixa_tensao" | "rede_eletrica";
  ligado: boolean;
  cor_hex: string;
  brilho: number;
  efeito: string;
  num_leds: number;
  ultimo_contato: string | null;
  criado_em: string;

  // Configuração editável pelo painel. A senha do Wi-Fi e os segredos não
  // voltam para o cliente: os campos existem para escrita, não para leitura.
  local: string | null;
  observacoes: string | null;
  gpio_saida: number;
  rele_ativo_baixo: boolean;
  wifi_ssid: string | null;
  /** Quando o painel pediu a última varredura de redes, e quando ela chegou. */
  wifi_pedido_em: string | null;
  wifi_escaneado_em: string | null;
  sinric_app_key: string | null;
  mqtt_host: string;
  mqtt_porta: number;
  mqtt_usuario: string | null;
  /** Sobe a cada mudança de configuração; a placa compara com o que aplicou. */
  config_versao: number;
  config_aplicada: number | null;
  config_aplicada_em: string | null;
};

export type Pino = {
  id: string;
  device_id: string;
  rotulo: string;
  gpio: number | null;
  funcao: string;
  componente: string | null;
  pino_componente: string | null;
  cor_fio: string | null;
  tipo: "sinal" | "alimentacao" | "terra" | "potencia";
  obrigatorio: boolean;
  observacao: string | null;
  ordem: number;
};

export type Comando = {
  id: string;
  device_id: string;
  user_id: string | null;
  acao: Acao;
  origem: OrigemComando;
  payload: Record<string, unknown> | null;
  aplicado: boolean;
  aplicado_em: string | null;
  criado_em: string;
};

export type Telemetria = {
  id: number;
  device_id: string;
  ligado: boolean | null;
  rssi: number | null;
  heap_livre: number | null;
  uptime_ms: number | null;
  ip: string | null;
  criado_em: string;
};

export type Evento = {
  id: number;
  device_id: string | null;
  user_id: string | null;
  tipo: string;
  mensagem: string;
  metadados: Record<string, unknown> | null;
  criado_em: string;
};

/** Tópicos derivados do namespace do dispositivo. */
export function topicos(base: string) {
  return {
    comando: `${base}/comando`,
    estado: `${base}/estado`,
    telemetria: `${base}/telemetria`,
    presenca: `${base}/online`,
  };
}

export type Agendamento = {
  id: string;
  device_id: string;
  user_id: string;
  nome: string;
  acao: "ligar" | "desligar";
  /** Hora local de Brasília, formato HH:MM:SS. */
  horario: string;
  /** Domingo = 0. */
  dias: number[];
  ativo: boolean;
  cor_hex: string | null;
  brilho: number | null;
  efeito: string | null;
  ultimo_disparo: string | null;
  criado_em: string;
};

export type Cena = {
  id: string;
  device_id: string;
  user_id: string;
  nome: string;
  icone: string;
  ligado: boolean;
  cor_hex: string;
  brilho: number;
  efeito: string;
  ordem: number;
  criado_em: string;
};

export const DIAS_SEMANA = [
  { n: 0, curto: "dom", longo: "domingo" },
  { n: 1, curto: "seg", longo: "segunda" },
  { n: 2, curto: "ter", longo: "terça" },
  { n: 3, curto: "qua", longo: "quarta" },
  { n: 4, curto: "qui", longo: "quinta" },
  { n: 5, curto: "sex", longo: "sexta" },
  { n: 6, curto: "sáb", longo: "sábado" },
] as const;

/** "todo dia", "dias úteis", "fim de semana" ou a lista abreviada. */
export function descreverDias(dias: number[]) {
  const s = [...dias].sort().join(",");
  if (s === "0,1,2,3,4,5,6") return "todo dia";
  if (s === "1,2,3,4,5") return "dias úteis";
  if (s === "0,6") return "fim de semana";
  return DIAS_SEMANA.filter((d) => dias.includes(d.n))
    .map((d) => d.curto)
    .join(", ");
}
