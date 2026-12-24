/**
 * Reconhecer a placa pela porta USB.
 *
 * Nenhum ESP32 aparece no computador como "ESP32": o que o sistema enxerga é o
 * conversor USB-serial soldado na plaquinha, e são poucos modelos. Um CH340
 * quase sempre é uma placa de kit chinês; um CP2102 costuma ser NodeMCU ou
 * Freenove; um chip da Espressif direto é uma placa com USB nativo (S2, S3,
 * C3), que grava sem botão.
 *
 * Daí sai um palpite bom o bastante para escolher o comando certo de gravação
 * sem o usuário abrir o Gerenciador de Dispositivos.
 *
 * O que *muda* com a placa reconhecida está em `@/lib/plataformas`. Aqui é só a
 * pergunta "o que é isto que acabou de ser espetado".
 */

import { PLATAFORMAS, type Plataforma } from "@/lib/plataformas";

export type Conversor = {
  /** Vendor ID do USB, em decimal — é como a Web Serial e o Tauri entregam. */
  vid: number;
  pids: number[];
  chip: string;
  fabricante: string;
  /** O que costuma vir com esse chip. Palpite, e o texto diz que é palpite. */
  placasComuns: string[];
  /** Driver extra que o sistema pode pedir, quando pede. */
  driver?: string;
  observacao?: string;
  /**
   * Qual entrada de `PLATAFORMAS` este chip costuma ser.
   *
   * Só faz sentido quando o VID é do próprio fabricante da placa: um CH340 é de
   * quem o comprou, e pode estar embaixo de um ESP32 ou de uma balança. Um VID
   * 0x2341 com PID 0x1002 é um UNO R4 WiFi e nada mais.
   */
  plataforma?: string;
};

export const CONVERSORES: Conversor[] = [
  {
    vid: 0x1a86,
    pids: [0x7523, 0x5523, 0x7522],
    chip: "CH340 / CH341",
    fabricante: "WCH (Jiangsu Qinheng)",
    placasComuns: ["ESP32 DevKit v1", "ESP32 Freenove WROOM", "NodeMCU ESP8266", "Arduino Nano clone"],
    driver: "macOS 11+ e Windows 10+ já trazem o driver. Em macOS antigo, o da WCH.",
    observacao:
      "É o conversor das placas deste projeto. Costuma falhar em 921600 com cabo longo — o script grava em 460800 por isso.",
  },
  {
    vid: 0x1a86,
    pids: [0x55d4, 0x55d3],
    chip: "CH9102",
    fabricante: "WCH (Jiangsu Qinheng)",
    placasComuns: ["ESP32 DevKit v4", "ESP32-C3 de kit"],
    observacao: "Sucessor do CH340, aguenta velocidades maiores com estabilidade.",
  },
  {
    vid: 0x10c4,
    pids: [0xea60, 0xea70, 0xea71],
    chip: "CP2102 / CP2104",
    fabricante: "Silicon Labs",
    placasComuns: ["NodeMCU ESP8266", "ESP32 WROVER Kit", "ESP32-CAM com adaptador"],
    driver: "Silicon Labs VCP, se o sistema não reconhecer sozinho.",
  },
  {
    vid: 0x0403,
    pids: [0x6001, 0x6010, 0x6014, 0x6015],
    chip: "FT232 / FT2232",
    fabricante: "FTDI",
    placasComuns: ["adaptador FTDI avulso", "ESP32-CAM gravada por FTDI", "Arduino antigo"],
    observacao:
      "Num adaptador FTDI, confira o jumper de tensão: 5V para gravar ESP32-CAM, 3,3V para lógica.",
  },
  {
    vid: 0x303a,
    pids: [0x1001, 0x0002, 0x1000],
    chip: "USB nativo da Espressif",
    fabricante: "Espressif",
    placasComuns: ["ESP32-S2", "ESP32-S3", "ESP32-C3"],
    observacao:
      "Estas placas gravam sem apertar BOOT: o USB é do próprio chip. Some da lista durante a gravação e volta depois — é esperado.",
  },
  {
    vid: 0x2341,
    pids: [0x1002],
    chip: "USB nativo do Renesas RA4M1",
    fabricante: "Arduino",
    placasComuns: ["Arduino UNO R4 WiFi"],
    plataforma: "uno-r4-wifi",
    observacao:
      "Aparece como \"UNO WiFi R4 CMSIS-DAP\": além da porta serial, a placa expõe um depurador. Grava por cabo, sem apertar botão nenhum.",
  },
  {
    vid: 0x2341,
    pids: [0x0069, 0x0369],
    chip: "USB nativo do Renesas RA4M1",
    fabricante: "Arduino",
    placasComuns: ["Arduino UNO R4 Minima"],
    plataforma: "uno-r4-minima",
    observacao:
      "É a R4 WiFi sem o rádio. O sketch compila e a placa não tem como falar com o broker — confira se a sua é a WiFi antes de montar.",
  },
  {
    vid: 0x2341,
    pids: [0x0043, 0x0001, 0x0243],
    chip: "USB do próprio microcontrolador",
    fabricante: "Arduino",
    placasComuns: ["Arduino Uno", "Arduino Mega", "Arduino Leonardo"],
    plataforma: "uno-nano-mega",
    observacao:
      "Arduino sem rede não serve como aparelho deste projeto: ele pode ler o sensor e mandar por serial para uma placa com rede.",
  },
];

export type PortaEncontrada = {
  /** Caminho no sistema, quando disponível. A Web Serial não entrega. */
  caminho?: string;
  vid?: number;
  pid?: number;
  /** Descrição que o próprio sistema dá, quando dá. */
  descricao?: string;
};

export type Reconhecimento = {
  conversor?: Conversor;
  titulo: string;
  detalhe: string;
  /** Verdadeiro quando dá para gravar firmware deste projeto nela. */
  serve: boolean;
  /** A entrada do catálogo, quando o VID identifica a placa e não só o chip. */
  plataforma?: Plataforma;
};

export function identificar(porta: PortaEncontrada): Reconhecimento {
  const c = CONVERSORES.find(
    (x) => x.vid === porta.vid && (porta.pid === undefined || x.pids.includes(porta.pid)),
  );

  if (!c) {
    return {
      titulo: porta.descricao || "Porta serial desconhecida",
      detalhe:
        porta.vid !== undefined
          ? `Nenhum conversor conhecido com VID 0x${porta.vid.toString(16).padStart(4, "0")}. ` +
            "Pode ser uma placa nova ou um adaptador genérico — a gravação costuma funcionar mesmo assim."
          : "O sistema não informou o fabricante desta porta.",
      serve: true,
    };
  }

  // Antes daqui saía um "não serve" para todo VID da Arduino, e isso valia
  // enquanto Arduino queria dizer ATmega. O UNO R4 WiFi tem o mesmo VID e tem
  // rádio: quem decide agora é o catálogo, não o nome do fabricante.
  const plataforma = c.plataforma
    ? PLATAFORMAS.find((x) => x.slug === c.plataforma)
    : undefined;

  if (plataforma) {
    return {
      conversor: c,
      titulo: plataforma.nome,
      detalhe:
        plataforma.suporte === "sem_rede"
          ? `${plataforma.situacao} ${plataforma.limite ?? ""}`.trim()
          : plataforma.situacao,
      serve: plataforma.suporte !== "sem_rede",
      plataforma,
    };
  }

  return {
    conversor: c,
    titulo: c.chip,
    detalhe: `Costuma ser ${c.placasComuns.slice(0, 2).join(" ou ")}.`,
    serve: true,
  };
}

/**
 * O navegador só enxerga uma porta depois que a pessoa escolhe qual —
 * e isso é bom. Sem esse pedido explícito, qualquer página saberia o que está
 * espetado na USB de quem a abriu.
 */
export function temWebSerial(): boolean {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

export function porQueNaoTemWebSerial(): string {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  if (/Firefox/.test(ua)) return "O Firefox não implementa Web Serial. Chrome, Edge ou Opera funcionam.";
  if (/Safari/.test(ua) && !/Chrome/.test(ua))
    return "O Safari não implementa Web Serial. Chrome, Edge ou Opera funcionam — ou use o aplicativo de computador, que lê a porta direto.";
  if (typeof window !== "undefined" && !window.isSecureContext)
    return "Web Serial só funciona em HTTPS ou em localhost.";
  return "Este navegador não expõe a porta serial. Chrome, Edge ou Opera funcionam.";
}

/**
 * Comando de gravação para cada firmware, por nome de aparelho.
 * O painel mostra isto depois de reconhecer a placa: é o passo seguinte real.
 */
export const COMANDOS_DE_GRAVACAO: { rotulo: string; comando: string; plataforma?: string }[] = [
  { rotulo: "Fita endereçável", comando: "./scripts/gravar.sh rgb", plataforma: "esp32" },
  { rotulo: "Relé completo", comando: "./scripts/gravar.sh completo", plataforma: "esp32" },
  { rotulo: "Cafeteira", comando: "./scripts/gravar.sh cafeteira", plataforma: "esp32" },
  { rotulo: "Diagnóstico de relé", comando: "./scripts/gravar.sh diagnostico", plataforma: "esp32" },
  { rotulo: "Relé no UNO R4 WiFi", comando: "./scripts/gravar.sh r4", plataforma: "uno-r4-wifi" },
];

/**
 * Os comandos que fazem sentido para a placa reconhecida.
 *
 * Mostrar `./scripts/gravar.sh rgb` para quem espetou um UNO R4 não é só ruído:
 * o comando roda, o arduino-cli escolhe o FQBN do ESP32 e o erro que sai fala
 * de partição, não de placa errada.
 */
export function comandosPara(plataforma?: string) {
  if (!plataforma) return COMANDOS_DE_GRAVACAO;
  const doAlvo = COMANDOS_DE_GRAVACAO.filter((c) => c.plataforma === plataforma);
  return doAlvo.length ? doAlvo : COMANDOS_DE_GRAVACAO;
}
