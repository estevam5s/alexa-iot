/**
 * Conteúdo do guia de montagem, separado por tipo de saída.
 *
 * Fica fora do componente porque o app móvel usa a mesma informação, e porque
 * texto de instrução muda com mais frequência que layout.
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

export const MATERIAIS_RELE: Material[] = [
  { item: "ESP32 Freenove WROOM", detalhe: "qualquer ESP32 com o chip CH340 ou CP2102 serve", obrigatorio: true },
  { item: "Módulo relé 5V com optoacoplador", detalhe: "1 ou 2 canais; o firmware usa um só", obrigatorio: true },
  { item: "Fita de LED 12V monocromática", detalhe: "a fita comum, de cor única", obrigatorio: true },
  { item: "Fonte 12V dimensionada", detalhe: "5 m de fita 5050 pedem 12V 7A", obrigatorio: true },
  { item: "Cabo USB de dados", detalhe: "cabo só de carga não grava a placa", obrigatorio: true },
  { item: "Jumpers macho-fêmea", detalhe: "três para o lado de controle", obrigatorio: true },
  { item: "Bornes ou conectores", detalhe: "para as emendas de 12V; melhor que fita isolante", obrigatorio: false },
  { item: "Multímetro", detalhe: "para conferir a tensão da fonte antes de ligar", obrigatorio: false },
];

export const MATERIAIS_WS2812: Material[] = [
  { item: "ESP32 Freenove WROOM", detalhe: "o mesmo da montagem com relé", obrigatorio: true },
  { item: "Fita WS2812B 5V", detalhe: "1 m com 60 LEDs já demonstra tudo", obrigatorio: true },
  { item: "Fonte 5V 3A ou mais", detalhe: "60 LEDs no branco pleno puxam 3,6 A", obrigatorio: true },
  { item: "Resistor 330 ohm", detalhe: "em série com o dado, junto da fita", obrigatorio: true },
  { item: "Capacitor 1000 µF 6.3V", detalhe: "entre 5V e GND, amortece o pico ao ligar", obrigatorio: false },
  { item: "Protoboard", detalhe: "facilita o resistor e a distribuição do 5V", obrigatorio: false },
  { item: "Cabo USB de dados", detalhe: "para gravar o firmware", obrigatorio: true },
];

export const PASSOS_RELE: PassoGuia[] = [
  {
    titulo: "Desligue tudo da tomada antes de encostar em qualquer fio",
    paragrafos: [
      "A fonte de 12V continua energizada mesmo com a fita apagada. Mexer no circuito com ela ligada é o jeito mais comum de queimar o módulo relé por curto acidental.",
      "Deixe o ESP32 desconectado do USB também: assim o GPIO não muda de estado no meio da montagem.",
    ],
    confere: "Nenhum LED aceso em lugar nenhum, nem o da fonte, nem o do módulo relé.",
  },
  {
    titulo: "Ligue o lado de controle: três fios do ESP32 ao relé",
    paragrafos: [
      "GPIO26 vai no IN1. Em módulos de dois canais, é o primeiro canal, e o firmware comanda só ele.",
      "O pino 5V (também marcado VIN) vai no VCC. Nunca use o 3.3V: a bobina do relé puxa cerca de 70 mA e o regulador da placa não entrega isso, o que faz o ESP32 reiniciar sozinho quando o relé aciona.",
      "GND vai no GND. Este é o fio que as pessoas esquecem, e sem ele o relé aciona sozinho ou não aciona.",
    ],
    confere: "Três fios firmes, e o jumper JD-VCC do módulo no lugar. Sem esse jumper a bobina fica sem energia e o relé nunca fecha, mesmo com o sinal chegando.",
  },
  {
    titulo: "Grave o firmware ainda sem o lado de potência",
    paragrafos: [
      "Conecte só o cabo USB e grave. Testar o controle antes de energizar os 12V separa problema de software de problema de fiação.",
      "Se travar em Connecting..., segure o botão BOOT da placa até a barra de progresso andar.",
    ],
    comando: "./scripts/wifi.sh && ./scripts/gravar.sh completo",
    confere: "No monitor serial aparecem o IP, a linha [mqtt] conectado e a linha [sinric] conectado a nuvem.",
  },
  {
    titulo: "Ouça o relé clicar",
    paragrafos: [
      "Este é o teste que vale mais que qualquer diagrama. O comando sai do painel, atravessa a nuvem e chega no pino.",
      "O relé dá um clique seco a cada troca, e o LED vermelho do módulo acende junto.",
    ],
    comando: "node scripts/testar-rele.mjs",
    confere: "Cliques audíveis. Se não clicar, o problema está no lado de controle, e nenhum fio de 12V vai resolver.",
  },
  {
    titulo: "Agora sim, o lado de potência",
    paragrafos: [
      "O positivo da fonte 12V vai no COM do relé. Do NO sai o fio que alimenta o positivo da fita.",
      "Use o contato NO, nunca o NC. Com NO a fita fica apagada quando o ESP32 está desligado ou reiniciando; com NC ela ficaria acesa justamente nesses momentos.",
      "O negativo da fonte vai direto para o negativo da fita, sem passar pelo relé, e também para o GND do ESP32.",
    ],
    confere: "O terra é comum entre fonte, fita e ESP32. Confira com o multímetro em continuidade se tiver um.",
  },
  {
    titulo: "Energize e teste de novo",
    paragrafos: [
      "Ligue a fonte na tomada e repita o teste do clique. Agora cada clique deve acender e apagar a fita.",
      "Se o relé clica mas a fita não acende, confira a polaridade dela: LED ligado ao contrário simplesmente não acende.",
    ],
    confere: "A fita acende e apaga junto com o clique, e o painel mostra o estado certo em poucos segundos.",
  },
  {
    titulo: "Feche o circuito pela voz",
    paragrafos: [
      "Com o hardware funcionando, teste o caminho completo dizendo a frase para a Alexa.",
      "Se ela responder mas a fita não mudar, o problema está entre a nuvem e a placa, não na montagem.",
    ],
    confere: 'Dizer "Alexa, ligar fita de led" acende a fita em um ou dois segundos.',
  },
];

export const PASSOS_WS2812: PassoGuia[] = [
  {
    titulo: "Desligue a fonte antes de montar",
    paragrafos: [
      "A WS2812B é mais sensível que a fita comum: ligar o dado com a fita energizada pode danificar o primeiro LED da fileira.",
      "Monte tudo desenergizado e só depois ligue a fonte na tomada.",
    ],
    confere: "Fonte fora da tomada e ESP32 fora do USB.",
  },
  {
    titulo: "Descubra de que lado a fita começa",
    paragrafos: [
      "A WS2812B tem sentido. Uma ponta é marcada DIN (entrada) e a outra DOUT (saída), com setas impressas apontando o caminho do sinal.",
      "Ligar pelo lado errado não acende nada e não dá nenhum aviso, o que faz muita gente achar que a fita veio queimada.",
    ],
    confere: "Você identificou a seta e sabe qual ponta é o DIN.",
  },
  {
    titulo: "Resistor de 330 ohm em série com o dado",
    paragrafos: [
      "O resistor vai entre o GPIO13 e o DIN, o mais perto possível da fita, não do ESP32.",
      "Ele amortece a reflexão do sinal na entrada. Sem ele o primeiro LED costuma piscar em cor errada ou a fita inteira treme.",
    ],
    confere: "O resistor está junto da fita e o fio de dados sai do GPIO13.",
  },
  {
    titulo: "Alimentação: sempre pela fonte, nunca pela placa",
    paragrafos: [
      "O positivo da fonte 5V vai direto no 5V da fita. O negativo vai no GND da fita.",
      "Não alimente a fita pelo pino 5V do ESP32. Sessenta LEDs no branco pleno puxam cerca de 3,6 A, e a placa nem chega perto disso: o resultado é a fita fraca e o ESP32 reiniciando.",
      "Se tiver o capacitor de 1000 µF, coloque entre 5V e GND junto da fita, respeitando a polaridade. A perna curta é o negativo.",
    ],
    confere: "A fita é alimentada pela fonte, e o ESP32 pelo USB ou por uma saída separada de 5V.",
  },
  {
    titulo: "Terra comum, o passo que mais gente pula",
    paragrafos: [
      "O GND da fonte precisa estar ligado ao GND do ESP32, mesmo com a fita tendo alimentação própria.",
      "O sinal de dados é medido contra o terra. Sem referência comum, a fita acende cores aleatórias, pisca sozinha ou simplesmente ignora o ESP32.",
    ],
    confere: "Existe um fio ligando o GND da fonte ao GND da placa.",
  },
  {
    titulo: "Grave o firmware da fita",
    paragrafos: [
      "É um firmware diferente do relé: usa a FastLED e cabe numa partição maior, que os scripts já selecionam.",
      "Confira antes quantos LEDs a sua fita tem e ajuste NUM_LEDS no secrets-rgb.h. Declarar mais do que existe deixa os efeitos lentos; declarar menos deixa um pedaço apagado.",
    ],
    comando: "./scripts/gravar.sh rgb",
    confere: "No serial aparece a linha com o número de LEDs, o pino e o teto de corrente.",
  },
  {
    titulo: "Avise o painel que o hardware mudou",
    paragrafos: [
      "Em Ajustes, troque o tipo de saída para Fita WS2812B. É isso que libera o seletor de cor, o controle de brilho e a galeria de efeitos.",
      "A página de ligação também passa a mostrar esta pinagem no lugar da do relé.",
    ],
    confere: "O painel mostra os controles de cor e o diagrama da fita endereçável.",
  },
  {
    titulo: "Teste cor, brilho e efeito",
    paragrafos: [
      "Comece com brilho baixo, em torno de 30%. Sessenta LEDs no máximo incomodam a vista e esquentam a fonte à toa.",
      "Depois experimente os efeitos animados e, por fim, o comando de voz com cor.",
    ],
    confere: 'Dizer "Alexa, deixe a fita rgb azul" muda a cor da fita inteira.',
  },
];

export const SINTOMAS_RELE: SintomaGuia[] = [
  {
    titulo: "O relé não clica",
    causa: "O sinal não chega no IN1, ou a bobina está sem alimentação.",
    solucao:
      "Confira se o fio está no IN1 e não no IN2, se o VCC está no 5V e não no 3.3V, e se o jumper JD-VCC do módulo está no lugar.",
  },
  {
    titulo: "O relé clica mas a fita não acende",
    causa: "O lado de potência está incompleto ou invertido.",
    solucao:
      "Confira se usou o contato NO e não o NC, se o positivo da fonte está no COM e se a polaridade da fita está certa. Meça a tensão na saída da fonte.",
  },
  {
    titulo: "A fita acende quando mando desligar",
    causa: "O módulo é active high, e o firmware assume active low.",
    solucao:
      "Troque RELE_ATIVO_EM_LOW para false no firmware e grave de novo. Para saber antes: com o módulo alimentado, ligar o IN no GND deve fazer clicar.",
  },
  {
    titulo: "O ESP32 reinicia quando o relé aciona",
    causa: "A bobina está puxando corrente do regulador de 3.3V.",
    solucao:
      "Mova o VCC do módulo para o pino de 5V. Se persistir, alimente o módulo por uma fonte separada, mantendo o terra comum.",
  },
  {
    titulo: "A fita pisca ou fica fraca no fim do trecho",
    causa: "A fonte está subdimensionada ou o fio é fino demais para a corrente.",
    solucao:
      "Some a potência da fita, divida por 12 e acrescente 30%. Em trechos acima de 5 m, alimente pelas duas pontas.",
  },
];

export const SINTOMAS_WS2812: SintomaGuia[] = [
  {
    titulo: "Nada acende",
    causa: "Fita ligada pelo lado errado, ou sem terra comum.",
    solucao:
      "Confirme que o dado entra pelo DIN, seguindo a seta impressa, e que existe fio entre o GND da fonte e o GND do ESP32.",
  },
  {
    titulo: "Só o primeiro LED acende, na cor errada",
    causa: "Reflexão do sinal na entrada da fita.",
    solucao:
      "Coloque o resistor de 330 ohm em série com o DIN, o mais perto possível da fita. Encurte também o fio de dados.",
  },
  {
    titulo: "As cores saem trocadas, vermelho vira verde",
    causa: "A ordem de cores da sua fita não é GRB.",
    solucao:
      "No firmware, troque WS2812B, PINO_DADOS, GRB por RGB na chamada da FastLED e grave de novo.",
  },
  {
    titulo: "A fita treme ou pisca sozinha",
    causa: "Queda de tensão na alimentação, ou terra ruim.",
    solucao:
      "Adicione o capacitor de 1000 µF junto da fita, reforce o fio de alimentação e confira o terra comum.",
  },
  {
    titulo: "O branco puxa para amarelo e a fonte esquenta",
    causa: "A fita está pedindo mais corrente do que a fonte entrega.",
    solucao:
      "Baixe o brilho no painel ou use uma fonte maior. O firmware já limita em 2,5 A por software, mas fonte fraca continua sendo fonte fraca.",
  },
];

// ---------------------------------------------------------------------------
// Cafeteira e outros aparelhos de tomada.
//
// O lado de controle é igual ao da fita com relé. O de potência é a rede
// elétrica, e é aí que mora a diferença que importa.
// ---------------------------------------------------------------------------

export const MATERIAIS_TOMADA: Material[] = [
  { item: "ESP32 Freenove WROOM", detalhe: "uma placa por aparelho", obrigatorio: true },
  { item: "Módulo relé 5V com optoacoplador", detalhe: "confira que os contatos aguentam 10 A em 250 VAC", obrigatorio: true },
  { item: "Cabo de força com plugue", detalhe: "pode ser uma extensão sacrificada", obrigatorio: true },
  { item: "Tomada fêmea", detalhe: "onde a cafeteira será plugada", obrigatorio: true },
  { item: "Caixa plástica fechada", detalhe: "nada de rede elétrica exposta em protoboard", obrigatorio: true },
  { item: "Conectores tipo WAGO ou terminais", detalhe: "emenda torcida com fita não serve aqui", obrigatorio: true },
  { item: "Fonte 5V para o ESP32", detalhe: "carregador de celular resolve", obrigatorio: true },
  { item: "Multímetro", detalhe: "para achar a fase antes de ligar", obrigatorio: false },
];

export const PASSOS_TOMADA: PassoGuia[] = [
  {
    titulo: "Entenda o que muda em relação à fita de LED",
    paragrafos: [
      "O lado de controle é idêntico: três fios do ESP32 ao módulo relé. Se você já montou a fita, essa parte é a mesma.",
      "O que muda é o outro lado. Ali passam 127 ou 220 volts, corrente suficiente para matar. Um erro na fita de 12V queima um componente; o mesmo erro aqui causa choque ou incêndio.",
      "Se você não se sente seguro para mexer com a rede elétrica, existe um caminho honesto: use uma tomada inteligente pronta, dessas de mercado, e controle a cafeteira por ela. O aprendizado do projeto está no software, e ele não muda.",
    ],
    confere: "Você entendeu que este trecho não admite improviso.",
  },
  {
    titulo: "Monte e teste o lado de controle primeiro, sem a rede",
    paragrafos: [
      "GPIO26 no IN, 5V no VCC, GND no GND. Alimente o ESP32 só pelo USB.",
      "Grave o firmware e teste o clique. Fazer isso antes de encostar em qualquer fio de 127V separa problema de software de problema de fiação, e evita você mexer na rede elétrica para caçar um bug que era de código.",
    ],
    comando: "PORTA=/dev/cu.usbserial-10 ./scripts/gravar.sh cafeteira",
    confere: "O relé clica ao comando, e o LED do módulo acende junto. Só depois disso siga.",
  },
  {
    titulo: "Descubra qual fio é a fase",
    paragrafos: [
      "Só a fase é interrompida pelo relé. O neutro passa direto para a cafeteira.",
      "Com o multímetro em tensão alternada, meça entre cada fio e o terra: a fase acusa 127V ou 220V, o neutro fica perto de zero. Uma chave de teste de neon também serve.",
      "Chavear o neutro em vez da fase é um erro comum e perigoso: o aparelho para de funcionar, mas continua energizado por dentro. Quem for mexer nele leva choque achando que está desligado.",
    ],
    confere: "Você identificou a fase e marcou o fio.",
  },
  {
    titulo: "Ligue a potência com tudo desconectado da tomada",
    paragrafos: [
      "A fase do cabo de força vai no COM do relé. Do NO sai a fase que alimenta a cafeteira.",
      "O neutro vai direto do cabo de força para a cafeteira, sem passar pelo relé. O terra, se houver, também passa direto: nunca interrompa o terra.",
      "Use conectores de verdade, tipo WAGO ou terminais aparafusados. Emenda torcida com fita isolante esquenta, solta com o tempo e é causa comum de incêndio.",
    ],
    confere: "Nenhum fio de cobre aparecendo, e o plugue ainda fora da tomada.",
  },
  {
    titulo: "Feche tudo numa caixa antes de energizar",
    paragrafos: [
      "Rede elétrica em protoboard aberta não é aceitável nem para teste rápido. Um fio que escapa encosta no ESP32 e destrói a placa, ou em você.",
      "A caixa também evita que alguém encoste sem saber, e mantém a poeira longe dos contatos.",
    ],
    confere: "Nada energizado fica acessível ao toque.",
  },
  {
    titulo: "Energize e teste com a cafeteira vazia",
    paragrafos: [
      "Ligue o plugue na tomada e mande o comando. A cafeteira deve ligar e desligar junto com o clique.",
      "Teste primeiro sem água e sem café: se algo estiver errado, o estrago é menor.",
    ],
    confere: "A cafeteira liga e desliga pelo painel, e o estado aparece certo em poucos segundos.",
  },
  {
    titulo: "Pense no que acontece quando falta luz",
    paragrafos: [
      "Ao voltar a energia, o ESP32 reinicia e restaura o último estado salvo. Se a cafeteira estava ligada, ela volta ligada, sem ninguém por perto.",
      "Para um aparelho que esquenta, isso merece decisão consciente. Dá para mudar o firmware para sempre iniciar desligado: é uma linha em RESTAURAR_ESTADO.",
    ],
    confere: "Você decidiu como quer que ela se comporte depois de uma queda de energia.",
  },
  {
    titulo: "Ensine o nome à Alexa",
    paragrafos: [
      "No app da Alexa, mande procurar dispositivos. A cafeteira aparece como aparelho separado da fita.",
      "Depois disso valem os agendamentos: café pronto às sete da manhã é o caso de uso óbvio.",
    ],
    confere: 'Dizer "Alexa, ligar cafeteira" funciona.',
  },
];

export const SINTOMAS_TOMADA: SintomaGuia[] = [
  {
    titulo: "O relé clica mas a cafeteira não liga",
    causa: "O relé está chaveando o fio errado, ou a emenda está solta.",
    solucao:
      "Desligue da tomada e confira: a fase entra no COM e sai pelo NO. Se estiver no NC, a lógica fica invertida. Verifique também se os terminais estão bem apertados.",
  },
  {
    titulo: "A cafeteira liga sozinha ao voltar a luz",
    causa: "O firmware restaura o último estado salvo, e ela estava ligada.",
    solucao:
      "É o comportamento padrão. Para mudar, ajuste RESTAURAR_ESTADO no firmware para que a placa sempre inicie desligada.",
  },
  {
    titulo: "O ESP32 reinicia quando a cafeteira liga",
    causa: "Interferência do pico de corrente, ou fonte compartilhada.",
    solucao:
      "Alimente o ESP32 por uma fonte separada da carga e afaste os fios de potência dos de sinal. O optoacoplador do módulo já isola o sinal, mas o pico ainda induz ruído em fio próximo.",
  },
  {
    titulo: "O relé esquenta ou faz barulho ao acionar",
    causa: "A corrente da cafeteira está perto do limite do contato.",
    solucao:
      "Some a potência do aparelho e divida pela tensão. Uma cafeteira de 800 W em 127V puxa 6,3 A, dentro dos 10 A do módulo, mas com pouca folga. Para cargas maiores, use um contator no lugar do relé.",
  },
  {
    titulo: "Some do painel de vez em quando",
    causa: "A cafeteira fica longe do roteador, ou a caixa metálica bloqueia o sinal.",
    solucao:
      "Veja o sinal no painel: abaixo de -78 dBm a conexão fica instável. Caixa plástica em vez de metálica, e antena longe dos fios de força.",
  },
];
