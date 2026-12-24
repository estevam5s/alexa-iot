// ---------------------------------------------------------------------------
// Caixa do controlador da fita de LED — AlexaIoT
//
// Abriga a placa ilhada com o ESP32, o conversor de nível, o regulador de 5V e
// os bornes. Feita para imprimir sem suporte nenhum: todas as aberturas são
// entalhes no topo das paredes, e não furos no meio delas.
//
// Essa escolha não é estética. Furo redondo no meio de uma parede vertical
// obriga a impressora a fazer ponte sobre o vão, o que numa parede fina sai
// torto e fecha parcialmente. Entalhe aberto para cima imprime perfeito e a
// tampa fecha por cima, cumprindo o mesmo papel.
//
// Para gerar os STL:
//   openscad -o caixa-base.stl  -D peca=\"base\"  caixa.scad
//   openscad -o caixa-tampa.stl -D peca=\"tampa\" caixa.scad
//
// Os STL prontos já estão nesta pasta. Este arquivo existe para quando você
// precisar mudar alguma medida — trocar de placa ilhada, por exemplo.
// ---------------------------------------------------------------------------

/* [Qual peça gerar] */
peca = "ambas";  // ["base", "tampa", "ambas"]

/* [Placa ilhada] */
// Meça a sua. A de 7x9 cm é a mais comum e é para ela que os valores servem.
placa_larg  = 70;
placa_prof  = 90;
placa_esp   = 1.6;
// Distância do centro do furo de canto até a borda da placa.
furo_borda  = 3.5;

/* [Folgas e paredes] */
folga_lateral = 4;    // entre a placa e a parede, para os fios passarem
parede        = 2.5;  // 6 perímetros num bico de 0.4 mm
piso          = 2.5;
altura_livre  = 26;   // do topo da placa até a tampa; o capacitor tem 16 mm

/* [Apoios da placa] */
apoio_altura = 5;     // levanta a placa para os terminais soldados não rasparem
apoio_lado   = 7;
apoio_poco   = 2.7;   // bolso quadrado; o M3 auto-atarraxante corta a rosca

/* [Entalhes das paredes] */
// Alimentação de 12 V, entra pelo fundo.
ent_forca_larg = 9;
ent_forca_alt  = 7;
// Saída para a fita.
ent_fita_larg  = 9;
ent_fita_alt   = 7;
// Acesso ao USB-C do ESP32, para regravar sem abrir a caixa.
ent_usb_larg   = 14;
ent_usb_alt    = 9;
// Onde cada entalhe fica, medido do canto de referência de cada parede.
ent_forca_pos  = 18;
ent_fita_pos   = 44;
ent_usb_pos    = 26;

/* [Tampa] */
tampa_esp      = 2.5;
tampa_labio    = 4;     // desce por dentro das paredes e trava a tampa
tampa_folga    = 0.35;  // sobra de impressão; menos que isso e a tampa não entra
respiro_larg   = 3;
respiro_comp   = 30;
respiro_qtd    = 5;

/* [Furos de parafuso] */
parafuso_passante = 3.4;  // M3 passa solto na tampa

// --------------------------------------------------------------- derivadas

interno_larg = placa_larg + 2 * folga_lateral;
interno_prof = placa_prof + 2 * folga_lateral;
externo_larg = interno_larg + 2 * parede;
externo_prof = interno_prof + 2 * parede;
altura_parede = piso + apoio_altura + placa_esp + altura_livre;

// Os apoios ficam sob os furos de canto da placa.
apoio_x = [folga_lateral + furo_borda + parede,
           parede + folga_lateral + placa_larg - furo_borda];
apoio_y = [folga_lateral + furo_borda + parede,
           parede + folga_lateral + placa_prof - furo_borda];

// ------------------------------------------------------------------- base

module apoios() {
  for (x = apoio_x, y = apoio_y)
    translate([x, y, piso])
      difference() {
        translate([-apoio_lado / 2, -apoio_lado / 2, 0])
          cube([apoio_lado, apoio_lado, apoio_altura]);
        // Bolso cego e quadrado. Quadrado de propósito: numa peça impressa o
        // furo redondo sai com a primeira camada estrangulada, e o parafuso
        // auto-atarraxante morde melhor os quatro cantos. 1 mm maciço no fundo
        // impede o parafuso de atravessar o piso.
        translate([-apoio_poco / 2, -apoio_poco / 2, 1])
          cube([apoio_poco, apoio_poco, apoio_altura]);
      }
}

module entalhes() {
  // Parede da frente (y = 0): força e fita, lado a lado.
  translate([ent_forca_pos, -1, altura_parede - ent_forca_alt])
    cube([ent_forca_larg, parede + 2, ent_forca_alt + 1]);
  translate([ent_fita_pos, -1, altura_parede - ent_fita_alt])
    cube([ent_fita_larg, parede + 2, ent_fita_alt + 1]);

  // Parede da esquerda (x = 0): acesso ao USB.
  translate([-1, ent_usb_pos, altura_parede - ent_usb_alt])
    cube([parede + 2, ent_usb_larg, ent_usb_alt + 1]);
}

module base() {
  difference() {
    cube([externo_larg, externo_prof, altura_parede]);
    // Cavidade
    translate([parede, parede, piso])
      cube([interno_larg, interno_prof, altura_parede]);
    entalhes();
  }
  apoios();
}

// ------------------------------------------------------------------ tampa

module tampa() {
  difference() {
    union() {
      cube([externo_larg, externo_prof, tampa_esp]);
      // Lábio que entra na cavidade e impede a tampa de deslizar.
      translate([parede + tampa_folga, parede + tampa_folga, -tampa_labio])
        difference() {
          cube([interno_larg - 2 * tampa_folga,
                interno_prof - 2 * tampa_folga,
                tampa_labio]);
          translate([parede, parede, -1])
            cube([interno_larg - 2 * tampa_folga - 2 * parede,
                  interno_prof - 2 * tampa_folga - 2 * parede,
                  tampa_labio + 2]);
        }
    }

    // Respiros. O regulador de 5 V esquenta quando a fita puxa corrente.
    for (i = [0 : respiro_qtd - 1])
      translate([externo_larg / 2 - respiro_comp / 2,
                 externo_prof / 2 - (respiro_qtd * 2 * respiro_larg) / 2
                   + i * 2 * respiro_larg,
                 -1])
        cube([respiro_comp, respiro_larg, tampa_esp + 2]);

    // Passagem dos parafusos, alinhada com os apoios da base. Quadrada pelo
    // mesmo motivo, e a cabeça do M3 cobre a diferença.
    for (x = apoio_x, y = apoio_y)
      translate([x - parafuso_passante / 2, y - parafuso_passante / 2, -1])
        cube([parafuso_passante, parafuso_passante, tampa_esp + 2]);
  }
}

// ------------------------------------------------------------------ saída

if (peca == "base")  base();
if (peca == "tampa") translate([0, 0, tampa_labio]) tampa();
if (peca == "ambas") {
  base();
  translate([externo_larg + 12, 0, tampa_labio]) tampa();
}
