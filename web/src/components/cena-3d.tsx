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

export type TipoMontagem = "ws2812" | "rele" | "tomada";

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

function escolherMontagem(tipo: TipoMontagem): Montagem {
  if (tipo === "ws2812") return montagemFita();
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
