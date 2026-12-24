/**
 * O projeto do ar-condicionado, num lugar só.
 *
 * Fica separado do catálogo geral de integrações porque este aparelho tem duas
 * montagens possíveis que levam a resultados MUITO diferentes, e a escolha
 * precisa ser feita antes de comprar peça. Uma lista de itens não daria conta
 * dessa decisão.
 *
 * Espelhado em App/lib/ar-condicionado.ts.
 *
 * Os materiais, passos e sintomas das duas montagens moram aqui, e não no
 * guia-montagem.ts, porque o app de celular não tem cópia daquele arquivo e
 * precisa deles. Um espelho a menos é um espelho a menos para divergir; o guia
 * reexporta o que já usava.
 */

export type Material = {
  item: string;
  detalhe: string;
  obrigatorio: boolean;
};

export type PassoGuia = {
  titulo: string;
  paragrafos: string[];
  comando?: string;
  confere?: string;
};

export type SintomaGuia = {
  titulo: string;
  causa: string;
  solucao: string;
};

export type Caminho = {
  id: "ir" | "rele";
  nome: string;
  resumo: string;
  /** O que a Alexa consegue fazer por este caminho. */
  controla: string[];
  naoControla: string[];
  quandoUsar: string;
  imagem?: string;
};

export const CAMINHOS: Caminho[] = [
  {
    id: "ir",
    nome: "Infravermelho",
    resumo:
      "O ESP32 imita o controle remoto. Um LED infravermelho manda o mesmo pacote que o controle original manda, e o aparelho não distingue quem falou.",
    controla: [
      "ligar e desligar",
      "temperatura, em graus absolutos",
      "modo: frio, calor, ventilar, seco, automático",
      "velocidade do ventilador",
    ],
    naoControla: [
      "saber o estado real do aparelho — infravermelho é de mão única",
    ],
    quandoUsar:
      "Quase sempre. É o único caminho que dá controle de verdade, e funciona em qualquer aparelho que tenha controle remoto.",
  },
  {
    id: "rele",
    nome: "Relé",
    resumo:
      "O ESP32 corta e devolve a energia do aparelho. Não existe meio termo num contato que só abre e fecha.",
    controla: ["ligar e desligar, quando o aparelho religa sozinho"],
    naoControla: [
      "temperatura",
      "modo",
      "ventilador",
      "aparelho que volta em modo de espera esperando o controle",
    ],
    quandoUsar:
      "Só para aparelho de janela sem controle remoto, que parte sozinho ao receber energia. Teste antes de montar: tire da tomada, coloque de volta e veja se ele liga sem você tocar em nada.",
    imagem: "/setup-ar-rele.jpg",
  },
];

/** O que a Alexa entende, com a frase exata. */
export const COMANDOS_VOZ = [
  { frase: "Alexa, ligar o ar-condicionado", faz: "liga" },
  { frase: "Alexa, desligar o ar-condicionado", faz: "desliga" },
  { frase: "Alexa, colocar o ar-condicionado em 22 graus", faz: "temperatura absoluta" },
  { frase: "Alexa, aumentar o ar-condicionado em 2 graus", faz: "ajuste relativo" },
  { frase: "Alexa, mudar o ar-condicionado para refrigerar", faz: "modo frio" },
  { frase: "Alexa, mudar o ar-condicionado para automático", faz: "modo automático" },
  { frase: "Alexa, ar-condicionado em 2", faz: "velocidade do ventilador" },
  { frase: "Alexa, qual a temperatura do ar-condicionado?", faz: "lê o último valor que o ESP32 enviou" },
];

export const PROTOCOLOS = [
  { nome: "COOLIX", cobre: "Midea, Springer, Carrier e boa parte dos remarcados" },
  { nome: "GREE", cobre: "Gree e Electrolux mais novos" },
  { nome: "DAIKIN", cobre: "Daikin" },
  { nome: "MIDEA", cobre: "Midea em modelos específicos" },
  { nome: "SAMSUNG_AC", cobre: "Samsung" },
  { nome: "ELECTRA_AC", cobre: "Electra e alguns Fujitsu" },
  { nome: "TCL112AC", cobre: "TCL e Semp" },
];

/** Onde cada peça do projeto vive, para quem for editar. */
export const ARQUIVOS = [
  { caminho: "firmware/integracoes/ar-descobrir/", papel: "descobre o protocolo do controle original" },
  { caminho: "firmware/integracoes/ar-condicionado/", papel: "o firmware de verdade, com Alexa e MQTT" },
  { caminho: "firmware/integracoes/biblioteca/AlexaIotBase/", papel: "Wi-Fi, MQTT, OTA e Supabase compartilhados" },
  { caminho: "scripts/projeto-da-placa.sh", papel: "alterna a placa entre cafeteira e ar" },
  { caminho: "web/src/lib/guia-montagem.ts", papel: "materiais, passos e sintomas das duas montagens" },
];

export const PASSOS_RAPIDOS = [
  {
    titulo: "Descubra o protocolo",
    comando: "./scripts/projeto-da-placa.sh ar-descobrir",
    detalhe:
      "Aponte o controle original para o receptor e aperte um botão. O nome em Protocol é o que entra em PROTOCOLO_DO_AR. Marca não determina protocolo — um Green pode falar GREE, COOLIX ou outro.",
  },
  {
    titulo: "Ajuste o firmware",
    comando: "#define PROTOCOLO_DO_AR decode_type_t::GREE",
    detalhe:
      "Troque GREE pelo que apareceu. É a única linha que muda entre um aparelho e outro.",
  },
  {
    titulo: "Grave e confirme",
    comando: "./scripts/projeto-da-placa.sh ar",
    detalhe:
      "O script confere pelo banner do boot que a placa realmente trocou de projeto, e a NVS do sketch anterior é apagada sozinha.",
  },
  {
    titulo: "Peça à Alexa",
    comando: "Alexa, descobrir dispositivos",
    detalhe:
      "Ele aparece como Window AC Unit. Se não aparecer, a skill do Sinric está vinculada à conta errada.",
  },
];

// ---------------------------------------------------------------------------
// Ar-condicionado
//
// Dois caminhos, e a escolha muda tudo o que vem depois:
//
//   INFRAVERMELHO — o ESP32 imita o controle remoto. Controla ligar, desligar,
//   temperatura, modo e ventilador. É o que o firmware do projeto faz.
//
//   RELÉ — o ESP32 corta e devolve a energia do aparelho. Só liga e desliga, e
//   nem sempre: muitos aparelhos voltam em modo de espera e ficam esperando o
//   controle. É mais simples de montar e muito mais limitado.
//
// O infravermelho ganha quase sempre. O relé só faz sentido para aparelho de
// janela sem controle remoto, que liga sozinho ao receber energia.
// ---------------------------------------------------------------------------

export const MATERIAIS_AR: Material[] = [
  { item: "ESP32 Freenove WROOM", detalhe: "a mesma placa da cafeteira serve; ver scripts/projeto-da-placa.sh", obrigatorio: true },
  { item: "LED infravermelho 940 nm", detalhe: "parece um LED transparente comum; é o que fala com o aparelho", obrigatorio: true },
  { item: "Transistor 2N2222 ou BC337", detalhe: "sem ele o alcance morre em 20 cm, ver o passo 2", obrigatorio: true },
  { item: "Resistor 1 kΩ", detalhe: "base do transistor", obrigatorio: true },
  { item: "Resistor 100 Ω", detalhe: "em série com o LED IR", obrigatorio: true },
  { item: "Receptor TSOP4838 ou VS1838B", detalhe: "só para descobrir o protocolo, uma vez; não fica na montagem", obrigatorio: true },
  { item: "Fonte 5V", detalhe: "o USB do computador serve na bancada; para uso permanente, uma fonte", obrigatorio: false },
];

export const PASSOS_AR: PassoGuia[] = [
  {
    titulo: "Descubra o protocolo do SEU aparelho antes de tudo",
    paragrafos: [
      "Marca não determina protocolo. Um ar da Green pode falar GREE, COOLIX ou outro — aparelhos vendidos no Brasil são remarcados e trocam de placa entre lotes. Assumir pelo nome é o caminho mais rápido para perder uma tarde.",
      "Ligue o receptor: olhando a face arredondada de frente e as pernas para baixo, a perna 1 vai no GPIO 15, a 2 no GND e a 3 no 3V3. A pinagem varia entre fabricantes — confira o datasheet do que você comprou, porque 3V3 na perna errada queima o receptor em silêncio.",
      "Grave o sketch de descoberta, aponte o controle original para o receptor e aperte um botão. O nome que aparecer em Protocol é o que entra em PROTOCOLO_DO_AR.",
    ],
    comando: "./scripts/projeto-da-placa.sh ar-descobrir",
    confere: "O monitor serial mostra uma linha Protocol com um nome de verdade. Se sair UNKNOWN, aproxime o controle e tente outro ângulo.",
  },
  {
    titulo: "Monte o emissor com transistor, não direto no pino",
    paragrafos: [
      "O GPIO do ESP32 entrega uns 12 mA com segurança. O LED infravermelho precisa de 50 a 100 mA para atravessar a sala. Ligado direto ele funciona a 20 cm na bancada e falha apontado para o aparelho — e você vai culpar o protocolo.",
      "GPIO 4 vai ao resistor de 1 kΩ e daí à base do transistor. O emissor do transistor vai ao GND. O coletor vai ao catodo do LED IR. O anodo do LED vai ao resistor de 100 Ω e daí ao 5V.",
      "O LED IR é o único componente que fica na montagem final. O receptor sai depois da descoberta.",
    ],
    confere: "Aponte a câmera do celular para o LED e mande um comando: o sensor da câmera enxerga infravermelho, e você vê um brilho roxo que os olhos não veem.",
  },
  {
    titulo: "Aponte para o receptor do aparelho",
    paragrafos: [
      "Infravermelho não atravessa móvel nem parede. O LED precisa ver a janelinha escura do painel do ar-condicionado, ou rebater numa parede em frente a ela.",
      "Alcance ruim é o problema número um dessa montagem. Se o comando funciona de perto e falha da posição definitiva, é ângulo ou corrente — não é o código.",
    ],
    confere: "O aparelho responde da posição em que o ESP32 vai ficar de verdade, não da posição de teste.",
  },
  {
    titulo: "Grave o firmware e ligue à Alexa",
    paragrafos: [
      "Com o protocolo no lugar, grave o sketch do ar. Ele aparece na Alexa como Window AC Unit, que aceita ligar, temperatura, modo e velocidade do ventilador.",
      "O device no Sinric Pro precisa ser do tipo Window AC Unit. Um Switch só liga e desliga, e a Alexa nunca ofereceria temperatura.",
    ],
    comando: "./scripts/projeto-da-placa.sh ar",
    confere: "No monitor serial aparece o banner do ar e depois [sinric] conectado. Aí peça: Alexa, colocar o ar em 22 graus.",
  },
];

export const SINTOMAS_AR: SintomaGuia[] = [
  {
    titulo: "O sketch de descoberta mostra UNKNOWN",
    causa: "O pacote chegou cortado ou fora de foco. Ar-condicionado manda o estado inteiro, não uma tecla — o pacote é longo.",
    solucao: "Aproxime o controle a menos de 30 cm, aponte direto para a cúpula do receptor e aperte um botão que muda alguma coisa, como temperatura. Se aparecer NEC ou SONY, você apertou o controle da TV.",
  },
  {
    titulo: "Funciona a 20 cm e falha na posição real",
    causa: "O LED está ligado direto no GPIO, sem transistor.",
    solucao: "Monte o transistor. Não é refinamento: é a diferença entre 12 mA e 100 mA, e é o que dá alcance.",
  },
  {
    titulo: "A Alexa confirma mas o aparelho não muda",
    causa: "O comando saiu do ESP32 e não chegou ao aparelho, ou o protocolo está errado.",
    solucao: "Confira primeiro com a câmera do celular se o LED está disparando. Se estiver, o protocolo é o suspeito: volte ao sketch de descoberta.",
  },
  {
    titulo: "O painel mostra um estado e o aparelho está em outro",
    causa: "Infravermelho é de mão única. Se alguém usou o controle original, o ESP32 não fica sabendo.",
    solucao: "É comportamento esperado, não defeito. O comando continua absoluto: mandar 22 graus frio resulta em 22 graus frio, não importa o que o aparelho pensava. Só o que o painel exibe fica desatualizado.",
  },
];

// --- o caminho alternativo, por relé ---------------------------------------

export const MATERIAIS_AR_RELE: Material[] = [
  { item: "ESP32 Freenove WROOM", detalhe: "recebe o comando da Alexa por Wi-Fi", obrigatorio: true },
  { item: "Módulo relé 5V", detalhe: "contato seco, com optoacoplador", obrigatorio: true },
  { item: "Resistor 330 Ω", detalhe: "entre o GPIO 26 e o IN do relé", obrigatorio: true },
  { item: "Fonte 5V", detalhe: "alimenta o ESP32 e o módulo relé", obrigatorio: true },
];

export const PASSOS_AR_RELE: PassoGuia[] = [
  {
    titulo: "Entenda o que este caminho NÃO faz",
    paragrafos: [
      "O relé corta e devolve a energia do aparelho. Ele não muda temperatura, não muda modo e não muda ventilador — não existe meio termo num contato que só abre e fecha.",
      "Pior: muitos aparelhos com controle remoto voltam em modo de espera ao receber energia, e ficam esperando o controle. Nesses, ligar o relé não liga o ar. Confirme que o seu religa sozinho antes de montar: tire da tomada, coloque de volta e veja se ele parte.",
      "Se ele não partir sozinho, este caminho não serve e o infravermelho é o único que resolve.",
    ],
    confere: "O aparelho liga sozinho ao voltar a energia, sem tocar no controle.",
  },
  {
    titulo: "Lado de controle: três fios do ESP32 ao relé",
    paragrafos: [
      "GPIO 26 vai ao IN do módulo, através de um resistor de 330 Ω. O 5V (VIN) vai ao VCC. O GND vai ao GND.",
      "Esses três fios são de baixa tensão e podem ser montados com a placa na mão. O lado de potência é outra história.",
    ],
    confere: "Mandando ligar pelo painel, o relé clica. Se não clicar, o problema está nesses três fios.",
  },
  {
    titulo: "Lado de potência: só com tudo desligado do quadro",
    paragrafos: [
      "O COM do relé recebe a FASE que vem da rede. O NO vai para a FASE do aparelho. O NEUTRO do aparelho vai direto ao neutro da rede, sem passar pelo relé.",
      "O relé isola eletricamente o ESP32 da rede — é exatamente para isso que ele existe.",
    ],
    confere: "Com tudo religado, o clique do relé acompanha o aparelho ligando.",
  },
];

export const SINTOMAS_AR_RELE: SintomaGuia[] = [
  {
    titulo: "O relé clica e o aparelho não liga",
    causa: "O aparelho voltou em modo de espera, esperando o controle remoto.",
    solucao: "É a limitação do caminho por relé, não um defeito de montagem. Migre para infravermelho: ele fala a mesma língua do controle.",
  },
  {
    titulo: "O relé não clica",
    causa: "O sinal não chega ao IN, ou a bobina está sem alimentação.",
    solucao: "Confira o GPIO 26 no IN certo, o VCC no 5V e não no 3V3, e o jumper JD-VCC do módulo no lugar.",
  },
];
