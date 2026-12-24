/**
 * Catálogo de comandos de voz, compartilhado entre o painel e o app.
 *
 * As frases dependem do aparelho, não só do nome dele. Um relé não tem cor, um
 * ar-condicionado não tem brilho, e uma fita não tem modo de operação — mostrar
 * a lista da fita para os três seria prometer o que o hardware não faz, que é
 * exatamente o que a Alexa responde com "não entendo o que você quer".
 *
 * Espelhado em App/lib/comandos-voz.ts.
 */

/**
 * O que o aparelho aceita por voz.
 *
 * Sai do `saida` e do `slug` do dispositivo, e não de um campo próprio no
 * banco: o tipo já está determinado pelo que está ligado no GPIO, e uma coluna
 * a mais seria mais uma coisa para ficar desatualizada.
 */
export type TipoDeVoz = "fita" | "rele" | "ar" | "cortina";

export function tipoDeVoz(d: { saida: string; slug: string }): TipoDeVoz {
  if (d.slug.includes("ar-condicionado")) return "ar";
  if (d.slug.includes("cortina") || d.slug.includes("persiana")) return "cortina";
  if (d.saida === "ws2812") return "fita";
  return "rele";
}

export type GrupoDeVoz = {
  id: string;
  titulo: string;
  descricao: string;
  icone: string;
  frases: string[];
  /**
   * Preenchido quando o grupo aparece mas não funciona neste aparelho. O texto
   * diz o porquê — some-lo sem explicação faria a pessoa procurar defeito onde
   * não há.
   */
  indisponivel?: string;
};

// ---------------------------------------------------------------------------
// Os grupos que valem para qualquer aparelho. Temporizador, rotina e grupo são
// coisas da Alexa, não do firmware: ela guarda o horário e manda o comando na
// hora certa, mesmo com o painel fechado.
// ---------------------------------------------------------------------------

function comuns(nome: string, artigo: string): GrupoDeVoz[] {
  return [
    {
      id: "temporizador",
      titulo: "Temporizadores",
      descricao: "A Alexa guarda o tempo e executa sozinha, sem depender do painel.",
      icone: "timer",
      frases: [
        `Alexa, desligar ${nome} em 30 minutos`,
        `Alexa, ligar ${nome} em 10 minutos`,
        `Alexa, desligar ${nome} daqui a uma hora`,
        `Alexa, cancelar o temporizador ${artigo} ${nome}`,
      ],
    },
    {
      id: "rotinas",
      titulo: "Rotinas e grupos",
      descricao:
        "Criadas no app da Alexa, em Mais > Rotinas. Uma frase sua dispara vários aparelhos.",
      icone: "workflow",
      frases: [
        `Alexa, boa noite`,
        `Alexa, bom dia`,
        `Alexa, hora de estudar`,
        `Alexa, modo cinema`,
        `Alexa, cheguei em casa`,
        `Alexa, desligar tudo`,
      ],
    },
    {
      id: "agrupar",
      titulo: "Grupos de cômodo",
      descricao:
        "Coloque o aparelho num cômodo no app da Alexa e ele passa a obedecer o nome do cômodo.",
      icone: "layers",
      frases: [
        `Alexa, ligar o quarto`,
        `Alexa, desligar a sala`,
        `Alexa, ligar tudo da cozinha`,
      ],
    },
  ];
}

// ---------------------------------------------------------------------------
// Fita endereçável — device do tipo Smart Light Bulb no Sinric.
// ---------------------------------------------------------------------------

function daFita(nome: string): GrupoDeVoz[] {
  return [
    {
      id: "basico",
      titulo: "Ligar e desligar",
      descricao: "O básico. Funciona com qualquer tipo de saída.",
      icone: "power",
      frases: [
        `Alexa, ligar ${nome}`,
        `Alexa, desligar ${nome}`,
        `Alexa, acender ${nome}`,
        `Alexa, apagar ${nome}`,
        `Alexa, ligue a ${nome} por favor`,
        `Alexa, a ${nome} está ligada?`,
        `Alexa, qual o estado da ${nome}?`,
      ],
    },
    {
      id: "brilho",
      titulo: "Brilho",
      descricao: "Percentual absoluto ou ajuste relativo.",
      icone: "sun",
      frases: [
        `Alexa, ${nome} em 30 por cento`,
        `Alexa, ${nome} no máximo`,
        `Alexa, ${nome} no mínimo`,
        `Alexa, aumentar o brilho da ${nome}`,
        `Alexa, diminuir o brilho da ${nome}`,
        `Alexa, escurecer a ${nome}`,
        `Alexa, clarear a ${nome}`,
        `Alexa, qual o brilho da ${nome}?`,
      ],
    },
    {
      id: "cor",
      titulo: "Cor",
      descricao: "A Alexa entende as cores comuns em português.",
      icone: "palette",
      frases: [
        `Alexa, deixe a ${nome} azul`,
        `Alexa, mudar a ${nome} para vermelho`,
        `Alexa, ${nome} na cor verde`,
        `Alexa, ${nome} roxa`,
        `Alexa, ${nome} rosa`,
        `Alexa, ${nome} laranja`,
        `Alexa, qual a cor da ${nome}?`,
      ],
    },
    {
      id: "temperatura",
      titulo: "Tons de branco",
      descricao: "Temperatura de cor, útil para leitura e para relaxar.",
      icone: "thermometer",
      frases: [
        `Alexa, ${nome} em branco quente`,
        `Alexa, ${nome} em branco frio`,
        `Alexa, ${nome} em luz do dia`,
        `Alexa, ${nome} em branco suave`,
        `Alexa, esquentar a luz da ${nome}`,
        `Alexa, esfriar a luz da ${nome}`,
      ],
    },
    ...comuns(nome, "da"),
  ];
}

// ---------------------------------------------------------------------------
// Relé — device do tipo Switch. Liga e desliga, e nada além disso.
// ---------------------------------------------------------------------------

function doRele(nome: string): GrupoDeVoz[] {
  return [
    {
      id: "basico",
      titulo: "Ligar e desligar",
      descricao: "Tudo o que um relé faz, e é bastante para uma cafeteira.",
      icone: "power",
      frases: [
        `Alexa, ligar ${nome}`,
        `Alexa, desligar ${nome}`,
        `Alexa, ligue a ${nome} por favor`,
        `Alexa, a ${nome} está ligada?`,
        `Alexa, qual o estado da ${nome}?`,
      ],
    },
    {
      id: "sem-brilho",
      titulo: "Brilho, cor e tons",
      descricao:
        "Não existem aqui. Um contato que só abre e fecha não tem meio termo, e a Alexa " +
        "responde que não entendeu — o que parece defeito e não é.",
      icone: "palette",
      indisponivel: "o aparelho é ligado por relé",
      frases: [
        `Alexa, ${nome} em 50 por cento`,
        `Alexa, deixe a ${nome} azul`,
        `Alexa, ${nome} em branco quente`,
      ],
    },
    ...comuns(nome, "da"),
  ];
}

// ---------------------------------------------------------------------------
// Ar-condicionado — device do tipo Window AC Unit. É o que tem mais verbos.
// ---------------------------------------------------------------------------

function doAr(nome: string): GrupoDeVoz[] {
  return [
    {
      id: "basico",
      titulo: "Ligar e desligar",
      descricao: "O ESP32 manda o mesmo pacote infravermelho que o controle original manda.",
      icone: "power",
      frases: [
        `Alexa, ligar ${nome}`,
        `Alexa, desligar ${nome}`,
        `Alexa, ligue ${nome} por favor`,
        `Alexa, ${nome} está ligado?`,
      ],
    },
    {
      id: "temperatura",
      titulo: "Temperatura",
      descricao:
        "Em graus absolutos ou por ajuste. Pedir uma temperatura com o aparelho desligado " +
        "liga ele junto, que é o que qualquer pessoa espera ao dizer a frase.",
      icone: "thermometer",
      frases: [
        `Alexa, colocar ${nome} em 22 graus`,
        `Alexa, ${nome} em 18 graus`,
        `Alexa, aumentar ${nome} em 2 graus`,
        `Alexa, diminuir ${nome} em 1 grau`,
        `Alexa, qual a temperatura ${nome}?`,
      ],
    },
    {
      id: "modo",
      titulo: "Modo de operação",
      descricao: "Frio, calor e automático. O firmware traduz para o protocolo do aparelho.",
      icone: "wind",
      frases: [
        `Alexa, mudar ${nome} para refrigerar`,
        `Alexa, mudar ${nome} para aquecer`,
        `Alexa, mudar ${nome} para automático`,
        `Alexa, qual o modo ${nome}?`,
      ],
    },
    {
      id: "ventilador",
      titulo: "Velocidade do ventilador",
      descricao: "De 1 a 4, e 0 para automática.",
      icone: "fan",
      frases: [
        `Alexa, ${nome} em 2`,
        `Alexa, ${nome} em 4`,
        `Alexa, aumentar a velocidade ${nome}`,
      ],
    },
    {
      id: "mao-unica",
      titulo: "O que ela não consegue saber",
      descricao:
        "Infravermelho é de mão única: o ESP32 fala e o aparelho não responde. Se alguém " +
        "usar o controle físico, o painel e a Alexa ficam desatualizados até o próximo " +
        "comando. Não é defeito, é o meio — e o comando continua absoluto: pedir 22 graus " +
        "resulta em 22 graus, não importa o que o aparelho pensava.",
      icone: "circle-help",
      indisponivel: "o infravermelho não tem volta",
      frases: [
        `Alexa, o ar está mesmo em 22 graus?`,
        `Alexa, quanto está a temperatura da sala?`,
      ],
    },
    ...comuns(nome, "do"),
  ];
}

export function gruposDeVoz(nome: string, tipo: TipoDeVoz = "fita"): GrupoDeVoz[] {
  if (tipo === "ar") return doAr(nome);
  if (tipo === "cortina") return daCortina(nome);
  if (tipo === "rele") return doRele(nome);
  return daFita(nome);
}

// ---------------------------------------------------------------------------
// Cortina — device do tipo Blinds. O único do projeto cujas frases dependem de
// em QUE PLACA o firmware está rodando, e não do que está no fio.
// ---------------------------------------------------------------------------

function daCortina(nome: string): GrupoDeVoz[] {
  return [
    {
      id: "basico",
      titulo: "Abrir e fechar",
      descricao: "O motor roda o curso inteiro até o batente, nos dois sentidos.",
      icone: "power",
      frases: [
        `Alexa, abrir ${nome}`,
        `Alexa, fechar ${nome}`,
        `Alexa, abra a ${nome} por favor`,
        `Alexa, a ${nome} está aberta?`,
      ],
    },
    {
      id: "posicao",
      titulo: "Posição em porcentagem",
      descricao:
        "Sem encoder, quem dá a posição é o tempo: pedir 40% é ligar o motor por 40% do " +
        "curso. Perde-se alguns por cento de precisão e ganha-se uma montagem que qualquer " +
        "um consegue fazer — e a referência se conserta sozinha, porque mandar fechar " +
        "sempre roda o curso inteiro mais uma folga até o batente.",
      icone: "gauge",
      frases: [
        `Alexa, ${nome} em 50 por cento`,
        `Alexa, abrir ${nome} em 30 por cento`,
        `Alexa, aumentar ${nome}`,
      ],
    },
    {
      id: "sem-voz-no-r4",
      titulo: "No Arduino UNO R4 WiFi, nada disto funciona",
      descricao:
        "E não é defeito de montagem. A SinricPro, que é a ponte com a Alexa, declara " +
        "suportar esp8266, esp32 e rp2040 — o Renesas do R4 não está na lista, e a " +
        "biblioteca nem compila para ele. O aparelho continua inteiro pelo painel e pelo " +
        "aplicativo, porque esse caminho é MQTT e é igual em toda placa com rede. Para ter " +
        "voz direta, a cortina precisa rodar num ESP32.",
      icone: "mic-off",
      indisponivel: "a placa não roda a SinricPro",
      frases: [`Alexa, abrir ${nome}`, `Alexa, ${nome} em 50 por cento`],
    },
    ...comuns(nome, "da"),
  ];
}

/** O tipo de device que precisa existir no Sinric para as frases funcionarem. */
export const TIPO_SINRIC: Record<TipoDeVoz, { nome: string; porque: string }> = {
  fita: {
    nome: "Smart Light Bulb",
    porque:
      "É o único que aceita cor e brilho. Um Switch com o mesmo nome liga e desliga, e a " +
      "Alexa nunca ofereceria cor — foi o que já aconteceu aqui, e parecia problema de fita.",
  },
  rele: {
    nome: "Switch",
    porque: "O aparelho só liga e desliga, e prometer mais na Alexa só gera frase recusada.",
  },
  ar: {
    nome: "Window AC Unit",
    porque:
      "É o que traz temperatura, modo e ventilador. Com um Switch, a Alexa liga e desliga e " +
      "nada mais, mesmo com o firmware sabendo fazer o resto.",
  },
  cortina: {
    nome: "Blinds",
    porque:
      "É o que aceita porcentagem além de abrir e fechar. Vale só quando a cortina roda num " +
      "ESP32: no Arduino UNO R4 WiFi a SinricPro não compila, e nenhum tipo de device muda " +
      "isso — o comando vai pelo painel.",
  },
};

/** Sintomas comuns, com a causa provável e o que fazer. */
export const DIAGNOSTICO = [
  {
    sintoma: "Não achei nenhum dispositivo",
    causa: "A skill Sinric Pro não está ativada, ou está em outra conta Amazon.",
    acao: "Abra a skill, confirme que está ativada e faça login com a mesma conta do portal.sinric.pro.",
  },
  {
    sintoma: "Este dispositivo não está respondendo",
    causa: "O ESP32 está fora do ar, ou perdeu a conexão com a nuvem do Sinric.",
    acao: "Veja o cartão do painel: se estiver offline, o problema é a placa, não a Alexa.",
  },
  {
    sintoma: "Ela liga a coisa errada",
    causa: "O nome escolhido é parecido com o de outro aparelho, ou com uma palavra de comando.",
    acao: "Renomeie para algo de duas palavras e sem número. Depois mande procurar dispositivos de novo.",
  },
  {
    sintoma: "Não entendo o que você quer",
    causa: "O comando pede algo que o tipo de device não suporta, como cor num Switch.",
    acao: "Confira acima qual tipo este aparelho precisa ter no Sinric, e compare com o que está lá.",
  },
  {
    sintoma: "Funciona no painel, mas não na voz",
    causa: "O caminho do MQTT está bom e o da nuvem Sinric não.",
    acao: "No monitor serial, procure a linha '[sinric] conectado'. Sem ela, verifique as credenciais no secrets.",
  },
  {
    sintoma: "Some depois de um tempo",
    causa: "O dispositivo antigo ficou órfão no app da Alexa depois de trocar o tipo.",
    acao: "Remova o aparelho antigo no app da Alexa à mão. Ele não some sozinho.",
  },
  {
    sintoma: "Demora alguns segundos",
    causa: "O comando passa por duas nuvens antes de chegar na placa.",
    acao: "Um a dois segundos é o normal do caminho por voz. Acima disso, verifique o sinal Wi-Fi no painel.",
  },
  {
    sintoma: "Responde mas o aparelho não muda",
    causa: "A Alexa falou com a nuvem, e a nuvem não alcançou a placa.",
    acao: "Confira em Dispositivos se o Device ID do Sinric bate com o que está gravado no firmware.",
  },
];

/** Boas práticas de nomeação, que evitam a maior parte dos problemas. */
export const DICAS_DE_NOME = [
  "Prefira duas palavras: nomes de uma palavra são confundidos com comandos.",
  "Evite números. A Alexa costuma interpretar como quantidade.",
  "Fuja de palavras que ela já usa: luz, sala, casa e tudo sozinho.",
  "Se você fala português do Brasil, escolha um nome que soe natural em voz alta.",
  "Apelidos ajudam: no app da Alexa dá para adicionar um segundo nome para o mesmo aparelho.",
];
