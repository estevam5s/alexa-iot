"use client";

/**
 * A fita em 3D, acendendo conforme a página rola.
 *
 * A ideia veio do plugin scroll-3d (ankitstage21/3D-website), que monta cenas
 * WebGL dirigidas pelo scroll. O que não veio de lá foi o assunto: o skill
 * sugere geometria abstrata, e abstração aqui seria enfeite. O objeto desta
 * página é uma fita de LED — então é uma fita de LED que aparece, e rolar a
 * página é o que a acende, pixel por pixel. O gesto vira a demonstração.
 *
 * Three.js puro, sem react-three-fiber, pelo mesmo motivo de `cena-3d.tsx`: a
 * cena é montada uma vez e não depende do ciclo de render do React. E sem
 * dependência nova — o three já estava aqui.
 */

import { useEffect, useRef } from "react";
// Só o tipo no topo. O three de verdade entra por import dinâmico lá embaixo:
// são 532 KB num pedaço próprio, e prendê-los ao carregamento inicial faria a
// primeira tela da landing esperar por um enfeite. Assim o texto aparece na
// hora e a cena chega depois, sem mexer no layout.
import type * as TRES from "three";

/** Pixels na espiral. O bastante para ler como fita, leve o bastante para 60fps. */
const PIXELS = 132;
/** Voltas da espiral. Três dá profundidade sem virar mola de caderno. */
const VOLTAS = 3;

export default function Fita3D({ className }: { className?: string }) {
  const alvo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raiz = alvo.current;
    if (!raiz) return;

    let desmontar: (() => void) | undefined;
    let cancelado = false;

    void import("three").then((THREE) => {
      // Saiu da tela enquanto o pedaço baixava: não monta nada.
      if (cancelado) return;
      desmontar = montar(raiz, THREE);
    });

    return () => {
      cancelado = true;
      desmontar?.();
    };
  }, []);

  return (
    <div ref={alvo} aria-hidden className={className} style={{ pointerEvents: "none" }} />
  );
}

/** Monta a cena e devolve como desfazê-la. */
function montar(raiz: HTMLDivElement, THREE: typeof TRES) {

    // Quem pediu menos movimento recebe um quadro parado, não um quadro a
    // menos: a cena ainda aparece, só não se mexe.
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderizador: TRES.WebGLRenderer;
    try {
      renderizador = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      // Sem WebGL a página segue inteira: isto é um enfeite, não conteúdo.
      return;
    }

    renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderizador.setSize(raiz.clientWidth, raiz.clientHeight);
    raiz.appendChild(renderizador.domElement);

    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      raiz.clientWidth / raiz.clientHeight,
      0.1,
      100,
    );

    // O corpo da fita: um tubo seguindo a mesma curva dos pixels, escuro e
    // fosco, para os pontos acesos terem contra o que brilhar.
    const curva = new THREE.CatmullRomCurve3(
      Array.from({ length: PIXELS }, (_, i) => posicao(i / (PIXELS - 1), THREE)),
    );
    const fita = new THREE.Mesh(
      new THREE.TubeGeometry(curva, 220, 0.055, 10, false),
      new THREE.MeshBasicMaterial({ color: 0x1c1c17 }),
    );
    cena.add(fita);

    // Os pixels. InstancedMesh e não 132 meshes: um objeto na cena em vez de
    // 132 é a diferença entre 60fps e travar num celular.
    const geo = new THREE.SphereGeometry(0.075, 12, 12);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const leds = new THREE.InstancedMesh(geo, mat, PIXELS);
    leds.instanceMatrix.setUsage(THREE.StaticDrawUsage);

    const m = new THREE.Matrix4();
    const cores = new Float32Array(PIXELS * 3);
    for (let i = 0; i < PIXELS; i++) {
      m.setPosition(posicao(i / (PIXELS - 1), THREE));
      leds.setMatrixAt(i, m);
    }
    leds.instanceColor = new THREE.InstancedBufferAttribute(cores, 3);
    cena.add(leds);

    // Halo: uma cópia maior e transparente dos mesmos pontos. É o que faz o
    // LED parecer emitir luz em vez de ser uma bolinha colorida — sem custo de
    // pós-processamento, que num fundo de landing não se paga.
    const halo = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.2, 10, 10),
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      PIXELS,
    );
    for (let i = 0; i < PIXELS; i++) {
      m.setPosition(posicao(i / (PIXELS - 1), THREE));
      halo.setMatrixAt(i, m);
    }
    halo.instanceColor = new THREE.InstancedBufferAttribute(cores, 3);
    cena.add(halo);

    const cor = new THREE.Color();
    let progresso = 0;
    let progressoSuave = 0;
    let visivel = true;
    let quadro = 0;

    function pintar(t: number) {
      for (let i = 0; i < PIXELS; i++) {
        const posicaoNaFita = i / (PIXELS - 1);
        // Aceso é o que já passou pelo progresso; a borda tem um degradê curto
        // para o avanço não parecer um corte de tesoura.
        const aceso = Math.min(1, Math.max(0, (progressoSuave - posicaoNaFita) * 12 + 1));
        if (aceso <= 0.02) {
          cor.setRGB(0.05, 0.05, 0.045);
        } else {
          // O matiz corre com a rolagem: quem desce a página vê a fita passear
          // pelo espectro, que é exatamente o que ela faz no arco-íris.
          cor.setHSL((posicaoNaFita * 0.5 + progressoSuave * 0.35 + t * 0.02) % 1, 0.85, 0.55);
          cor.multiplyScalar(aceso);
        }
        cores[i * 3] = cor.r;
        cores[i * 3 + 1] = cor.g;
        cores[i * 3 + 2] = cor.b;
      }
      leds.instanceColor!.needsUpdate = true;
      halo.instanceColor!.needsUpdate = true;
    }

    function aoRolar() {
      const r = raiz!.getBoundingClientRect();
      // 0 quando o bloco entra por baixo, 1 quando termina de sair por cima.
      const total = r.height + window.innerHeight;
      progresso = Math.min(1, Math.max(0, (window.innerHeight - r.top) / total));
    }

    function desenhar(ms: number) {
      quadro = requestAnimationFrame(desenhar);
      if (!visivel) return;

      const t = ms / 1000;
      // Suavização exponencial: o scroll do trackpad é picotado, e seguir o
      // valor cru faz a cena tremer. Isto custa uma linha e resolve.
      progressoSuave += (progresso - progressoSuave) * (parado ? 1 : 0.08);

      const angulo = parado ? 0.6 : progressoSuave * Math.PI * 1.1 + t * 0.05;
      const altura = 1.6 - progressoSuave * 2.2;
      const distancia = 6.4 - progressoSuave * 1.6;
      camera.position.set(
        Math.sin(angulo) * distancia,
        altura,
        Math.cos(angulo) * distancia,
      );
      camera.lookAt(0, 0, 0);

      pintar(parado ? 0 : t);
      renderizador.render(cena, camera);
    }

    // Só desenha quando está na tela: uma landing aberta numa aba de fundo não
    // tem por que gastar GPU, e em notebook isso é bateria de verdade.
    const observador = new IntersectionObserver(([e]) => (visivel = e.isIntersecting), {
      threshold: 0,
    });
    observador.observe(raiz);

    function aoRedimensionar() {
      if (!raiz) return;
      renderizador.setSize(raiz.clientWidth, raiz.clientHeight);
      camera.aspect = raiz.clientWidth / raiz.clientHeight;
      camera.updateProjectionMatrix();
    }

    aoRolar();
    progressoSuave = progresso;
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRedimensionar);
    quadro = requestAnimationFrame(desenhar);

    return () => {
      cancelAnimationFrame(quadro);
      observador.disconnect();
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRedimensionar);
      // Descarte explícito: sem isto cada navegação deixa uma cena e suas
      // texturas na memória da GPU, e o navegador só derruba o contexto depois
      // de acumular várias.
      renderizador.dispose();
      geo.dispose();
      mat.dispose();
      fita.geometry.dispose();
      (fita.material as TRES.Material).dispose();
      halo.geometry.dispose();
      (halo.material as TRES.Material).dispose();
    renderizador.domElement.remove();
  };
}

/** A espiral que a fita descreve, como ela fica no carretel. */
function posicao(u: number, THREE: typeof TRES) {
  const a = u * Math.PI * 2 * VOLTAS;
  // O raio encolhe ao longo do caminho: a fita "sai" do carretel em vez de
  // ficar num cilindro perfeito, que lê como mola.
  const raio = 2.5 - u * 0.9;
  return new THREE.Vector3(Math.cos(a) * raio, (u - 0.5) * 2.6, Math.sin(a) * raio);
}
