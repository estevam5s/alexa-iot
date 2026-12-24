# Montagem do hardware

## Lista de materiais

| Item | Observação |
|---|---|
| Freenove ESP32-WROOM | Já em mãos. Chip USB serial CH340. |
| Módulo relé 1 canal 5V com optoacoplador | Confira que tem os pinos VCC, GND e IN. |
| Fita de LED 12V monocromática | Meça a corrente antes de escolher a fonte. |
| Fonte 12V | Dimensione com folga: veja o cálculo abaixo. |
| Fonte 5V para o ESP32 (ou step-down 12V para 5V) | Enquanto testa, o cabo USB já serve. |
| Jumpers macho-fêmea e bornes | Para as emendas de 12V, prefira borne a fita isolante. |

### Dimensionando a fonte 12V

Fita comum de 5050 consome cerca de 14 W por metro. Some os metros, divida por
12 para achar a corrente e acrescente 30% de folga:

```
5 m x 14 W/m = 70 W  ->  70 / 12 = 5,8 A  ->  fonte de 12V 7A ou 8A
```

Fonte subdimensionada esquenta, perde tensão no fim da fita e reduz a vida útil.

## Ligações

```
                     ┌──────────────────────────┐
   USB (5V) ────────>│  ESP32 Freenove WROOM    │
                     │                          │
                     │  GPIO26 ─────────────────┼───> IN
                     │  5V (VIN) ───────────────┼───> VCC     [MÓDULO RELÉ]
                     │  GND ────────────────────┼───> GND
                     └──────────────────────────┘         │
                                                          │
                                       COM <──────────────┘
                                        │
        Fonte 12V (+) ──────────────────┘
                                       NO ────────────> Fita de LED (+)
        Fonte 12V (−) ─────────────────────────────────> Fita de LED (−)
        Fonte 12V (−) ─────────────────────────────────> GND do ESP32
```

Três pontos que costumam dar problema:

1. **Use o contato NO (normally open)**, não o NC. Com NO, a fita fica apagada
   se o ESP32 estiver desligado ou reiniciando.
2. **O GND da fonte 12V precisa ser comum com o GND do ESP32.** Sem essa
   referência o relé pode acionar sozinho ou não acionar.
3. **O 12V nunca encosta no ESP32.** O relé é apenas uma chave mecânica: o lado
   de 12V (COM/NO/NC) é isolado do lado de controle (VCC/GND/IN).

## Por que o GPIO26

O ESP32 tem pinos que não servem para saída. GPIO26 evita todos eles:

- GPIO0, 2, 12 e 15 são strapping pins: o nível deles no boot muda o modo de
  inicialização. Um relé preso a eles pode impedir a placa de ligar.
- GPIO6 a 11 são usados pela memória flash. Nunca use.
- GPIO34 a 39 são somente entrada.
- Os pinos do ADC2 (0, 2, 4, 12 a 15, 25 a 27) não leem analógico com o Wi-Fi
  ligado, mas como saída digital funcionam sem problema.

Se quiser trocar, mude `PINO_RELE` em `firmware/luz-alexa/config.h`.
Boas alternativas: 25, 27, 32 e 33.

## Relé active low

A maior parte dos módulos de 1 canal fecha o contato quando IN recebe **LOW**.
O firmware assume isso em `RELE_ATIVO_EM_LOW true`. Se a sua fita acender ao
mandar desligar, troque para `false` e grave de novo.

Para saber antes de montar: com o módulo alimentado, ligue IN no GND. Se ouvir
o clique, é active low.

## Alimentação definitiva

Para o projeto sair da bancada, alimente o ESP32 pela mesma fonte 12V usando um
conversor step-down (MP1584 ou LM2596) ajustado para 5V, ligado ao pino VIN.
Ajuste a saída com o multímetro **antes** de conectar na placa: o VIN aceita 5V,
e mandar 12V nele queima o regulador.

## Antes de ligar na tomada

- Confira a polaridade da fita. LED ligado ao contrário não acende e pode
  danificar o trecho.
- Não use a saída de 3.3V do ESP32 para alimentar o módulo relé. A bobina puxa
  cerca de 70 mA e o regulador da placa não dá conta.
- Se a fita passar de 5 metros, alimente pelas duas pontas para evitar queda de
  brilho no fim do trecho.
- Este projeto trabalha só em 12V DC. Se um dia você trocar o relé para chavear
  a rede elétrica de 127V ou 220V, use módulo com isolação adequada, caixa
  fechada e desligue o disjuntor durante a montagem.

---

# Fita WS2812B endereçável

Alternativa à fita monocromática com relé. Cada LED tem um controlador próprio,
então dá para escolher cor, brilho e animação. O relé sai do circuito: quem
comanda é uma linha de dados só.

## Lista de materiais

| Item | Observação |
|---|---|
| Fita WS2812B 5V | 1 m com 60 LEDs já dá para demonstrar tudo. |
| Fonte 5V 3A ou mais | Ver o cálculo abaixo. |
| Resistor 330 ohm | Em série com o dado, junto da fita. |
| Capacitor 1000 µF 6.3V ou mais | Entre 5V e GND da fonte. |

### Dimensionando a fonte

Cada LED WS2812B puxa até 60 mA no branco pleno, somando as três cores:

```
60 LEDs x 60 mA = 3,6 A
```

Na prática você raramente usa branco pleno em tudo, e o firmware limita a
corrente em 2,5 A por software. Ainda assim, uma fonte de 3 A é o mínimo
honesto para 60 LEDs.

## Ligações

```
   Fonte 5V (+) ─────────────────────> Fita 5V
   Fonte 5V (−) ──┬──────────────────> Fita GND
                  └──────────────────> ESP32 GND

   ESP32 GPIO13 ──[330Ω]─────────────> Fita DIN

   Capacitor 1000µF entre 5V e GND, junto da fita
```

Quatro coisas que decidem se funciona:

1. **A fita tem sentido.** Existe DIN de um lado e DOUT do outro, com uma seta
   impressa. Ligar pelo lado errado não acende nada.
2. **Terra comum é obrigatório**, mesmo com a fita em fonte separada. O sinal de
   dados é medido contra o GND: sem referência comum, a fita acende cores
   aleatórias ou não responde.
3. **Não alimente pelo pino 5V do ESP32.** A placa não entrega 3 A, e a tentativa
   derruba a alimentação dela junto.
4. **Resistor junto da fita, não junto do ESP32.** Ele está lá para amortecer a
   reflexão do sinal na entrada da fita.

## Por que o GPIO13

Precisa ser um pino de saída comum, longe dos strapping pins e dos pinos de
flash. GPIO13 atende e fica em uma região livre da placa. Se quiser trocar,
ajuste `PINO_DADOS` em `firmware/luz-rgb/secrets-rgb.h`. Boas alternativas: 4,
16, 17, 18 e 23.

## Efeitos disponíveis

Vivem na tabela `effects` do banco e aparecem no painel:

| Efeito | Usa a cor escolhida |
|---|---|
| Sólido | sim |
| Respiração | sim |
| Onda | sim |
| Cintilar | sim |
| Arco-íris | não |
| Fogo | não |

## Diferença prática para o relé

| | Relé + fita comum | WS2812B |
|---|---|---|
| Cor | não | sim, por LED |
| Brilho | não | sim, 0 a 100% |
| Efeitos | não | sim |
| Tensão | 12V | 5V |
| Peça de potência | relé mecânico | nenhuma, o dado vai direto |
| Ruído | clique a cada troca | silencioso |
| Metragem longa | melhor | precisa reinjetar 5V a cada 5 m |


---

# Cafeteira e outros aparelhos de tomada

O lado de controle é idêntico ao da fita com relé: três fios do ESP32 ao módulo.
O que muda é o outro lado, e a diferença não é pequena.

## A diferença que importa

| | Fita de LED | Cafeteira |
|---|---|---|
| Tensão chaveada | 12V contínuos | 127V ou 220V alternados |
| Erro na montagem | componente queimado | choque ou incêndio |
| Onde pode montar | protoboard | caixa fechada, sempre |
| Emenda aceitável | jumper | conector aparafusado ou WAGO |

Se você não se sente seguro para mexer com a rede elétrica, existe um caminho
honesto: use uma tomada inteligente pronta e controle a cafeteira por ela. O
aprendizado do projeto está no software, e ele não muda em nada.

## Ligações

```
   ESP32 GPIO26 ──────> IN do módulo relé
   ESP32 5V     ──────> VCC
   ESP32 GND    ──────> GND
   ─────────────────────────────────────────  lado seguro, 5V
   Tomada FASE  ──────> COM do relé
   NO do relé   ──────> Cafeteira, fase
   Tomada NEUTRO ─────> Cafeteira, neutro     (passa direto)
   Tomada TERRA  ─────> Cafeteira, terra      (passa direto, nunca interrompa)
```

Três regras que não admitem exceção:

1. **Só a fase passa pelo relé.** Chavear o neutro deixa o aparelho energizado
   por dentro mesmo desligado, e quem for mexer nele leva choque achando que
   está seguro.
2. **O terra nunca é interrompido.** Ele é o que protege a carcaça quando algo
   falha.
3. **Tudo dentro de caixa fechada antes de energizar.** Rede elétrica em
   protoboard aberta não é aceitável nem para um teste de cinco minutos.

## Descobrindo qual fio é a fase

Com o multímetro em tensão alternada, meça entre cada fio e o terra: a fase
acusa 127V ou 220V, o neutro fica perto de zero. Uma chave de teste de neon
também resolve.

## Dimensionando

Some a potência do aparelho e divida pela tensão:

```
cafeteira de 800 W em 127V  ->  800 / 127 = 6,3 A
```

O módulo relé comum aguarda 10 A em 250 VAC, então 6,3 A cabe, mas com pouca
folga. Para chuveiro, ar-condicionado ou qualquer coisa acima de 8 A, use um
contator comandado pelo relé, não o relé direto.

## Depois de uma queda de energia

Ao voltar a luz, o ESP32 reinicia e restaura o último estado salvo. Se a
cafeteira estava ligada, ela volta ligada, sem ninguém por perto. Para um
aparelho que esquenta, isso merece decisão consciente: mudar
`RESTAURAR_ESTADO` no firmware faz a placa sempre iniciar desligada.
