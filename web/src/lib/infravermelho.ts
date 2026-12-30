/**
 * O controle universal de infravermelho comprado pronto (SRW-004), e o
 * contrato entre a rota `/api/infravermelho` e a tela.
 *
 * Sem diretiva de propósito: a página (servidor), o componente (cliente) e a
 * rota leem daqui. Ver a §6 do AGENTS.md — tabela que o servidor usa não mora
 * em módulo "use client".
 *
 * POR QUE ESTE APARELHO NÃO É MAIS UMA INTEGRAÇÃO DE `firmware/`
 *
 * Todo o resto do projeto é placa nossa com firmware nosso, falando MQTT com o
 * nosso broker. O SRW-004 vem com firmware fechado da Tuya e só conversa com a
 * nuvem dela. Então o caminho é outro: o servidor do painel fala com a API da
 * Tuya, e a Tuya fala com o aparelho. Nada de broker, nada de `secrets.h`,
 * nada de `devices` no banco.
 *
 * O irmão feito em casa continua existindo: `firmware/integracoes/
 * controle-universal` é um ESP32 com LED infravermelho e tabela de códigos. Os
 * dois resolvem o mesmo problema; este aqui troca solda por dependência de uma
 * nuvem de terceiros.
 */

/** A ficha do aparelho. Vem de `controle-remoto-infra.json`, na raiz. */
export const FICHA_SRW004 = {
  modelo: "SRW-004",
  marca: "NovaDigital",
  fabricante: "Tuya Smart",
  alimentacao: "5 V / 1 A por Micro-USB, sem bateria",
  wifi: "2,4 GHz (802.11 b/g/n). Não entra em rede de 5 GHz",
  portadora: "38 kHz",
  cobertura: "360° na horizontal, até 10 m",
  rf433: false,
  aprendeCodigos: true,
  pareamento: "Segurar o botão de 5 a 7 segundos, até o LED azul piscar rápido",
  apps: ["Smart Life", "Tuya Smart", "NovaDigital"],
} as const;

export type PassoPreparo = { titulo: string; texto: string };

/**
 * O que fazer, em ordem, do dia em que o aparelho chega até o primeiro comando
 * pelo painel. A ordem importa: a plataforma de desenvolvedor só enxerga o
 * aparelho depois que ele existe numa conta do aplicativo.
 */
export const PASSOS_PREPARO: PassoPreparo[] = [
  {
    titulo: "Parear no Smart Life",
    texto:
      "Ligue o SRW-004 na USB, segure o botão de 5 a 7 segundos até o LED azul piscar rápido e adicione pelo aplicativo Smart Life. O celular precisa estar na rede de 2,4 GHz: ele não enxerga 5 GHz.",
  },
  {
    titulo: "Criar os controles no aplicativo",
    texto:
      "Dentro do aparelho, adicione um controle para cada equipamento (TV, ar-condicionado, som). Para o que não estiver na lista de marcas, use o modo DIY e ensine tecla por tecla apontando o controle original. O painel mostra exatamente os controles que existirem ali.",
  },
  {
    titulo: "Criar o projeto na Tuya",
    texto:
      "Em iot.tuya.com, crie um projeto de nuvem (Cloud > Development) no centro de dados Western America, que é onde ficam as contas do Brasil. Centro de dados errado é a causa mais comum de o aparelho não aparecer.",
  },
  {
    titulo: "Assinar as APIs",
    texto:
      "No projeto, em Service API, deixe ativas IoT Core e IR Control Hub Open Service. O plano de teste é gratuito, tem prazo e precisa ser renovado na própria plataforma.",
  },
  {
    titulo: "Vincular a conta do aplicativo",
    texto:
      "Em Devices > Link App Account, leia o QR Code com o Smart Life. O SRW-004 passa a aparecer na lista de aparelhos do projeto, com o Device ID.",
  },
  {
    titulo: "Preencher as variáveis",
    texto:
      "Copie o Access ID, o Access Secret e o Device ID para TUYA_CLIENT_ID, TUYA_CLIENT_SECRET e TUYA_DEVICE_ID, em web/.env.local e nas variáveis da Vercel. Nunca com NEXT_PUBLIC_ na frente.",
  },
];

/** As variáveis que a rota exige. A tela lista as que faltam pelo nome. */
export const VARIAVEIS_TUYA = ["TUYA_CLIENT_ID", "TUYA_CLIENT_SECRET", "TUYA_DEVICE_ID"] as const;

/** Categoria que a Tuya dá aos controles de ar-condicionado. */
export const CATEGORIA_AR = 5;

/** Valores que a API de ar-condicionado aceita, na ordem que ela numera. */
export const MODOS_AR = ["Refrigerar", "Aquecer", "Automático", "Ventilar", "Desumidificar"];
export const VENTOS_AR = ["Automático", "Baixo", "Médio", "Alto"];
export const TEMP_MIN_AR = 16;
export const TEMP_MAX_AR = 30;

// ------------------------- contrato da rota --------------------------------

export type ControleIr = {
  id: string;
  nome: string;
  categoria: number;
  marca: string | null;
};

/** Uma tecla que o painel pode disparar. */
export type TeclaIr =
  | { tipo: "tecla"; nome: string; chave: string; id: number }
  | { tipo: "diy"; nome: string; codigo: string };

export type EstadoAr = { ligado: boolean; modo: number; temp: number; vento: number };

export type RespostaEstadoIr =
  | { configurado: false; faltando: string[] }
  | {
      configurado: true;
      aparelho: { nome: string; online: boolean };
      controles: ControleIr[];
    };

export type RespostaTeclasIr = { teclas: TeclaIr[]; ar: EstadoAr | null };

export type ComandoIr =
  | { controle_id: string; tipo: "tecla"; categoria: number; chave: string; id: number }
  | { controle_id: string; tipo: "diy"; codigo: string }
  | { controle_id: string; tipo: "ar"; campo: "power" | "mode" | "temp" | "wind"; valor: number };
