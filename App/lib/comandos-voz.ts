/**
 * Catálogo de comandos de voz, compartilhado entre o painel e o app.
 *
 * `precisaCor` marca o que só funciona com fita endereçável: com relé a Alexa
 * responde que não entendeu, e mostrar essas frases sem aviso seria prometer o
 * que o hardware não faz.
 */
export type GrupoDeVoz = {
  id: string;
  titulo: string;
  descricao: string;
  icone: string;
  precisaCor: boolean;
  frases: string[];
};

export function gruposDeVoz(nome: string): GrupoDeVoz[] {
  return [
    {
      id: "basico",
      titulo: "Ligar e desligar",
      descricao: "O básico. Funciona com qualquer tipo de saída.",
      icone: "power",
      precisaCor: false,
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
      precisaCor: true,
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
      precisaCor: true,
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
      precisaCor: true,
      frases: [
        `Alexa, ${nome} em branco quente`,
        `Alexa, ${nome} em branco frio`,
        `Alexa, ${nome} em luz do dia`,
        `Alexa, ${nome} em branco suave`,
        `Alexa, esquentar a luz da ${nome}`,
        `Alexa, esfriar a luz da ${nome}`,
      ],
    },
    {
      id: "temporizador",
      titulo: "Temporizadores",
      descricao: "A Alexa guarda o tempo e executa sozinha, sem depender do painel.",
      icone: "timer",
      precisaCor: false,
      frases: [
        `Alexa, desligar ${nome} em 30 minutos`,
        `Alexa, ligar ${nome} em 10 minutos`,
        `Alexa, desligar ${nome} daqui a uma hora`,
        `Alexa, cancelar o temporizador da ${nome}`,
      ],
    },
    {
      id: "rotinas",
      titulo: "Rotinas e grupos",
      descricao:
        "Criadas no app da Alexa, em Mais > Rotinas. Uma frase sua dispara vários aparelhos.",
      icone: "workflow",
      precisaCor: false,
      frases: [
        `Alexa, boa noite`,
        `Alexa, bom dia`,
        `Alexa, hora de estudar`,
        `Alexa, modo cinema`,
        `Alexa, ligar as luzes da sala`,
        `Alexa, desligar tudo`,
      ],
    },
    {
      id: "agrupar",
      titulo: "Grupos de aparelhos",
      descricao:
        "Coloque a fita num cômodo no app da Alexa e ela passa a obedecer o nome do cômodo.",
      icone: "layers",
      precisaCor: false,
      frases: [
        `Alexa, ligar as luzes do quarto`,
        `Alexa, apagar o quarto`,
        `Alexa, luzes do quarto em 50 por cento`,
      ],
    },
  ];
}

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
    acao: "Confira em Ajustes se a saída é WS2812B e se o Device ID aponta para um device do tipo Light.",
  },
  {
    sintoma: "Funciona no painel, mas não na voz",
    causa: "O caminho do MQTT está bom e o da nuvem Sinric não.",
    acao: "No monitor serial, procure a linha 'conectado a nuvem'. Sem ela, verifique as credenciais no secrets.",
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
    sintoma: "Responde mas a fita não muda",
    causa: "A Alexa falou com a nuvem, e a nuvem não alcançou a placa.",
    acao: "Confira em Ajustes se o Device ID do Sinric bate com o que está gravado no firmware.",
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
