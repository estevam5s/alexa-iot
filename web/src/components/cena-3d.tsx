"use client";

/**
 * Maquete 3D da montagem.
 *
 * O diagrama em SVG mostra o esquema elétrico; esta cena mostra o objeto. São
 * coisas diferentes e as duas ajudam: no esquema você confere a lógica, aqui
 * você confere em que borne o fio entra de verdade, girando a placa como
 * giraria na bancada.
 *
 * Three.js puro, sem react-three-fiber: a cena é montada uma vez e não depende
 * do ciclo de render do React, então o reconciliador só atrapalharia. O canvas
 * é transparente para herdar o fundo do cartão em qualquer tema.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play, RotateCcw, TriangleAlert } from "lucide-react";
import { cn } from "@/components/ui";

export type TipoMontagem = "ws2812" | "rele" | "tomada" | "ar" | "cortina";

/** Um fio entre dois pontos, com o texto que explica a ligação. */
type Ligacao = {
  id: string;
  de: string;
  para: string;
  texto: string;
  cor: number;
  a: [number, number, number];
  b: [number, number, number];
  /** Quanto o fio sobe no meio do caminho. Fio de potência sobe mais. */
  arco?: number;
  perigo?: boolean;
};

type Etiqueta = { id: string; texto: string; pos: [number, number, number] };

type Montagem = {
  ligacoes: Ligacao[];
  etiquetas: Etiqueta[];
  construir: (cena: THREE.Group, ligado: () => boolean) => (t: number) => void;
};

// Cores dos fios, iguais às do diagrama em SVG para não confundir quem alterna
// entre os dois.
const COR = {
  vermelho: 0xdc2626,
  preto: 0x525252,
  amarelo: 0xeab308,
  verde: 0x22c55e,
  azul: 0x3b82f6,
  branco: 0xd4d4d4,
};

// ---------------------------------------------------------------- primitivas

function caixa(
  larg: number,
  alt: number,
  prof: number,
  cor: number,
  opcoes: { metal?: number; brilho?: number; emissiva?: number } = {},
) {
  const material = new THREE.MeshStandardMaterial({
    color: cor,
    metalness: opcoes.metal ?? 0.1,
    roughness: opcoes.brilho ?? 0.65,
    emissive: opcoes.emissiva ?? 0x000000,
  });
  return new THREE.Mesh(new THREE.BoxGeometry(larg, alt, prof), material);
}

function cilindro(raio: number, alt: number, cor: number, lados = 24) {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(raio, raio, alt, lados),
    new THREE.MeshStandardMaterial({ color: cor, metalness: 0.3, roughness: 0.5 }),
  );
}

function posicionar(objeto: THREE.Object3D, x: number, y: number, z: number) {
  objeto.position.set(x, y, z);
  return objeto;
}

/** Fileira de pinos dourados, como a barra soldada na placa. */
function barraDePinos(quantidade: number, passo: number) {
  const grupo = new THREE.Group();
  const geometria = new THREE.BoxGeometry(0.06, 0.22, 0.06);
  const material = new THREE.MeshStandardMaterial({
    color: 0xd4a537,
    metalness: 0.85,
    roughness: 0.3,
  });
  const base = new THREE.BoxGeometry(quantidade * passo, 0.1, 0.16);
  const plastico = new THREE.Mesh(
    base,
    new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.9 }),
  );
  grupo.add(posicionar(plastico, 0, 0.05, 0));

  for (let i = 0; i < quantidade; i++) {
    const pino = new THREE.Mesh(geometria, material);
    posicionar(pino, (i - (quantidade - 1) / 2) * passo, 0.16, 0);
    grupo.add(pino);
  }
  return grupo;
}

/** Bloco de bornes verde com parafusos, o conector de potência do relé. */
function bornes(quantidade: number) {
  const grupo = new THREE.Group();
  for (let i = 0; i < quantidade; i++) {
    const corpo = caixa(0.42, 0.34, 0.4, 0x1f7a34, { brilho: 0.8 });
    posicionar(corpo, (i - (quantidade - 1) / 2) * 0.45, 0.17, 0);
    grupo.add(corpo);

    const parafuso = cilindro(0.09, 0.06, 0xb8b8b8, 12);
    posicionar(parafuso, (i - (quantidade - 1) / 2) * 0.45, 0.35, 0);
    grupo.add(parafuso);
  }
  return grupo;
}

// ------------------------------------------------------------------- módulos

/**
 * ESP32 Freenove: PCB, blindagem do módulo, conector USB e as duas barras de
 * pinos. Fica com o eixo maior em X, USB para a esquerda, como na foto.
 */
function placaEsp32() {
  const grupo = new THREE.Group();

  const pcb = caixa(5.4, 0.14, 2.6, 0x123a2a, { brilho: 0.55 });
  grupo.add(posicionar(pcb, 0, 0.07, 0));

  // Blindagem metálica do módulo WROOM.
  const modulo = caixa(1.7, 0.28, 1.6, 0xb9bcc0, { metal: 0.9, brilho: 0.35 });
  grupo.add(posicionar(modulo, -0.5, 0.28, 0));

  // Antena em serpentina: uma placa clara na ponta do módulo.
  const antena = caixa(0.7, 0.06, 1.5, 0x1a5c42, { brilho: 0.6 });
  grupo.add(posicionar(antena, 0.7, 0.17, 0));

  const usb = caixa(0.5, 0.3, 0.85, 0xc8cbd0, { metal: 0.9, brilho: 0.3 });
  grupo.add(posicionar(usb, -2.6, 0.25, 0));

  for (const lado of [-1, 1]) {
    const barra = barraDePinos(19, 0.26);
    posicionar(barra, 0.15, 0.14, lado * 1.1);
    grupo.add(barra);
  }

  // Botões BOOT e EN.
  grupo.add(posicionar(caixa(0.3, 0.16, 0.3, 0x2b2b2b), -1.85, 0.2, 0.72));
  grupo.add(posicionar(caixa(0.3, 0.16, 0.3, 0x2b2b2b), -1.85, 0.2, -0.72));

  // LED de energia: sempre aceso, ajuda a localizar a orientação da placa.
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xaa1109 }),
  );
  grupo.add(posicionar(led, -2.1, 0.18, 0.35));

  return grupo;
}

/**
 * Arduino UNO R4 WiFi.
 *
 * Vale desenhar separado do ESP32 porque as diferenças são justamente as que
 * confundem na bancada: o conector é USB-C e não micro-USB, existe um jaque de
 * alimentação que o ESP32 não tem, os pinos são nomeados D0..D13 em vez de
 * GPIO, e o módulo prateado do canto é o ESP32-S3 que faz o rádio — quem olha
 * rápido acha que é a placa inteira.
 */
function placaUnoR4() {
  const grupo = new THREE.Group();

  // O azul-petróleo da Arduino. Mais claro que o verde do ESP32 de propósito:
  // numa cena com as duas, a cor é o que separa à distância.
  const pcb = caixa(5.4, 0.16, 4.0, 0x0d6b73, { brilho: 0.5 });
  grupo.add(posicionar(pcb, 0, 0.08, 0));

  // Módulo de rádio ESP32-S3, blindado.
  const radio = caixa(1.5, 0.26, 1.2, 0xb9bcc0, { metal: 0.9, brilho: 0.35 });
  grupo.add(posicionar(radio, -1.5, 0.28, -1.2));

  // USB-C: baixo e largo, diferente do micro-USB do ESP32.
  const usb = caixa(0.45, 0.24, 1.0, 0xc8cbd0, { metal: 0.9, brilho: 0.3 });
  grupo.add(posicionar(usb, -2.7, 0.24, -0.9));

  // Jaque de alimentação, o cilindro preto do canto.
  const jaque = cilindro(0.32, 0.9, 0x111111, 16);
  jaque.rotation.z = Math.PI / 2;
  grupo.add(posicionar(jaque, -2.5, 0.35, 1.2));

  // Microcontrolador Renesas RA4M1, quadrado no meio.
  grupo.add(posicionar(caixa(0.9, 0.14, 0.9, 0x1a1a1a, { brilho: 0.4 }), -0.1, 0.22, 0.1));

  // A matriz de 12x8 LEDs, que é o que esta placa tem de único — e que o
  // firmware usa como painel de estado sem custar componente nenhum.
  const matriz = new THREE.Group();
  for (let linha = 0; linha < 8; linha++) {
    for (let coluna = 0; coluna < 12; coluna++) {
      const ponto = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8),
        new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0x000000 }),
      );
      ponto.name = `matriz-${linha}-${coluna}`;
      posicionar(ponto, (coluna - 5.5) * 0.11, 0.18, (linha - 3.5) * 0.11);
      matriz.add(ponto);
    }
  }
  posicionar(matriz, 1.0, 0, 0.1);
  grupo.add(matriz);

  // Barras de pinos fêmea, como num Arduino.
  for (const z of [-1.75, 1.75]) {
    const barra = barraDePinos(10, 0.3);
    posicionar(barra, 0.4, 0.16, z);
    grupo.add(barra);
  }

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x0b3f1c }),
  );
  grupo.add(posicionar(led, -2.2, 0.2, 0.2));

  return grupo;
}

/**
 * Motor tubular de cortina, no trilho, com o tecido.
 *
 * O tecido é uma peça só que muda de largura na animação: é o suficiente para
 * ler "abriu" e "fechou" de relance, e não vale simular pregas num diagrama
 * cujo assunto é onde o fio entra.
 */
function motorCortina() {
  const grupo = new THREE.Group();

  // Trilho.
  grupo.add(posicionar(caixa(6.4, 0.22, 0.35, 0xd8d8d4, { brilho: 0.7 }), 0, 3.3, 0));

  // Motor tubular na ponta, que é onde ele fica de verdade.
  const motor = cilindro(0.42, 1.5, 0xe8e8e4, 20);
  motor.rotation.z = Math.PI / 2;
  grupo.add(posicionar(motor, -2.7, 3.0, 0));
  grupo.add(posicionar(caixa(0.5, 0.3, 0.4, 0xbdbdb8, { brilho: 0.6 }), -1.85, 3.0, 0));

  // Tecido. `name` para a animação achar sem percorrer a cena inteira.
  const tecido = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xc9b79c, roughness: 0.95 }),
  );
  tecido.name = "tecido-cortina";
  grupo.add(tecido);

  return grupo;
}

/** Módulo relé de um canal: PCB azul, relé preto, bornes e opto-acoplador. */
function moduloRele() {
  const grupo = new THREE.Group();

  const pcb = caixa(2.6, 0.13, 1.9, 0x1b4fa0, { brilho: 0.55 });
  grupo.add(posicionar(pcb, 0, 0.065, 0));

  const rele = caixa(1.2, 0.85, 1.1, 0x1a1a1a, { brilho: 0.75 });
  grupo.add(posicionar(rele, 0.35, 0.55, 0));

  // Serigrafia clara no topo do relé: só um retângulo, mas dá a leitura certa.
  grupo.add(posicionar(caixa(0.9, 0.02, 0.7, 0x3d3d3d), 0.35, 0.98, 0));

  const bloco = bornes(3);
  posicionar(bloco, -0.85, 0.13, 0);
  grupo.add(bloco);

  const pinos = barraDePinos(3, 0.28);
  posicionar(pinos, 0.9, 0.13, 0.72);
  grupo.add(pinos);

  const opto = caixa(0.35, 0.22, 0.55, 0x111111);
  grupo.add(posicionar(opto, 0.9, 0.24, -0.3));

  const ledRele = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x0b3f1c }),
  );
  ledRele.name = "led-rele";
  grupo.add(posicionar(ledRele, 1.05, 0.2, -0.72));

  return grupo;
}

/** Fita WS2812B: régua com os LEDs em cima, o primeiro marcado como DIN. */
function fitaLed(quantidade = 12) {
  const grupo = new THREE.Group();
  const trilho = caixa(quantidade * 0.42, 0.08, 0.55, 0xf5f5f5, { brilho: 0.8 });
  grupo.add(posicionar(trilho, 0, 0.04, 0));

  for (let i = 0; i < quantidade; i++) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.09, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xf0f0f0, emissive: 0x000000 }),
    );
    led.name = `led-${i}`;
    posicionar(led, (i - (quantidade - 1) / 2) * 0.42, 0.12, 0);
    grupo.add(led);
  }

  // Marca do lado de entrada: WS2812B tem sentido e entrar pelo DOUT não acende.
  grupo.add(
    posicionar(caixa(0.1, 0.1, 0.6, 0x22c55e), -(quantidade * 0.42) / 2 - 0.06, 0.08, 0),
  );

  return grupo;
}

/** Cafeteira: base, corpo, jarra e alça. Só precisa ser reconhecível. */
function cafeteira() {
  const grupo = new THREE.Group();

  grupo.add(posicionar(caixa(1.8, 0.25, 1.5, 0x2a2a2e, { brilho: 0.6 }), 0, 0.12, 0));
  grupo.add(posicionar(caixa(1.7, 2.1, 0.7, 0x35353a, { brilho: 0.5 }), 0, 1.2, -0.4));

  const jarra = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.44, 1.05, 20, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x9fb6c8,
      transparent: true,
      opacity: 0.45,
      roughness: 0.15,
      metalness: 0.1,
      side: THREE.DoubleSide,
    }),
  );
  grupo.add(posicionar(jarra, 0, 0.78, 0.3));

  // Café dentro da jarra.
  const cafe = cilindro(0.45, 0.5, 0x4a2a16, 20);
  grupo.add(posicionar(cafe, 0, 0.55, 0.3));

  const alca = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.06, 8, 18, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x1f1f22, roughness: 0.8 }),
  );
  alca.rotation.z = Math.PI / 2;
  alca.rotation.y = Math.PI / 2;
  grupo.add(posicionar(alca, 0.6, 0.8, 0.3));

  const painel = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.16, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x101013, emissive: 0x000000 }),
  );
  painel.name = "painel-cafeteira";
  grupo.add(posicionar(painel, 0, 1.9, -0.03));

  return grupo;
}

/** Echo Dot: cilindro com o anel de luz no topo. */
function alexa() {
  const grupo = new THREE.Group();

  const corpo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.85, 32),
    new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.95 }),
  );
  grupo.add(posicionar(corpo, 0, 0.42, 0));

  const topo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.95, 0.08, 32),
    new THREE.MeshStandardMaterial({ color: 0x232327, roughness: 0.7 }),
  );
  grupo.add(posicionar(topo, 0, 0.88, 0));

  const anel = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.06, 10, 40),
    new THREE.MeshStandardMaterial({ color: 0x00a8e1, emissive: 0x0077a8 }),
  );
  anel.name = "anel-alexa";
  anel.rotation.x = Math.PI / 2;
  grupo.add(posicionar(anel, 0, 0.9, 0));

  return grupo;
}

/** Fonte chaveada: bloco preto com o cabo saindo. */
function fonte(rotulo5v: boolean) {
  const grupo = new THREE.Group();
  grupo.add(posicionar(caixa(1.5, 0.7, 1.0, 0x141416, { brilho: 0.85 }), 0, 0.35, 0));
  grupo.add(
    posicionar(
      caixa(0.9, 0.02, 0.5, rotulo5v ? 0x22c55e : 0xeab308, { brilho: 1 }),
      0,
      0.71,
      0,
    ),
  );
  return grupo;
}

/** Tomada da parede, para o lado de rede elétrica. */
function tomada() {
  const grupo = new THREE.Group();
  grupo.add(posicionar(caixa(1.3, 1.3, 0.18, 0xe8e8ea, { brilho: 0.9 }), 0, 0.65, 0));

  const furo = new THREE.MeshStandardMaterial({ color: 0x111111 });
  for (const x of [-0.28, 0.28]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 12), furo);
    f.rotation.x = Math.PI / 2;
    grupo.add(posicionar(f, x, 0.78, -0.1));
  }
  const terra = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 12), furo);
  terra.rotation.x = Math.PI / 2;
  grupo.add(posicionar(terra, 0, 0.42, -0.1));

  return grupo;
}

// -------------------------------------------------------------------- fiação

/**
 * Split de parede. O que importa na maquete é a janelinha escura do painel: é
 * ela que recebe o infravermelho, e apontar o LED para o lugar errado é o
 * motivo número um de "o comando sai e o aparelho não obedece".
 */
function arCondicionado() {
  const grupo = new THREE.Group();

  const corpo = caixa(4.6, 1.5, 1.5, 0xf2f2f0, { brilho: 0.5 });
  grupo.add(posicionar(corpo, 0, 0.75, 0));

  // Aleta de saída de ar, inclinada, na frente e embaixo.
  const aleta = caixa(4.0, 0.12, 0.9, 0xe4e4e0, { brilho: 0.6 });
  aleta.rotation.x = -0.5;
  grupo.add(posicionar(aleta, 0, 0.28, 0.62));

  // Grade de entrada: três frisos rasos no topo, só para ler como aparelho.
  for (let i = 0; i < 3; i++) {
    grupo.add(posicionar(caixa(3.8, 0.03, 0.06, 0xd8d8d4), 0, 1.42, -0.3 + i * 0.3));
  }

  // A janela do receptor. Fica com nome próprio porque a cena a acende quando
  // o comando chega — é o retorno visual de que o feixe encontrou o alvo.
  const janela = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.3, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: 0x000000 }),
  );
  janela.name = "janela-ar";
  grupo.add(posicionar(janela, 1.5, 0.62, 0.78));

  return grupo;
}

/**
 * O emissor: LED infravermelho, transistor e os dois resistores numa
 * protoboard pequena. O transistor tem tamanho exagerado de propósito — é a
 * peça que todo mundo omite, e omiti-la é o que mata o alcance.
 */
function emissorIr() {
  const grupo = new THREE.Group();

  const placa = caixa(2.6, 0.22, 1.6, 0xf0efe9, { brilho: 0.85 });
  grupo.add(posicionar(placa, 0, 0.11, 0));

  // Furos da protoboard: duas fileiras bastam para dar a textura.
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      grupo.add(posicionar(caixa(0.07, 0.02, 0.07, 0xc9c8c2), -1.0 + i * 0.25, 0.23, lado * 0.35));
    }
  }

  // Transistor 2N2222: meia-lua preta com três pernas.
  const transistor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.42, 16, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 }),
  );
  transistor.rotation.y = -Math.PI / 2;
  grupo.add(posicionar(transistor, -0.55, 0.43, 0));

  // Os dois resistores, deitados. Cores diferentes só para poderem ser citados
  // separadamente na lista de ligações.
  const r1 = cilindro(0.09, 0.5, 0xd6c9a0, 12);
  r1.rotation.z = Math.PI / 2;
  grupo.add(posicionar(r1, -1.35, 0.3, 0.35));
  const r2 = cilindro(0.09, 0.5, 0xbfa77a, 12);
  r2.rotation.z = Math.PI / 2;
  grupo.add(posicionar(r2, -1.35, 0.3, -0.35));

  // O LED infravermelho: cúpula transparente. Acende em roxo na cena porque é
  // assim que a câmera do celular o mostra — a olho nu não se vê nada, e essa
  // é justamente a dica de diagnóstico que a página ensina.
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0xdcd8f0,
      emissive: 0x000000,
      roughness: 0.25,
      metalness: 0.05,
    }),
  );
  led.name = "led-ir";
  grupo.add(posicionar(led, 0.95, 0.42, 0));
  grupo.add(posicionar(cilindro(0.21, 0.2, 0xcfcbe4, 16), 0.95, 0.28, 0));

  return grupo;
}

/**
 * Fio entre dois pontos. O arco no meio é o que faz parecer fio e não linha:
 * jumper de bancada nunca fica esticado.
 */
function criarFio(lig: Ligacao) {
  const a = new THREE.Vector3(...lig.a);
  const b = new THREE.Vector3(...lig.b);
  const arco = lig.arco ?? 0.9;

  const meio = a.clone().lerp(b, 0.5);
  meio.y += arco;
  const um = a.clone().lerp(meio, 0.5);
  um.y += arco * 0.25;
  const dois = meio.clone().lerp(b, 0.5);
  dois.y += arco * 0.25;

  const curva = new THREE.CatmullRomCurve3([a, um, meio, dois, b]);
  const geometria = new THREE.TubeGeometry(curva, 48, lig.perigo ? 0.075 : 0.055, 8, false);
  const material = new THREE.MeshStandardMaterial({
    color: lig.cor,
    roughness: 0.4,
    metalness: 0.1,
    transparent: true,
    opacity: 1,
    emissive: new THREE.Color(lig.cor).multiplyScalar(0.15),
  });

  const fio = new THREE.Mesh(geometria, material);
  fio.name = `fio-${lig.id}`;

  // Bolinhas nas pontas: marcam o borne exato onde o fio encosta.
  const grupo = new THREE.Group();
  grupo.add(fio);
  for (const ponta of [a, b]) {
    const marca = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 12),
      new THREE.MeshStandardMaterial({ color: lig.cor, emissive: lig.cor, roughness: 0.4 }),
    );
    marca.position.copy(ponta);
    grupo.add(marca);
  }
  grupo.userData.ligacao = lig.id;
  return grupo;
}

// ------------------------------------------------------------------ montagens

/**
 * As três montagens do projeto. Cada uma devolve o que desenhar, onde ficam as
 * etiquetas e uma função de animação chamada a cada quadro.
 */
function montagemFita(): Montagem {
  const ligacoes: Ligacao[] = [
    {
      id: "dados",
      de: "GPIO13",
      para: "DIN da fita",
      texto:
        "O dado de cor sai por aqui. O resistor de 330 Ω vai em série, o mais perto possível da fita: ele segura o degrau de tensão que degrada o primeiro LED.",
      cor: COR.verde,
      a: [1.2, 0.35, 1.1],
      b: [4.6, 0.15, 1.6],
      arco: 0.7,
    },
    {
      id: "terra-esp",
      de: "GND do ESP32",
      para: "GND da fita e da fonte",
      texto:
        "O terra precisa ser comum aos três. Sem essa referência o sinal de dados não tem contra quem se medir e a fita acende cores aleatórias.",
      cor: COR.preto,
      a: [0.4, 0.35, 1.1],
      b: [4.6, 0.1, 2.1],
      arco: 0.55,
    },
    {
      id: "forca-fita",
      de: "+5V da fonte",
      para: "5V da fita",
      texto:
        "A fita é alimentada pela fonte, nunca pelo pino 5V do ESP32. Sessenta LEDs no branco pleno puxam cerca de 3,6 A e a placa não entrega isso.",
      cor: COR.vermelho,
      a: [4.4, 0.6, -2.2],
      b: [5.2, 0.12, 1.05],
      arco: 1.1,
    },
    {
      id: "terra-fonte",
      de: "GND da fonte",
      para: "GND do ESP32",
      texto:
        "Fecha o circuito de alimentação. Junto com o fio anterior é o par que leva energia; o de dados só carrega informação.",
      cor: COR.preto,
      a: [3.9, 0.6, -2.2],
      b: [0.0, 0.35, -1.1],
      arco: 1.4,
    },
    {
      id: "voz",
      de: "Alexa",
      para: "nuvem e ESP32",
      texto:
        "A Alexa não fala direto com a placa. A voz vai para a Amazon, que chama o Sinric Pro, que já mantém uma conexão aberta com o ESP32. Por isso funciona de qualquer lugar, não só na mesma rede.",
      cor: COR.azul,
      a: [-4.4, 1.0, 2.6],
      b: [-2.2, 0.4, 1.1],
      arco: 1.6,
    },
  ];

  const etiquetas: Etiqueta[] = [
    { id: "esp", texto: "ESP32 WROOM", pos: [-0.5, 0.7, 0] },
    { id: "fita", texto: "Fita WS2812B", pos: [5.6, 0.6, 1.6] },
    { id: "fonte", texto: "Fonte 5V", pos: [4.1, 1.1, -2.2] },
    { id: "alexa", texto: "Echo", pos: [-4.4, 1.5, 2.6] },
  ];

  return {
    ligacoes,
    etiquetas,
    construir(raiz, ligado) {
      raiz.add(posicionar(placaEsp32(), 0, 0, 0));

      const fita = fitaLed(12);
      posicionar(fita, 6.0, 0, 1.6);
      raiz.add(fita);

      raiz.add(posicionar(fonte(true), 4.15, 0, -2.2));
      raiz.add(posicionar(alexa(), -4.4, 0, 2.6));

      const leds: THREE.Mesh[] = [];
      fita.traverse((o) => {
        if (o instanceof THREE.Mesh && o.name.startsWith("led-")) leds.push(o);
      });

      return (t) => {
        // Onda de cor percorrendo a fita, como o efeito arco-íris do firmware.
        leds.forEach((led, i) => {
          const material = led.material as THREE.MeshStandardMaterial;
          if (!ligado()) {
            material.emissive.setHex(0x000000);
            material.color.setHex(0xf0f0f0);
            return;
          }
          const matiz = ((t * 0.12 + i / leds.length) % 1 + 1) % 1;
          material.color.setHSL(matiz, 0.9, 0.55);
          material.emissive.setHSL(matiz, 0.9, 0.35);
        });
      };
    },
  };
}

function montagemRele(naRede: boolean): Montagem {
  // O lado de controle é idêntico nas duas montagens. O que muda é o que sai
  // dos bornes, e é justamente ali que uma versão é inofensiva e a outra mata.
  const controle: Ligacao[] = [
    {
      id: "sinal",
      de: "GPIO26",
      para: "IN do relé",
      texto:
        "O comando. Um nível lógico aqui aciona o opto-acoplador, que aciona a bobina. É corrente de miliamperes: o GPIO não chaveia a carga, só avisa o relé.",
      cor: COR.amarelo,
      a: [1.7, 0.35, -1.1],
      b: [4.35, 0.35, -1.28],
      arco: 0.6,
    },
    {
      id: "vcc",
      de: "5V (VIN)",
      para: "VCC do relé",
      texto:
        "Alimentação da bobina. Use o pino de 5V, não o de 3.3V: a bobina puxa cerca de 70 mA e o regulador de 3.3V da placa não dá conta.",
      cor: COR.vermelho,
      a: [1.44, 0.35, -1.1],
      b: [4.63, 0.35, -1.28],
      arco: 0.75,
    },
    {
      id: "gnd",
      de: "GND",
      para: "GND do relé",
      texto: "Referência comum entre a placa e o módulo. Sem ela o relé pode acionar sozinho.",
      cor: COR.preto,
      a: [1.18, 0.35, -1.1],
      b: [4.07, 0.35, -1.28],
      arco: 0.45,
    },
    {
      id: "voz",
      de: "Alexa",
      para: "nuvem e ESP32",
      texto:
        "A voz vai para a Amazon, que chama o Sinric Pro, que mantém uma conexão aberta com o ESP32. Nada disso passa pelo seu roteador local, então funciona de fora de casa.",
      cor: COR.azul,
      a: [-4.4, 1.0, 2.6],
      b: [-2.2, 0.4, 1.1],
      arco: 1.6,
    },
  ];

  const potenciaBaixa: Ligacao[] = [
    {
      id: "com",
      de: "+12V da fonte",
      para: "COM do relé",
      texto:
        "O positivo da fonte entra no borne comum. É este fio que o relé interrompe quando a fita está apagada.",
      cor: COR.vermelho,
      a: [4.3, 0.7, -3.4],
      b: [3.55, 0.5, -0.35],
      arco: 1.2,
    },
    {
      id: "no",
      de: "NO do relé",
      para: "+12V da fita",
      texto:
        "Use o contato NO, nunca o NC. Com NO a fita fica apagada se o ESP32 estiver desligado ou reiniciando; com NC ela acenderia sozinha em toda queda de energia.",
      cor: COR.vermelho,
      a: [3.55, 0.5, 0.35],
      b: [7.0, 0.2, 1.4],
      arco: 0.9,
    },
    {
      id: "negativo",
      de: "negativo da fonte",
      para: "negativo da fita e GND do ESP32",
      texto:
        "O negativo não passa pelo relé: vai direto para a fita e é o mesmo GND do ESP32. Um único terra para tudo.",
      cor: COR.preto,
      a: [3.75, 0.7, -3.4],
      b: [7.0, 0.12, 2.0],
      arco: 1.8,
    },
  ];

  const potenciaRede: Ligacao[] = [
    {
      id: "fase",
      de: "fase da tomada",
      para: "COM do relé",
      texto:
        "Só a fase passa pelo relé, e só com o plugue fora da tomada. Confira com uma chave de teste qual é a fase antes de encostar: em instalação antiga a cor do fio não é garantia de nada.",
      cor: COR.vermelho,
      a: [7.2, 0.75, -2.5],
      b: [3.55, 0.5, -0.35],
      arco: 1.3,
      perigo: true,
    },
    {
      id: "fase-chaveada",
      de: "NO do relé",
      para: "fase da cafeteira",
      texto:
        "A fase que sobrou, agora sob controle do relé. Contato NO: com o ESP32 desligado a cafeteira fica desligada, que é como tem que ser em aparelho que esquenta.",
      cor: COR.vermelho,
      a: [3.55, 0.5, 0.35],
      b: [7.0, 0.35, 1.4],
      arco: 1.0,
      perigo: true,
    },
    {
      id: "neutro",
      de: "neutro da tomada",
      para: "neutro da cafeteira",
      texto:
        "Passa direto, sem tocar no relé. Chavear o neutro é o erro clássico: a cafeteira ficaria energizada por dentro mesmo aparentando estar desligada.",
      cor: COR.azul,
      a: [7.5, 0.4, -2.5],
      b: [7.4, 0.3, 1.4],
      arco: 0.7,
      perigo: true,
    },
    {
      id: "terra",
      de: "terra da tomada",
      para: "carcaça da cafeteira",
      texto:
        "Nunca interrompa o terra. É ele que manda a corrente para o chão em vez de para a sua mão se um fio interno encostar na carcaça.",
      cor: COR.verde,
      a: [7.2, 0.25, -2.5],
      b: [6.6, 0.15, 1.4],
      arco: 0.5,
    },
  ];

  const etiquetas: Etiqueta[] = [
    { id: "esp", texto: "ESP32 WROOM", pos: [-0.5, 0.7, 0] },
    { id: "rele", texto: "Módulo relé", pos: [4.5, 1.2, 0] },
    { id: "alexa", texto: "Echo", pos: [-4.4, 1.5, 2.6] },
    naRede
      ? { id: "carga", texto: "Cafeteira", pos: [7.4, 2.4, 1.4] }
      : { id: "carga", texto: "Fita de LED", pos: [7.4, 0.7, 1.7] },
    naRede
      ? { id: "rede", texto: "Tomada 127V", pos: [7.4, 1.6, -2.5] }
      : { id: "rede", texto: "Fonte 12V", pos: [4.0, 1.1, -3.4] },
  ];

  return {
    ligacoes: [...controle, ...(naRede ? potenciaRede : potenciaBaixa)],
    etiquetas,
    construir(raiz, ligado) {
      raiz.add(posicionar(placaEsp32(), 0, 0, 0));

      const rele = moduloRele();
      posicionar(rele, 4.5, 0, 0);
      raiz.add(rele);

      raiz.add(posicionar(alexa(), -4.4, 0, 2.6));

      let painel: THREE.Mesh | null = null;
      const leds: THREE.Mesh[] = [];

      if (naRede) {
        const maquina = cafeteira();
        posicionar(maquina, 7.4, 0, 1.4);
        raiz.add(maquina);
        raiz.add(posicionar(tomada(), 7.4, 0, -2.5));

        maquina.traverse((o) => {
          if (o instanceof THREE.Mesh && o.name === "painel-cafeteira") painel = o;
        });

        // Painel vermelho translúcido: a linha invisível entre o seguro e o
        // perigoso, no mesmo lugar em que o diagrama SVG desenha a divisória.
        const divisoria = new THREE.Mesh(
          new THREE.PlaneGeometry(7, 5),
          new THREE.MeshBasicMaterial({
            color: 0xdc2626,
            transparent: true,
            opacity: 0.05,
            side: THREE.DoubleSide,
          }),
        );
        divisoria.rotation.y = Math.PI / 2;
        raiz.add(posicionar(divisoria, 6.1, 2.5, 0));
      } else {
        const fita = fitaLed(12);
        posicionar(fita, 8.4, 0, 1.7);
        raiz.add(fita);
        raiz.add(posicionar(fonte(false), 4.0, 0, -3.4));
        fita.traverse((o) => {
          if (o instanceof THREE.Mesh && o.name.startsWith("led-")) leds.push(o);
        });
      }

      let ledRele: THREE.Mesh | null = null;
      rele.traverse((o) => {
        if (o instanceof THREE.Mesh && o.name === "led-rele") ledRele = o;
      });

      return () => {
        const ativo = ligado();

        if (ledRele) {
          const m = (ledRele as THREE.Mesh).material as THREE.MeshStandardMaterial;
          m.emissive.setHex(ativo ? 0x22c55e : 0x0b3f1c);
        }
        if (painel) {
          const m = (painel as THREE.Mesh).material as THREE.MeshStandardMaterial;
          m.emissive.setHex(ativo ? 0xb45309 : 0x000000);
        }
        for (const led of leds) {
          const m = led.material as THREE.MeshStandardMaterial;
          m.emissive.setHex(ativo ? 0xd97706 : 0x000000);
          m.color.setHex(ativo ? 0xfbbf24 : 0xf0f0f0);
        }
      };
    },
  };
}

/**
 * Ar-condicionado por infravermelho.
 *
 * Esta montagem é diferente das outras num ponto que a maquete deixa óbvio: o
 * último trecho não é um fio. Entre o ESP32 e o aparelho existe ar, e o
 * comando atravessa como luz. Por isso a cena desenha o feixe: ele é a ligação
 * mais frágil do circuito e a única que não dá para conferir com multímetro.
 */
function montagemAr(): Montagem {
  const ligacoes: Ligacao[] = [
    {
      id: "base",
      de: "GPIO 4 do ESP32",
      para: "resistor 1 kΩ e base do transistor",
      texto:
        "O GPIO não aciona o LED, aciona o transistor. O resistor de 1 kΩ limita a corrente de base — sem ele o pino trabalha no limite e o transistor satura de qualquer jeito.",
      cor: COR.amarelo,
      a: [1.6, 0.3, -1.1],
      b: [5.1, 0.35, -0.35],
      arco: 0.8,
    },
    {
      id: "emissor",
      de: "emissor do transistor",
      para: "GND do ESP32",
      texto:
        "O terra comum outra vez. O transistor liga o LED ao terra quando conduz, e esse terra tem que ser o mesmo do ESP32 para o sinal na base significar alguma coisa.",
      cor: COR.preto,
      a: [5.85, 0.35, 0.1],
      b: [1.6, 0.3, 1.1],
      arco: 0.9,
    },
    {
      id: "coletor",
      de: "coletor do transistor",
      para: "catodo do LED infravermelho",
      texto:
        "O lado que o transistor chaveia. Catodo é a perna curta, do lado achatado da cúpula. Invertido, o LED simplesmente não acende — e como ele não acende visivelmente nunca, você não descobre olhando.",
      cor: COR.branco,
      a: [5.85, 0.5, 0],
      b: [7.35, 0.42, 0],
      arco: 0.35,
    },
    {
      id: "anodo",
      de: "anodo do LED",
      para: "resistor 100 Ω e 5V",
      texto:
        "O 5V vem do pino VIN, não do 3V3: é a corrente maior que dá alcance. O resistor de 100 Ω é o que impede o LED de virar fusível — 5V direto o queima no primeiro pulso longo.",
      cor: COR.vermelho,
      a: [7.55, 0.42, 0],
      b: [1.6, 0.3, -0.45],
      arco: 1.4,
    },
    {
      id: "feixe",
      de: "LED infravermelho",
      para: "janela do ar-condicionado",
      texto:
        "Este trecho é luz, não cobre. Precisa de linha de visada até a janelinha escura do painel, ou de uma parede em frente a ela para rebater. Móvel na frente, LED torto ou distância grande demais e o aparelho não recebe nada — mesmo com todo o circuito correto.",
      cor: 0x8b5cf6,
      a: [7.5, 0.5, 0],
      b: [12.0, 1.5, -1.2],
      arco: 0.2,
    },
  ];

  const etiquetas: Etiqueta[] = [
    { id: "esp", texto: "ESP32 WROOM", pos: [-0.5, 0.7, 0] },
    { id: "emissor-ir", texto: "LED IR + transistor", pos: [6.4, 1.1, 0] },
    { id: "alexa", texto: "Echo", pos: [-4.4, 1.5, 2.6] },
    { id: "ar", texto: "Ar-condicionado", pos: [12.0, 3.0, -1.2] },
  ];

  return {
    ligacoes,
    etiquetas,
    construir(raiz, ligado) {
      raiz.add(posicionar(placaEsp32(), 0, 0, 0));
      raiz.add(posicionar(alexa(), -4.4, 0, 2.6));

      const emissor = emissorIr();
      posicionar(emissor, 6.4, 0, 0);
      raiz.add(emissor);

      const ar = arCondicionado();
      posicionar(ar, 12.0, 1.6, -1.2);
      raiz.add(ar);

      let ledIr: THREE.Mesh | null = null;
      emissor.traverse((o) => {
        if (o instanceof THREE.Mesh && o.name === "led-ir") ledIr = o;
      });
      let janela: THREE.Mesh | null = null;
      ar.traverse((o) => {
        if (o instanceof THREE.Mesh && o.name === "janela-ar") janela = o;
      });

      // O feixe: um cone fino do LED até a janela. Fica invisível quando o
      // aparelho está desligado, porque infravermelho parado não existe.
      const alcance = new THREE.Vector3(12.0 - 7.5, 2.22 - 0.42, -1.2 - 0.0);
      const feixe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.75, alcance.length(), 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x8b5cf6,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      // O cilindro nasce em pé; girá-lo para o alvo é o que faz o cone apontar.
      feixe.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        alcance.clone().normalize(),
      );
      const meio = new THREE.Vector3(7.5, 0.42, 0).add(alcance.clone().multiplyScalar(0.5));
      feixe.position.copy(meio);
      raiz.add(feixe);

      return (t: number) => {
        const ativo = ligado();
        // Pulsar não é enfeite: o infravermelho é enviado em rajadas, e o
        // pulso lembra que o LED não fica ligado, ele pisca a 38 kHz.
        const pulso = ativo ? 0.55 + Math.sin(t * 6) * 0.25 : 0;

        if (ledIr) {
          const m = (ledIr as THREE.Mesh).material as THREE.MeshStandardMaterial;
          m.emissive.setRGB(0.45 * pulso, 0.2 * pulso, 0.85 * pulso);
        }
        if (janela) {
          const m = (janela as THREE.Mesh).material as THREE.MeshStandardMaterial;
          m.emissive.setRGB(0.25 * pulso, 0.1 * pulso, 0.5 * pulso);
        }
        (feixe.material as THREE.MeshBasicMaterial).opacity = 0.12 * pulso;
      };
    },
  };
}

/**
 * Cortina motorizada no Arduino UNO R4 WiFi.
 *
 * Duas coisas separam esta montagem das outras três, e a maquete existe para
 * deixar as duas óbvias.
 *
 * A primeira é a placa. É a única montagem do projeto que não é de ESP32, e os
 * pinos não se chamam GPIO: o fio de sinal vai no D7. Quem chega da montagem da
 * cafeteira procurando o GPIO 26 não acha, e não porque errou — porque a
 * numeração é outra.
 *
 * A segunda é que aqui a rede elétrica volta. O desenho de potência é o mesmo
 * da cafeteira, e pelo mesmo motivo: só a fase passa pelo relé, o neutro vai
 * direto ao motor, e o contato é o NO. Um motor de cortina é mais perdoador que
 * uma resistência que esquenta, mas ele está preso no alto de uma janela, onde
 * dar manutenção depois é bem menos confortável.
 */
function montagemCortina(): Montagem {
  const controle: Ligacao[] = [
    {
      id: "sinal",
      de: "D7 e D8 do Arduino",
      para: "IN1 e IN2 do relé",
      texto:
        "O comando, em dois fios. Um relé energiza o motor num sentido só — com um contato existe abrir e existe parar, mas não existe fechar. D7 sobe, D8 desce, e os dois nunca fecham juntos: o firmware passa por parado antes de inverter. Repare no nome do pino: aqui é D7, e não GPIO 26 como na cafeteira.",
      cor: COR.amarelo,
      a: [1.7, 0.4, -1.75],
      b: [4.35, 0.35, -1.28],
      arco: 0.6,
    },
    {
      id: "vcc",
      de: "5V do Arduino",
      para: "VCC do relé",
      texto:
        "Alimentação da bobina, que puxa uns 70 mA. Quem sustenta isso é a fonte externa de 5 V ligada no jaque da placa; o USB do computador serve para gravar, não para o projeto montado.",
      cor: COR.vermelho,
      a: [1.44, 0.4, -1.75],
      b: [4.63, 0.35, -1.28],
      arco: 0.75,
    },
    {
      id: "gnd",
      de: "GND do Arduino",
      para: "GND do relé",
      texto:
        "Referência comum. Sem ela o módulo pode acionar sozinho, com o relé clicando sem ninguém pedir — e isso numa cortina é o motor arrancando de madrugada.",
      cor: COR.preto,
      a: [1.18, 0.4, -1.75],
      b: [4.07, 0.35, -1.28],
      arco: 0.45,
    },
    {
      id: "fonte",
      de: "fonte 5V",
      para: "jaque do Arduino",
      texto:
        "A fonte alimenta a placa e, por ela, a bobina do relé. Uma fonte isolada e de boa qualidade: ela é o que separa a eletrônica de 5 V da rede elétrica que passa a meio palmo dali.",
      cor: COR.vermelho,
      a: [3.4, 0.55, -3.6],
      b: [-2.5, 0.35, 1.2],
      arco: 1.4,
    },
    {
      id: "voz",
      de: "Alexa",
      para: "nuvem e placa",
      texto:
        "⚠️ Neste projeto a voz NÃO chega direto no firmware. A SinricPro, que é a ponte com a Alexa, não compila para o Renesas do UNO R4 — ela declara suportar esp8266, esp32 e rp2040. O comando pelo painel e pelo aplicativo funciona igual, porque esse caminho é MQTT.",
      cor: COR.azul,
      a: [-4.4, 1.0, 3.4],
      b: [-2.2, 0.5, 1.6],
      arco: 1.6,
    },
  ];

  const potencia: Ligacao[] = [
    {
      id: "fase",
      de: "fase da rede",
      para: "COM do relé",
      texto:
        "Só a fase passa pelo relé, e só com o disjuntor desligado. Confira qual fio é a fase com o multímetro antes de encostar: em instalação antiga a cor não garante nada, e achar fase no azul é comum.",
      cor: COR.vermelho,
      a: [7.4, 0.8, -2.6],
      b: [3.55, 0.5, -0.35],
      arco: 1.3,
      perigo: true,
    },
    {
      id: "fase-chaveada",
      de: "NO do relé",
      para: "fase do motor",
      texto:
        "A fase agora sob controle do relé. Contato NO, nunca NC: com NO, uma placa desligada ou reiniciando deixa o motor parado — com NC ele arrancaria a cada queda de energia e acabaria forçando o batente.",
      cor: COR.vermelho,
      a: [3.55, 0.5, 0.35],
      b: [4.9, 3.0, 0],
      arco: 1.6,
      perigo: true,
    },
    {
      id: "neutro",
      de: "neutro da rede",
      para: "neutro do motor",
      texto:
        "Passa direto, sem tocar no relé. Chavear o neutro é o erro clássico: o motor ficaria energizado por dentro mesmo parecendo desligado, e quem for mexer no trilho depois não tem como saber disso olhando.",
      cor: COR.azul,
      a: [7.7, 0.5, -2.6],
      b: [5.2, 3.0, 0],
      arco: 1.9,
      perigo: true,
    },
  ];

  const etiquetas: Etiqueta[] = [
    { id: "placa", texto: "Arduino UNO R4 WiFi", pos: [-0.5, 0.9, 0] },
    { id: "rele", texto: "Módulo relé", pos: [4.5, 1.2, 0] },
    { id: "alexa", texto: "Echo", pos: [-4.4, 1.5, 3.4] },
    { id: "fonte", texto: "Fonte 5V", pos: [3.4, 1.1, -3.6] },
    { id: "motor", texto: "Motor da cortina", pos: [4.9, 4.1, 0] },
    { id: "rede", texto: "Rede 127V", pos: [7.6, 1.7, -2.6] },
  ];

  return {
    ligacoes: [...controle, ...potencia],
    etiquetas,
    construir(raiz, ligado) {
      raiz.add(posicionar(placaUnoR4(), 0, 0, 0));

      const rele = moduloRele();
      posicionar(rele, 4.5, 0, 0);
      raiz.add(rele);

      raiz.add(posicionar(alexa(), -4.4, 0, 3.4));
      raiz.add(posicionar(fonte(true), 3.4, 0, -3.6));
      raiz.add(posicionar(tomada(), 7.6, 0, -2.6));

      const cortina = motorCortina();
      posicionar(cortina, 7.6, 0, 0);
      raiz.add(cortina);

      // A mesma divisória vermelha da cafeteira, no mesmo lugar conceitual: a
      // linha invisível entre o que é seguro tocar e o que não é.
      const divisoria = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 6),
        new THREE.MeshBasicMaterial({
          color: 0xdc2626,
          transparent: true,
          opacity: 0.05,
          side: THREE.DoubleSide,
        }),
      );
      divisoria.rotation.y = Math.PI / 2;
      raiz.add(posicionar(divisoria, 6.1, 3, 0));

      let ledRele: THREE.Mesh | null = null;
      rele.traverse((o) => {
        if (o instanceof THREE.Mesh && o.name === "led-rele") ledRele = o;
      });

      let tecido: THREE.Mesh | null = null;
      const pontos: THREE.Mesh[] = [];
      cortina.traverse((o) => {
        if (o instanceof THREE.Mesh && o.name === "tecido-cortina") tecido = o;
      });
      raiz.traverse((o) => {
        if (o instanceof THREE.Mesh && o.name.startsWith("matriz-")) pontos.push(o);
      });

      // A posição da cortina anda devagar até o alvo em vez de saltar. Não é
      // enfeite: a cortina de verdade leva quinze segundos de curso, e uma
      // maquete que abre num quadro ensinaria a esperar a coisa errada.
      let abertura = 0;

      return (t) => {
        const ativo = ligado();

        if (ledRele) {
          const m = (ledRele as THREE.Mesh).material as THREE.MeshStandardMaterial;
          m.emissive.setHex(ativo ? 0x22c55e : 0x0b3f1c);
        }

        const alvo = ativo ? 1 : 0;
        abertura += (alvo - abertura) * 0.02;

        if (tecido) {
          const malha = tecido as THREE.Mesh;
          // Fechada ocupa o trilho inteiro; aberta recolhe para o lado do motor.
          const largura = 5.6 * (1 - abertura * 0.82) + 0.4;
          malha.scale.set(largura, 2.6, 0.12);
          malha.position.set(2.6 - largura / 2, 1.9, 0);
        }

        // A matriz da placa desenha o estado, como o firmware faz de verdade:
        // um traço quando fechada, um círculo quando aberta.
        for (let i = 0; i < pontos.length; i++) {
          const linha = Math.floor(i / 12);
          const coluna = i % 12;
          const dx = coluna - 5.5;
          const dy = linha - 3.5;
          const raio = Math.sqrt(dx * dx + dy * dy);
          const aceso = abertura > 0.5 ? raio > 2 && raio < 3.4 : Math.abs(dy) < 1 && Math.abs(dx) < 3.5;
          const m = pontos[i].material as THREE.MeshStandardMaterial;
          m.emissive.setHex(aceso ? 0xdc2626 : 0x000000);
          m.color.setHex(aceso ? 0xff5a4a : 0x2a2a2a);
        }

        void t;
      };
    },
  };
}

function escolherMontagem(tipo: TipoMontagem): Montagem {
  if (tipo === "ws2812") return montagemFita();
  if (tipo === "ar") return montagemAr();
  if (tipo === "cortina") return montagemCortina();
  return montagemRele(tipo === "tomada");
}

// ------------------------------------------------------------------ componente

export default function Cena3D({ tipo }: { tipo: TipoMontagem }) {
  const alvo = useRef<HTMLDivElement>(null);
  const [passo, setPasso] = useState(-1);
  const [tocando, setTocando] = useState(true);
  const [ligado, setLigado] = useState(true);
  const [projecoes, setProjecoes] = useState<Record<string, { x: number; y: number; visivel: boolean }>>({});

  const montagem = useMemo(() => escolherMontagem(tipo), [tipo]);

  // Os laços de animação leem estes valores a cada quadro. Guardar em ref evita
  // remontar a cena inteira toda vez que o usuário clica num passo.
  const refPasso = useRef(passo);
  const refTocando = useRef(tocando);
  const refLigado = useRef(ligado);
  refPasso.current = passo;
  refTocando.current = tocando;
  refLigado.current = ligado;

  useEffect(() => {
    const elemento = alvo.current;
    if (!elemento) return;

    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    const renderizador = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderizador.setSize(elemento.clientWidth, elemento.clientHeight);
    renderizador.domElement.style.touchAction = "pan-y";
    elemento.appendChild(renderizador.domElement);

    // Luz: uma chave forte, uma de preenchimento e uma hemisférica para as
    // faces de baixo não ficarem pretas.
    cena.add(new THREE.HemisphereLight(0xdfe9ff, 0x1a1a20, 1.1));
    const chave = new THREE.DirectionalLight(0xffffff, 2.0);
    chave.position.set(6, 10, 8);
    cena.add(chave);
    const preenchimento = new THREE.DirectionalLight(0x9ec5ff, 0.7);
    preenchimento.position.set(-8, 5, -6);
    cena.add(preenchimento);

    const raiz = new THREE.Group();
    // A montagem foi desenhada a partir do ESP32 na origem, mas ela se estende
    // para a direita: recentralizar deixa a órbita em torno do conjunto.
    raiz.position.x = -2.4;
    cena.add(raiz);

    const animarModulos = montagem.construir(raiz, () => refLigado.current);

    const fios = montagem.ligacoes.map((lig) => {
      const grupo = criarFio(lig);
      raiz.add(grupo);
      return { id: lig.id, grupo };
    });

    // ------------------------------------------------------------ órbita
    // OrbitControls resolveria isto, mas são 30 linhas e evita mais um import.
    const orbita = { theta: -0.7, phi: 1.05, raio: 11.5 };
    let arrastando = false;
    let ultimoX = 0;
    let ultimoY = 0;
    let ocioso = 0;

    function aoPressionar(e: PointerEvent) {
      arrastando = true;
      ultimoX = e.clientX;
      ultimoY = e.clientY;
      renderizador.domElement.setPointerCapture(e.pointerId);
    }
    function aoMover(e: PointerEvent) {
      if (!arrastando) return;
      orbita.theta -= (e.clientX - ultimoX) * 0.008;
      orbita.phi = Math.min(
        Math.max(orbita.phi - (e.clientY - ultimoY) * 0.008, 0.25),
        Math.PI / 2 - 0.02,
      );
      ultimoX = e.clientX;
      ultimoY = e.clientY;
      ocioso = 0;
    }
    function aoSoltar(e: PointerEvent) {
      arrastando = false;
      renderizador.domElement.releasePointerCapture?.(e.pointerId);
    }
    function aoRolar(e: WheelEvent) {
      // Só captura a rolagem quando o gesto é de zoom; do contrário a página
      // ficaria presa dentro do canvas no celular.
      if (!e.ctrlKey && Math.abs(e.deltaY) < 40) return;
      e.preventDefault();
      orbita.raio = Math.min(Math.max(orbita.raio + e.deltaY * 0.012, 6), 22);
    }

    const tela = renderizador.domElement;
    tela.addEventListener("pointerdown", aoPressionar);
    tela.addEventListener("pointermove", aoMover);
    tela.addEventListener("pointerup", aoSoltar);
    tela.addEventListener("pointercancel", aoSoltar);
    tela.addEventListener("wheel", aoRolar, { passive: false });

    // ------------------------------------------------------------ tamanho
    const observador = new ResizeObserver(() => {
      const l = elemento.clientWidth;
      const a = elemento.clientHeight;
      if (l === 0 || a === 0) return;
      camera.aspect = l / a;
      camera.updateProjectionMatrix();
      renderizador.setSize(l, a);
    });
    observador.observe(elemento);

    // ------------------------------------------------------------ laço
    const relogio = new THREE.Clock();
    let quadro = 0;
    const reduzida = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Função de seta em vez de declaração: o TypeScript preserva o estreitamento
    // de `elemento` aqui dentro, e o laço só é chamado depois da definição.
    const desenhar = () => {
      quadro = requestAnimationFrame(desenhar);
      const dt = relogio.getDelta();
      const t = relogio.elapsedTime;

      // Gira sozinha quando ninguém está mexendo, e só depois de um tempo:
      // girar durante o arraste do usuário briga com a mão dele.
      if (!arrastando) ocioso += dt;
      if (!arrastando && ocioso > 2.5 && !reduzida) orbita.theta += dt * 0.12;

      camera.position.set(
        orbita.raio * Math.sin(orbita.phi) * Math.sin(orbita.theta),
        orbita.raio * Math.cos(orbita.phi),
        orbita.raio * Math.sin(orbita.phi) * Math.cos(orbita.theta),
      );
      camera.lookAt(0, 1.1, 0);

      animarModulos(t);

      // Destaque do passo: o fio da vez fica opaco e pulsando, os outros somem
      // para o fundo. Sem passo escolhido, todos ficam iguais.
      const atual = refPasso.current;
      const escolhido = atual >= 0 ? montagem.ligacoes[atual]?.id : null;
      const pulso = 0.5 + 0.5 * Math.sin(t * 3.2);

      for (const { id, grupo } of fios) {
        const destacado = escolhido === null || escolhido === id;
        grupo.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const m = o.material as THREE.MeshStandardMaterial;
          m.transparent = true;
          m.opacity = destacado ? 1 : 0.12;
          const base = new THREE.Color(m.color).multiplyScalar(0.15);
          if (escolhido === id) base.multiplyScalar(1 + pulso * 2.5);
          m.emissive.copy(base);
        });
      }

      renderizador.render(cena, camera);

      // Etiquetas em HTML seguindo os pontos 3D. Projetar aqui é mais barato
      // que carregar uma fonte para texto dentro da cena, e o texto sai nítido
      // e selecionável.
      const l = elemento.clientWidth;
      const a = elemento.clientHeight;
      const novas: Record<string, { x: number; y: number; visivel: boolean }> = {};
      for (const et of montagem.etiquetas) {
        const p = new THREE.Vector3(...et.pos).add(raiz.position).project(camera);
        novas[et.id] = {
          x: ((p.x + 1) / 2) * l,
          y: ((1 - p.y) / 2) * a,
          visivel: p.z < 1,
        };
      }
      setProjecoes((antigas) => {
        // Só reposiciona quando algo andou o suficiente para o olho notar.
        for (const chave of Object.keys(novas)) {
          const velha = antigas[chave];
          if (!velha || Math.abs(velha.x - novas[chave].x) > 1.5 || Math.abs(velha.y - novas[chave].y) > 1.5)
            return novas;
        }
        return antigas;
      });
    };
    desenhar();

    return () => {
      cancelAnimationFrame(quadro);
      observador.disconnect();
      tela.removeEventListener("pointerdown", aoPressionar);
      tela.removeEventListener("pointermove", aoMover);
      tela.removeEventListener("pointerup", aoSoltar);
      tela.removeEventListener("pointercancel", aoSoltar);
      tela.removeEventListener("wheel", aoRolar);

      // WebGL não é coletado pelo garbage collector: sem isto, trocar de
      // aparelho algumas vezes esgota os contextos do navegador.
      cena.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m.dispose();
        }
      });
      renderizador.dispose();
      tela.remove();
    };
  }, [montagem]);

  // Passeio automático pelas ligações, na ordem em que se monta de verdade.
  useEffect(() => {
    if (!tocando) return;
    const id = setInterval(() => {
      setPasso((p) => (p + 1) % montagem.ligacoes.length);
    }, 4200);
    return () => clearInterval(id);
  }, [tocando, montagem]);

  const ligacaoAtual = passo >= 0 ? montagem.ligacoes[passo] : null;

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-xl border border-[var(--borda)] bg-[var(--superficie-2)]">
        <div
          ref={alvo}
          className="h-[300px] w-full cursor-grab active:cursor-grabbing sm:h-[400px] lg:h-[460px]"
        />

        {/* Etiquetas coladas nos objetos */}
        {montagem.etiquetas.map((et) => {
          const p = projecoes[et.id];
          if (!p?.visivel) return null;
          return (
            <span
              key={et.id}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_86%,transparent)] px-2 py-0.5 text-[11px] font-medium backdrop-blur-sm"
              style={{ left: p.x, top: p.y }}
            >
              {et.texto}
            </span>
          );
        })}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
          <span className="rounded-md bg-[color-mix(in_srgb,var(--fundo)_80%,transparent)] px-2 py-1 text-[11px] text-[var(--texto-fraco)] backdrop-blur-sm">
            arraste para girar
          </span>
          <div className="pointer-events-auto flex gap-1.5">
            <button
              type="button"
              onClick={() => setLigado((v) => !v)}
              className="rounded-md border border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_88%,transparent)] px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-sm transition-colors hover:bg-[var(--superficie-2)]"
            >
              {ligado ? "desligar" : "ligar"}
            </button>
            <button
              type="button"
              onClick={() => setTocando((v) => !v)}
              aria-label={tocando ? "Pausar o passeio" : "Retomar o passeio"}
              className="rounded-md border border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_88%,transparent)] p-1.5 backdrop-blur-sm transition-colors hover:bg-[var(--superficie-2)]"
            >
              {tocando ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              type="button"
              onClick={() => {
                setPasso(-1);
                setTocando(false);
              }}
              aria-label="Ver a montagem inteira"
              className="rounded-md border border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_88%,transparent)] p-1.5 backdrop-blur-sm transition-colors hover:bg-[var(--superficie-2)]"
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Lista de ligações: é ela que dá o passo a passo, a cena só ilustra. */}
      <div className="flex flex-wrap gap-1.5">
        {montagem.ligacoes.map((lig, i) => (
          <button
            key={lig.id}
            type="button"
            onClick={() => {
              setPasso(i === passo ? -1 : i);
              setTocando(false);
            }}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
              i === passo
                ? lig.perigo
                  ? "border-[var(--perigo)] bg-[color-mix(in_srgb,var(--perigo)_12%,transparent)] font-medium"
                  : "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_12%,transparent)] font-medium"
                : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--texto-fraco)]",
            )}
          >
            <span
              className="mr-1.5 inline-block size-2 rounded-full align-middle"
              style={{ backgroundColor: `#${lig.cor.toString(16).padStart(6, "0")}` }}
            />
            {lig.de} → {lig.para}
          </button>
        ))}
      </div>

      <div className="min-h-[76px] rounded-xl border border-[var(--borda)] bg-[var(--superficie-2)] p-3.5 text-sm">
        {ligacaoAtual ? (
          <>
            <p className="mb-1 flex items-center gap-1.5 font-medium">
              {ligacaoAtual.perigo && (
                <TriangleAlert size={14} className="shrink-0 text-[var(--perigo)]" />
              )}
              {ligacaoAtual.de} → {ligacaoAtual.para}
            </p>
            <p className="text-[var(--texto-fraco)]">{ligacaoAtual.texto}</p>
          </>
        ) : (
          <p className="text-[var(--texto-fraco)]">
            Clique numa ligação acima para isolá-la na cena, ou deixe o passeio rodando. O
            botão de ligar mostra o que muda quando o comando chega.
          </p>
        )}
      </div>
    </div>
  );
}
