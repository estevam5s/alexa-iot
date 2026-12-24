/**
 * Catálogo de comandos do bot.
 *
 * Uma fonte só, três consumidores: o menu de autocompletar do Telegram (aquele
 * que aparece ao digitar "/"), o texto de ajuda, e as telas por aparelho. Antes
 * a ajuda era um texto solto que já nascia divergindo do que o bot fazia — o
 * `/brilho 30` estava documentado e não funcionava, e ninguém tinha como notar.
 *
 * Sobre "milhares de comandos": o número não vem de listar milhares de linhas
 * aqui, vem da combinação. 143 cores × 4 intensidades × 6 efeitos × 101 níveis
 * de brilho × 2 aparelhos passa de meio milhão de pedidos distintos, e todos
 * funcionam sem a IA precisar opinar. O catálogo abaixo é o mapa; a combinação é
 * o território.
 */

export type Escopo = "fita" | "cafeteira" | "ar" | "cortina" | "sistema" | "conta";

export type Comando = {
  /** Sem a barra. É o que o Telegram registra. */
  nome: string;
  /** Aparece no autocompletar. O Telegram corta em ~256 caracteres. */
  resumo: string;
  escopo: Escopo;
  /** Exemplos reais, usados nas telas de ajuda. */
  exemplos?: string[];
  /** Não entra no menu do Telegram, mas existe e é documentado. */
  oculto?: boolean;
};

export const COMANDOS: Comando[] = [
  // --------------------------- ar e cortina ---------------------------
  // Entram primeiro por serem os mais recentes e os menos óbvios: quem abre o
  // menu do bot procura o que não sabe que existe.
  {
    nome: "ar",
    resumo: "O que o ar-condicionado aceita",
    escopo: "ar",
    exemplos: ["/ar", "liga o ar da sala", "ar do quarto em 23 graus"],
  },
  {
    nome: "cortina",
    resumo: "Abrir, fechar e posição da cortina",
    escopo: "cortina",
    exemplos: ["/cortina", "abre a cortina", "cortina em 40%", "meia cortina"],
  },
  // ------------------------------- fita -------------------------------
  {
    nome: "fita",
    resumo: "Tudo que a fita de LED aceita",
    escopo: "fita",
    exemplos: ["/fita"],
  },
  {
    nome: "cor",
    resumo: "Pinta a fita — nome, tom ou hexadecimal",
    escopo: "fita",
    exemplos: ["/cor azul bebê", "/cor vermelho forte", "/cor #FF7F50", "/cor lilás suave"],
  },
  {
    nome: "brilho",
    resumo: "Intensidade de 0 a 100",
    escopo: "fita",
    exemplos: ["/brilho 30", "/brilho 100", "mais fraco", "tá muito claro aqui"],
  },
  {
    nome: "efeito",
    resumo: "Sólido, respirar, arco-íris, onda, cintilar, fogo",
    escopo: "fita",
    exemplos: ["/efeito fogo", "/efeito arco-iris", "bota pra piscar"],
  },
  {
    nome: "cores",
    resumo: "As 143 cores que entendo por nome",
    escopo: "fita",
    exemplos: ["/cores", "/cores azul"],
  },
  {
    nome: "efeitos",
    resumo: "O que cada efeito faz",
    escopo: "fita",
  },
  {
    nome: "cenas",
    resumo: "Combinações salvas, aplicadas num toque",
    escopo: "fita",
    exemplos: ["/cenas", "/cena jantar"],
  },

  // ----------------------------- cafeteira -----------------------------
  {
    nome: "cafeteira",
    resumo: "Tudo que a cafeteira aceita",
    escopo: "cafeteira",
    exemplos: ["/cafeteira"],
  },
  {
    nome: "cafe",
    resumo: "Liga a cafeteira agora",
    escopo: "cafeteira",
    exemplos: ["/cafe", "faz um café", "liga a cafeteira"],
  },

  // ------------------------------ sistema ------------------------------
  {
    nome: "ligar",
    resumo: "Liga o aparelho — diga qual, ou vale a fita",
    escopo: "sistema",
    exemplos: ["/ligar", "/ligar cafeteira"],
  },
  {
    nome: "desligar",
    resumo: "Desliga o aparelho",
    escopo: "sistema",
    exemplos: ["/desligar", "/desligar cafeteira"],
  },
  {
    nome: "alternar",
    resumo: "Inverte o estado atual",
    escopo: "sistema",
  },
  {
    nome: "estado",
    resumo: "O que cada aparelho está fazendo agora",
    escopo: "sistema",
  },
  {
    nome: "dispositivos",
    resumo: "Aparelhos cadastrados, com IP e versão",
    escopo: "sistema",
  },
  {
    nome: "diagnostico",
    resumo: "Quem está na internet e há quanto tempo",
    escopo: "sistema",
    exemplos: ["/diagnostico", "os aparelhos estão online?"],
  },
  {
    nome: "agenda",
    resumo: "Horários programados",
    escopo: "sistema",
  },
  {
    nome: "projetos",
    resumo: "O que dá para conectar além do que já existe",
    escopo: "sistema",
  },
  {
    nome: "ajuda",
    resumo: "Como falar comigo",
    escopo: "sistema",
  },

  // -------------------------------- conta -------------------------------
  {
    nome: "vincular",
    resumo: "Liga este chat à sua conta — código no painel",
    escopo: "conta",
    exemplos: ["/vincular AB3D9K2M"],
  },
  {
    nome: "sair",
    resumo: "Desfaz o vínculo deste chat",
    escopo: "conta",
  },
];

/**
 * O formato que o setMyCommands do Telegram espera.
 *
 * É essa chamada que faz o menu aparecer ao digitar "/". Sem ela o usuário
 * precisa adivinhar ou decorar — e um bot que exige decorar não é usado.
 *
 * O Telegram aceita no máximo 100, exige minúsculas, e recusa a lista inteira
 * se um único nome tiver caractere inválido: nada de acento, nada de hífen.
 */
export function paraTelegram() {
  return COMANDOS.filter((c) => !c.oculto).map((c) => ({
    command: c.nome,
    description: c.resumo.slice(0, 256),
  }));
}

export function porEscopo(escopo: Escopo) {
  return COMANDOS.filter((c) => c.escopo === escopo);
}

/** O que a fita aceita, em texto pronto para o Telegram. */
export const AJUDA_FITA = `<b>🎨 Fita de LED</b>
<i>ESP32 + fita endereçável · cor, brilho e seis efeitos</i>

<b>Cor — do jeito que você fala</b>
• <code>azul bebê</code> · <code>vermelho forte</code> · <code>lilás suave</code>
• <code>cor de fogueira</code> · <code>tom salmão</code> · <code>#FF7F50</code>
São <b>143 cores por nome</b>, e cada uma aceita <i>claro</i>, <i>escuro</i>,
<i>bem escuro</i> e <i>forte</i>. Mande <code>/cores</code> para ver a lista.

<b>Brilho</b>
• <code>/brilho 30</code> · <code>40%</code> · <code>mais fraco</code> · <code>tá muito claro aqui</code>

<b>Efeitos</b>
• <code>/efeito fogo</code> — chama tremulando
• <code>/efeito arco-iris</code> — espectro correndo a fita
• <code>/efeito onda</code> — pulso indo de ponta a ponta
• <code>/efeito respirar</code> — sobe e desce devagar
• <code>/efeito cintilar</code> — pontos acendendo ao acaso
• <code>/efeito solido</code> — volta ao normal

<b>Ambiente, pela IA</b>
• <code>deixa com cara de cinema</code>
• <code>clima de jantar</code>
• <code>modo festa</code>

<b>Ligar e desligar</b>
• <code>/ligar</code> · <code>/desligar</code> · <code>/alternar</code>

Pedir cor acende sozinho — não precisa ligar antes.`;

export const AJUDA_CAFETEIRA = `<b>☕ Cafeteira</b>
<i>ESP32 + relé · liga e desliga</i>

<b>Comandos</b>
• <code>/cafe</code> — liga agora
• <code>/ligar cafeteira</code> · <code>/desligar cafeteira</code>
• <code>faz um café</code> · <code>desliga a cafeteira</code>

<b>Por que ela não aceita cor</b>
A cafeteira é um relé: ele fecha ou abre o circuito, e não existe meio termo.
Mandar cor ou brilho para ela seria oferecer um controle que não obedece — o
tipo de mentira de interface que este projeto evita de propósito.

<b>Para café na hora certa</b>
Use a agenda do painel: ela dispara pelo banco, com o navegador fechado e o
celular desligado. <code>/agenda</code> mostra o que está programado.

⚠️ Ela só liga a máquina. Água e pó continuam sendo com você.`;

export const AJUDA_AR = `<b>❄️ Ar-condicionado</b>
<i>ESP32 + LED infravermelho · imita o controle remoto</i>

<b>Comandos</b>
• <code>/ar</code> — esta tela
• <code>liga o ar</code> · <code>desliga o ar</code>
• <code>ar em 22 graus</code> · <code>coloca 24 no ar</code>

<b>Com mais de um ar em casa</b>
Diga o cômodo junto, que é o que desempata:
• <code>liga o ar da sala</code> · <code>ar do quarto em 23 graus</code>
Sem o cômodo, o bot pergunta em vez de escolher — dois aparelhos do mesmo tipo
dão duas respostas certas, e adivinhar uma delas é o que faz alguém desistir
do bot.

<b>Por que ele não confirma como os outros</b>
Infravermelho é de mão única: o ESP32 fala e o aparelho não responde. Se alguém
usar o controle físico, o painel fica desatualizado até o próximo comando. Não é
defeito — é o meio. O comando continua absoluto: pedir 22 graus resulta em 22
graus, não importa o que o aparelho pensava.

⚠️ Sem o LED infravermelho soldado, a placa conecta e reporta e não comanda
nada. É o estado dela hoje.`;

export const AJUDA_CORTINA = `<b>🪟 Cortina motorizada</b>
<i>Arduino UNO R4 WiFi + relé de 2 canais · abre, fecha e para</i>

<b>Comandos</b>
• <code>/cortina</code> — esta tela
• <code>abre a cortina</code> · <code>fecha a cortina</code>
• <code>cortina em 40%</code> · <code>meia cortina</code>

<b>Posição sem encoder</b>
Quem dá a posição é o tempo: pedir 40% é ligar o motor por 40% do curso. Perde-se
alguns por cento de precisão e ganha-se uma montagem que qualquer um faz. A
referência se conserta sozinha — mandar fechar roda o curso inteiro mais uma
folga, até bater no fim de curso.

<b>Este é o aparelho que não fala com a Alexa</b>
E não é montagem malfeita: a SinricPro, que é a ponte com a Alexa, suporta
esp8266, esp32 e rp2040 — o Renesas do UNO R4 não está na lista. Pelo bot e pelo
painel funciona igual, porque esse caminho é MQTT.

⚠️ Hoje o relé clica no vazio: não há motor ligado ainda.`;
