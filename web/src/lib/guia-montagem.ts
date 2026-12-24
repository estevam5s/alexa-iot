/**
 * Conteúdo do guia de montagem, separado por tipo de saída.
 *
 * Fica fora do componente porque o app móvel usa a mesma informação, e porque
 * texto de instrução muda com mais frequência que layout.
 */

// Os três tipos moram em `ar-condicionado.ts`, que é o arquivo espelhado no
// app. Definir de novo aqui daria duas versões da mesma forma, e elas
// divergiriam no primeiro campo novo.
export type { Material, PassoGuia, SintomaGuia } from "@/lib/ar-condicionado";
import type { Material, PassoGuia, SintomaGuia } from "@/lib/ar-condicionado";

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

/**
 * Fita WS2811 de 12V, a que as lojas vendem como "digital 6803".
 *
 * A lista muda mais do que parece em relação à de 5V. A fonte é outra, o
 * capacitor sai (a fita já traz o seu), e entram duas peças de conexão que
 * ninguém lembra de comprar: a fita termina num JST-SM e a fonte num plugue P4,
 * e nenhum dos dois encaixa em jumper.
 */
export const MATERIAIS_WS2811: Material[] = [
  { item: "ESP32 Freenove WROOM", detalhe: "o mesmo da montagem com relé", obrigatorio: true },
  { item: "Fita WS2811 12V", detalhe: "5 m com 30 LEDs/m dão 50 pixels endereçáveis", obrigatorio: true },
  { item: "Fonte 12V 5A", detalhe: "60 W. A de 2,5 A que algumas lojas vendem junto fica curta", obrigatorio: true },
  { item: "Adaptador P4 fêmea com borne", detalhe: "transforma o plugue da fonte em dois fios, sem solda", obrigatorio: true },
  { item: "Par de conectores JST-SM 3 vias", detalhe: "encaixa no da fita sem precisar cortar o original", obrigatorio: true },
  { item: "Resistor 330 ohm", detalhe: "em série com o dado, junto da fita", obrigatorio: true },
  { item: "Protoboard", detalhe: "onde os três fios se separam: 12V para a fita, dado para o GPIO, terra para os dois", obrigatorio: true },
  { item: "Jumpers macho-fêmea", detalhe: "da protoboard para os pinos do ESP32", obrigatorio: true },
  { item: "Cabo USB de dados", detalhe: "para gravar o firmware", obrigatorio: true },
  { item: "Conversor de nível 74AHCT125", detalhe: "3,3V para 5V. Resolve piscada e primeiros pixels errados", obrigatorio: false },
  { item: "Multímetro", detalhe: "para conferir a tensão da fonte antes de encostar na fita", obrigatorio: false },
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

/**
 * Fita WS2811 de 12V, ligação por ligação.
 *
 * A ordem existe por um motivo: a fonte só entra na tomada no último passo.
 * Montar com ela energizada é como o 12V acaba encostando onde não devia.
 */
export const PASSOS_WS2811: PassoGuia[] = [
  {
    titulo: "Teste a fita com o controlador que veio na caixa",
    paragrafos: [
      "Fonte no adaptador, adaptador no controlador, controlador na fita. Se acender e rodar os efeitos, você sabe que a fita e a fonte estão boas.",
      "Pular este passo significa depurar duas coisas ao mesmo tempo depois: se nada acender com o ESP32, você não vai saber se o problema é a fiação, o firmware ou a própria fita.",
    ],
    confere: "A fita acende e troca de efeito pelo controle remoto.",
  },
  {
    titulo: "Desligue tudo da tomada",
    paragrafos: [
      "A partir daqui a fonte fica fora da tomada até o último passo. Doze volts não dão choque, mas encostam num pino errado e queimam o ESP32 em silêncio.",
    ],
    confere: "Nenhum LED aceso em lugar nenhum.",
  },
  {
    titulo: "Encaixe a fonte no adaptador P4 fêmea com borne",
    paragrafos: [
      "O adaptador transforma o plugue da fonte em dois parafusos. Repare em qual é o positivo: costuma estar marcado com + ou com um traço vermelho.",
      "Se tiver multímetro, confirme agora: ponta vermelha no borne +, preta no −, escala de tensão contínua. Deve marcar perto de 12V. É o único momento em que medir é fácil.",
    ],
    confere: "O plugue entra firme e não gira solto.",
  },
  {
    titulo: "Leve os dois bornes para as trilhas da protoboard",
    paragrafos: [
      "Um fio do borne + para a trilha vermelha, outro do borne − para a trilha preta. São as duas linhas compridas na borda da protoboard.",
      "Daqui para a frente, tudo que entrar na trilha vermelha está ligado ao +12V, e tudo que entrar na preta está no terra. É esse truque que faz um fio virar três.",
    ],
    confere: "Os dois fios ficam presos e não saem se você puxar de leve.",
  },
  {
    titulo: "Ligue os três fios da fita",
    paragrafos: [
      "O vermelho vai na trilha vermelha. O branco vai na trilha preta. O verde, que é o dado, vai para uma coluna livre no meio da protoboard.",
      "Confira a serigrafia impressa na própria fita antes de confiar na cor do fio: procure por 12V, DI ou DIN, e GND. Fabricante troca cor de fio sem avisar; a impressão na fita não mente.",
    ],
    confere: "Os três fios saem do conector e nenhum deles encosta no outro.",
  },
  {
    titulo: "Coloque o resistor de 330 ohm no caminho do dado",
    paragrafos: [
      "Uma perna do resistor na mesma coluna do fio verde, a outra numa coluna vizinha. O resistor fica em série com o dado, não entre o dado e o terra.",
      "Ele existe para segurar o degrau de tensão que degrada o primeiro pixel com o tempo. Quanto mais perto da fita, melhor.",
    ],
    confere: "As duas pernas estão em colunas diferentes, sem se tocar.",
  },
  {
    titulo: "Feche no ESP32: dado no 13, terra na trilha preta",
    paragrafos: [
      "Um jumper da coluna depois do resistor até o pino 13. Outro jumper do GND do ESP32 até a trilha preta.",
      "Procure a sequência impressa na placa: 14, 12, GND, 13. O GND e o 13 são vizinhos, o que ajuda a não errar de fila.",
      "Este segundo jumper é o que mais se esquece, e é o que faz a fita acender cores aleatórias quando falta. Sem terra comum, o dado não tem contra o que se medir.",
    ],
    confere: "Nenhum fio da trilha vermelha encosta em pino nenhum do ESP32.",
  },
  {
    titulo: "Agora sim, energize",
    paragrafos: [
      "Primeiro o cabo USB no ESP32, que alimenta só a placa. Depois a fonte na tomada.",
      "Se a fita acender numa cor errada, não é defeito: é a ordem das cores do lote. Troque BRG por RGB ou GRB no topo do firmware e regrave.",
    ],
    comando: "python3 scripts/boot.py",
    confere: "O log mostra: Fita: 50 pixels no GPIO13, 12V.",
  },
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

// ---------------------------------------------------------------------------
// Onde comprar
//
// A dúvida mais cara do projeto é comprar a fita errada: as lojas vendem meia
// dúzia de coisas com o mesmo nome comercial, e só uma delas faz o que este
// firmware faz. Custa menos explicar aqui do que devolver depois.
// ---------------------------------------------------------------------------

export type OpcaoFita = {
  id: "ws2812" | "monocromatica";
  nome: string;
  resumo: string;
  /** Como aparece escrito no anúncio. É por isso que se procura. */
  procurePor: string[];
  preco: string;
  vantagens: string[];
  limites: string[];
  recomendada: boolean;
};

export const OPCOES_FITA: OpcaoFita[] = [
  {
    id: "ws2812",
    nome: "WS2812B 5V endereçável",
    resumo:
      "Cada LED tem um controlador dentro e obedece a um comando próprio. É a que o projeto usa para cor, brilho e efeitos.",
    procurePor: [
      "Fita WS2812B 5V 60 LEDs/m",
      "Fita LED endereçável WS2812B IP30 1 metro",
      "NeoPixel WS2812B 5V",
    ],
    preco: "R$ 45 a R$ 90 o metro com 60 LEDs, dependendo da loja e da vedação",
    vantagens: [
      "Cor livre, brilho e efeitos: o arco-íris e o respiro do firmware só existem com ela.",
      "Um fio de dados só. Não precisa de relé nem de driver para acender.",
      "Corta a cada LED, então dá para ajustar o tamanho exato do móvel.",
    ],
    limites: [
      "Puxa muita corrente: 60 LEDs no branco pleno chegam a 3,6 A. Precisa de fonte 5V de 3 A ou mais.",
      "Cinco volts caem ao longo do fio. Acima de 2 m, injete alimentação também na outra ponta.",
      "Não aceita ser alimentada pelo pino 5V do ESP32.",
    ],
    recomendada: true,
  },
  {
    id: "monocromatica",
    nome: "Fita 5050 12V de cor única",
    resumo:
      "A fita comum de vitrine e sanca. Acende inteira, na cor que você comprou, e quem liga e desliga é o relé.",
    procurePor: [
      "Fita LED 5050 12V branco frio rolo 5 metros",
      "Fita LED 12V IP65 300 LEDs",
    ],
    preco: "R$ 35 a R$ 70 o rolo de 5 m, mais a fonte de 12V",
    vantagens: [
      "Barata por metro e fácil de achar em qualquer loja de material elétrico.",
      "Aguenta trechos longos sem queda de brilho perceptível.",
      "É a montagem certa para aprender relé, que é o mesmo circuito da cafeteira.",
    ],
    limites: [
      "Sem cor e sem efeito: só liga e desliga.",
      "Precisa do módulo relé e de uma fonte de 12V dimensionada.",
      "Cinco metros de 5050 puxam cerca de 70 W, o que pede fonte de 12V 7A.",
    ],
    recomendada: false,
  },
];

export type Loja = {
  nome: string;
  tipo: "nacional" | "marketplace" | "importado";
  busca: string;
  nota: string;
};

/**
 * Links de busca, não de produto: anúncio individual sai do ar, a busca não.
 * As lojas nacionais custam mais caro e entregam em dias; o AliExpress custa
 * metade e leva semanas, quando não para na alfândega.
 */
export const LOJAS_FITA: Loja[] = [
  {
    nome: "FilipeFlop",
    tipo: "nacional",
    busca: "https://www.filipeflop.com/?s=ws2812b",
    nota: "Descrição técnica correta e suporte que entende o produto. Costuma ser a mais cara.",
  },
  {
    nome: "Eletrogate",
    tipo: "nacional",
    busca: "https://www.eletrogate.com/busca?busca=ws2812b",
    nota: "Bom meio-termo de preço e prazo. Tem também o resistor e o capacitor da lista.",
  },
  {
    nome: "Usinainfo",
    tipo: "nacional",
    busca: "https://www.usinainfo.com.br/busca?busca=ws2812b",
    nota: "Costuma ter a fita em metro avulso, sem precisar comprar o rolo fechado.",
  },
  {
    nome: "Baú da Eletrônica",
    tipo: "nacional",
    busca: "https://www.baudaeletronica.com.br/catalogsearch/result/?q=ws2812b",
    nota: "Boa para fechar a lista inteira num pedido só, incluindo fonte e jumpers.",
  },
  {
    nome: "Mercado Livre",
    tipo: "marketplace",
    busca: "https://lista.mercadolivre.com.br/ws2812b-5v",
    nota: "Mais barato e chega rápido, mas confira a reputação e se o anúncio diz WS2812B e 5V.",
  },
  {
    nome: "Amazon",
    tipo: "marketplace",
    busca: "https://www.amazon.com.br/s?k=fita+led+ws2812b+5v",
    nota: "Devolução simples, o que ajuda se a fita vier com LED queimado de fábrica.",
  },
  {
    nome: "AliExpress",
    tipo: "importado",
    busca: "https://pt.aliexpress.com/w/wholesale-ws2812b-5v.html",
    nota: "Metade do preço e três a seis semanas de espera. Vale se não tiver pressa.",
  },
];

/** O que separa a fita certa da que vai chegar e não servir. */
export const CONFERIR_ANTES_DE_COMPRAR = [
  {
    titulo: "Diz WS2812B e 5V, não 12V",
    texto:
      "Existe WS2815 de 12V, parecida e incompatível com a fiação deste guia. Se o anúncio diz apenas 'RGB 12V', é fita comum: acende inteira numa cor e precisa de controlador, não do ESP32.",
  },
  {
    titulo: "Densidade de 60 LEDs por metro",
    texto:
      "Existem de 30, 60, 100 e 144. A de 60 é o equilíbrio entre luz contínua e consumo. Quanto maior a densidade, mais corrente e mais calor.",
  },
  {
    titulo: "IP30 para dentro de casa",
    texto:
      "IP30 é a fita nua e é a mais fácil de soldar. IP65 vem com silicone contra respingo e IP67 é selada; as duas custam mais e dificultam a emenda. Só compre vedada se for para área molhada.",
  },
  {
    titulo: "Branca ou preta é só estética",
    texto:
      "A cor da placa da fita não muda nada elétrico. Branca some em parede clara, preta some em móvel escuro.",
  },
  {
    titulo: "Compre a fonte junto",
    texto:
      "Fonte de 5V 3A com plugue P4, ou 5A se for usar mais de um metro. Carregador de celular não serve: entrega pouca corrente e alguns nem mantêm 5V sob carga.",
  },
  {
    titulo: "Um metro já basta para a banca",
    texto:
      "Sessenta LEDs demonstram todos os efeitos do projeto. Comprar o rolo de 5 m só faz sentido se o destino final já estiver definido.",
  },
];

// O ar-condicionado tem as duas montagens descritas em `ar-condicionado.ts`,
// junto com o resto do projeto dele e do lado do app. Reexportar mantém quem já
// importava daqui funcionando sem criar uma segunda cópia dos textos.
export {
  MATERIAIS_AR,
  MATERIAIS_AR_RELE,
  PASSOS_AR,
  PASSOS_AR_RELE,
  SINTOMAS_AR,
  SINTOMAS_AR_RELE,
} from "@/lib/ar-condicionado";

// ===========================================================================
// Cortina motorizada no Arduino UNO R4 WiFi
// ===========================================================================
//
// A primeira montagem do projeto que não é de ESP32, e a segunda que toca a
// rede elétrica. As duas coisas mudam o material: os pinos do Arduino são de
// 5 V, o que dispensa conversor de nível, e o motor é AC, o que traz de volta
// tudo que a cafeteira ensinou sobre fase, neutro e caixa fechada.

export const MATERIAIS_CORTINA: Material[] = [
  {
    item: "Arduino UNO R4 WiFi",
    detalhe: "a Minima não serve: ela é a mesma placa sem o rádio",
    obrigatorio: true,
  },
  {
    item: "Módulo relé 5V de 2 canais, com optoacoplador",
    detalhe:
      "dois, e não um: um relé energiza o motor num sentido só, e sem o segundo não existe fechar",
    obrigatorio: true,
  },
  {
    item: "Motor de cortina AC 127/220 V",
    detalhe: "o motor tubular que já vem no trilho",
    obrigatorio: true,
  },
  {
    item: "Fonte 5V isolada",
    detalhe: "alimenta a placa e a bobina do relé; carregador de celular bom serve",
    obrigatorio: true,
  },
  {
    item: "Caixa plástica fechada",
    detalhe: "o lado da rede elétrica não fica exposto, nunca",
    obrigatorio: true,
  },
  {
    item: "Conectores WAGO ou terminais aparafusados",
    detalhe: "emenda torcida com fita isolante não serve em 127 V",
    obrigatorio: true,
  },
  {
    item: "Cabo USB-C de dados",
    detalhe: "o R4 usa USB-C, e cabo só de carga não grava",
    obrigatorio: true,
  },
  {
    item: "Multímetro",
    detalhe: "para achar a fase antes de encostar em qualquer coisa",
    obrigatorio: false,
  },
];

export const PASSOS_CORTINA: PassoGuia[] = [
  {
    titulo: "Grave a placa antes de ligar qualquer fio",
    paragrafos: [
      "Só a placa e o cabo USB-C. `PLACA=r4 ./scripts/gravar.sh cortina` compila e grava; o R4 não tem gravação pela rede, então este passo é sempre por cabo.",
      "Confira o boot antes de seguir. O banner tem que dizer `=== cortina em Arduino UNO R4 WiFi ===`, e em seguida o IP e o `[mqtt] conectado`. Uma placa que não chega no broker não vai obedecer a cortina depois, e é muito mais fácil descobrir isso agora do que com o motor já preso no trilho.",
      "⚠️ O R4 não reseta pelo cabo como um ESP32: se o log não aparecer, aperte o botão RESET enquanto o monitor escuta.",
    ],
  },
  {
    titulo: "Ligue o lado de controle, com tudo desenergizado",
    paragrafos: [
      "Quatro fios, e nenhum deles toca a rede elétrica: **D7 → IN1** (abre), **D8 → IN2** (fecha), **5V → VCC**, **GND → GND**.",
      "O diagrama do topo desenha um relé só, e é aí que ele fica devendo: com um contato o motor anda para um lado e não volta. O segundo canal é o que devolve o sentido de fechar — o módulo de 2 canais custa quase o mesmo e a ligação é a mesma, repetida.",
      "O 5 V do R4 dá conta da bobina do relé — é uma vantagem real desta placa sobre o ESP32 de 3,3 V, que às vezes pede um transistor no meio. Ainda assim, quem alimenta tudo é a fonte externa: o USB do computador não é fonte de projeto.",
      "Teste agora, ainda sem carga nenhuma nos bornes: mande abrir pelo painel e escute. O relé tem que clicar. Se clicar, o lado de controle está pronto e o que sobrar é fiação de potência.",
    ],
  },
  {
    titulo: "Descubra a fase, com o disjuntor desligado",
    paragrafos: [
      "Desligue o disjuntor do circuito. Depois ligue e confira com o multímetro ou a chave de teste qual fio é a fase — em instalação antiga a cor não garante nada, e é comum achar fase no fio azul.",
      "Volte a desligar o disjuntor antes do próximo passo. Todo o resto da montagem é feito com o circuito morto.",
    ],
  },
  {
    titulo: "Passe SÓ a fase pelo relé",
    paragrafos: [
      "A fase da rede entra no **COM** dos dois canais. Do **NO do canal 1** sai a fase do fio de subir; do **NO do canal 2**, a do fio de descer. O **neutro da rede vai direto ao motor**, sem tocar no relé.",
      "⚠️ Os dois canais nunca podem fechar ao mesmo tempo: seria fase nos dois sentidos do motor de uma vez. O firmware sempre passa por parado antes de inverter, e é para isso que o `PAUSA_ANTES_DE_INVERTER_MS` existe.",
      "Isto é o mesmo da cafeteira e pelo mesmo motivo: chavear o neutro deixaria o motor energizado por dentro mesmo parecendo desligado. Quem for mexer no trilho depois não tem como saber disso olhando.",
      "Use o contato NO, nunca o NC. Com NO, uma placa desligada ou reiniciando deixa o motor parado — e um motor que arranca sozinho a cada queda de energia acaba forçando o batente.",
    ],
  },
  {
    titulo: "Feche a caixa antes de energizar",
    paragrafos: [
      "O relé, os terminais e as emendas de 127 V ficam dentro da caixa. Fora dela só saem o cabo do motor, o cabo da rede e o cabo USB.",
      "Só depois disso o disjuntor volta. A primeira energização é para ver o motor andar — fique perto do disjuntor.",
    ],
  },
  {
    titulo: "Meça o curso e ajuste o firmware",
    paragrafos: [
      "Cronometre quanto tempo o motor leva do totalmente fechado ao totalmente aberto e ponha esse número em `CURSO_COMPLETO_MS`, no `cortina.ino`. É o único valor que precisa ser medido.",
      "Sem encoder, é o tempo que dá a posição: pedir 40% é ligar o motor por 40% do curso. A referência se conserta sozinha, porque mandar fechar sempre roda o curso inteiro mais uma folga até o batente.",
    ],
  },
];

export const SINTOMAS_CORTINA: SintomaGuia[] = [
  {
    titulo: "O relé não clica, e o painel diz que o comando saiu",
    causa:
      "O sinal não chega no IN, ou a bobina está sem alimentação. O pino muda com a placa: o firmware usa D7 no UNO R4 e GPIO 26 no ESP32.",
    solucao:
      "Confira o fio no IN (não no IN2), o VCC no 5 V e o GND comum. Se clicar ao contrário do que o painel diz, é a constante RELE_ATIVO_BAIXO no sketch.",
  },
  {
    titulo: "O relé clica e o motor não anda",
    causa: "O lado de potência está incompleto: falta fase, falta neutro, ou o fio saiu do contato errado.",
    solucao:
      "Com o disjuntor desligado: confira a fase no COM, o fio do motor no NO (nunca no NC) e o neutro chegando ao motor por fora do relé. Só depois religue.",
  },
  {
    titulo: "A cortina para no meio, ou não chega ao fim",
    causa: "O CURSO_COMPLETO_MS está menor que o curso real, ou o motor está forçando o batente e o térmico desarmou.",
    solucao:
      "Cronometre o curso com o trilho já montado e ajuste a constante no cortina.ino. Se o motor esquenta e para, reduza o curso configurado em vez de aumentar.",
  },
  {
    titulo: "A placa fica offline no painel",
    causa:
      "O UNO R4 não tem configuração remota: a rede vive no secrets-r4.h. Trocar de Wi-Fi pelo painel não chega nele.",
    solucao:
      "Regrave por cabo com a rede nova. Confira também que a rede é 2,4 GHz — o rádio do R4 não enxerga uma rede só de 5 GHz — e que a fonte aguenta a placa mais a bobina acionada.",
  },
];
