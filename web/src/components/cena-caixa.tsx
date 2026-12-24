"use client";

/**
 * A caixa impressa, por dentro.
 *
 * A maquete da tela de Ligação mostra fios entre componentes soltos na bancada.
 * Esta mostra o produto fechado: onde cada peça fica dentro da caixa, quanto
 * sobra de espaço e por onde os cabos saem.
 *
 * As medidas vêm de `@/lib/projeto-final`, que por sua vez repete o que o
 * gerador em `hardware/caixa` gravou no STL. Se a caixa mudar de tamanho, esta
 * cena muda junto — não existe número solto aqui.
 *
 * Three.js puro, como a outra cena: montada uma vez, fora do ciclo do React.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Layers, Package, Pause, Play, RotateCcw } from "lucide-react";
import { cn } from "@/components/ui";
import { CAIXA, PARTES_DA_CAIXA as PARTES } from "@/lib/projeto-final";

// A cena trabalha em centímetros para os números ficarem em escala amigável.
const E = 0.1;

function caixaMesh(
  l: number,
  a: number,
  p: number,
  cor: string,
  opcoes: { transparente?: boolean; brilho?: number } = {},
) {
  const material = new THREE.MeshStandardMaterial({
    color: cor,
    roughness: opcoes.brilho ?? 0.8,
    metalness: 0.05,
    transparent: Boolean(opcoes.transparente),
    opacity: opcoes.transparente ? 0.28 : 1,
    side: opcoes.transparente ? THREE.DoubleSide : THREE.FrontSide,
  });
  return new THREE.Mesh(new THREE.BoxGeometry(l, a, p), material);
}

export default function CenaCaixa() {
  const alvo = useRef<HTMLDivElement>(null);
  const [explodida, setExplodida] = useState(true);
  const [girando, setGirando] = useState(true);
  const [foco, setFoco] = useState<string | null>(null);
  const [transparente, setTransparente] = useState(true);

  const refExplodida = useRef(explodida);
  const refGirando = useRef(girando);
  const refFoco = useRef(foco);
  const refTransp = useRef(transparente);
  refExplodida.current = explodida;
  refGirando.current = girando;
  refFoco.current = foco;
  refTransp.current = transparente;

  const parteAtual = useMemo(() => PARTES.find((p) => p.id === foco) ?? null, [foco]);

  useEffect(() => {
    const elemento = alvo.current;
    if (!elemento) return;

    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    const renderizador = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderizador.setSize(elemento.clientWidth, elemento.clientHeight);
    renderizador.domElement.style.touchAction = "pan-y";
    elemento.appendChild(renderizador.domElement);

    cena.add(new THREE.HemisphereLight(0xdfe9ff, 0x1a1a20, 1.2));
    const chave = new THREE.DirectionalLight(0xffffff, 2.1);
    chave.position.set(8, 14, 10);
    cena.add(chave);
    const preench = new THREE.DirectionalLight(0x9ec5ff, 0.6);
    preench.position.set(-10, 6, -8);
    cena.add(preench);

    const raiz = new THREE.Group();
    cena.add(raiz);

    const L = CAIXA.externoLargura * E;
    const P = CAIXA.externoProfundidade * E;
    const parede = CAIXA.parede * E;
    const alturaParede = 35 * E;
    const piso = 2.5 * E;

    /** Guarda a posição de repouso para a vista explodida animar a partir dela. */
    const pecas: { id: string; grupo: THREE.Group; alvoY: number }[] = [];

    function registrar(id: string, grupo: THREE.Group, subida: number) {
      raiz.add(grupo);
      pecas.push({ id, grupo, alvoY: subida });
    }

    // ------------------------------------------------------------ base
    const base = new THREE.Group();
    base.add(caixaMesh(L, piso, P, "#6b7280").translateY(piso / 2));

    // Paredes. As da frente e da esquerda saem partidas, para os entalhes
    // aparecerem: é o detalhe que explica por que a peça imprime sem suporte.
    const hParede = alturaParede - piso;
    const yParede = piso + hParede / 2;

    // Parede de trás e direita, inteiras.
    base.add(
      caixaMesh(L, hParede, parede, "#6b7280").translateY(yParede).translateZ(-P / 2 + parede / 2),
    );
    base.add(
      caixaMesh(parede, hParede, P - 2 * parede, "#6b7280")
        .translateY(yParede)
        .translateX(L / 2 - parede / 2),
    );

    // Parede da frente, com dois entalhes. As contas ficam em milímetros, que é
    // como as medidas estão no modelo impresso, e só viram escala de cena na
    // hora de criar cada pedaço.
    const entalhesMm: [number, number][] = [
      [18, 9],
      [44, 9],
    ];
    const hEntalhe = 7 * E;

    // Faixa inteira abaixo da linha dos entalhes.
    base.add(
      caixaMesh(L, hParede - hEntalhe, parede, "#6b7280")
        .translateY(piso + (hParede - hEntalhe) / 2)
        .translateZ(P / 2 - parede / 2),
    );

    // Acima dela, só os pedaços que sobram entre um entalhe e outro.
    let cursor = 0;
    const segmentosMm: [number, number][] = [];
    for (const [inicio, larg] of entalhesMm) {
      if (inicio > cursor) segmentosMm.push([cursor, inicio - cursor]);
      cursor = inicio + larg;
    }
    if (cursor < CAIXA.externoLargura)
      segmentosMm.push([cursor, CAIXA.externoLargura - cursor]);

    for (const [inicio, larg] of segmentosMm) {
      base.add(
        caixaMesh(larg * E, hEntalhe, parede, "#6b7280")
          .translateY(alturaParede - hEntalhe / 2)
          .translateZ(P / 2 - parede / 2)
          .translateX(-L / 2 + (inicio + larg / 2) * E),
      );
    }

    // Parede da esquerda, com o entalhe do USB.
    const hUsb = 9 * E;
    base.add(
      caixaMesh(parede, hParede - hUsb, P - 2 * parede, "#6b7280")
        .translateY(piso + (hParede - hUsb) / 2)
        .translateX(-L / 2 + parede / 2),
    );
    const usbIni = 26 * E;
    const usbLarg = 14 * E;
    base.add(
      caixaMesh(parede, hUsb, usbIni - parede, "#6b7280")
        .translateY(alturaParede - hUsb / 2)
        .translateX(-L / 2 + parede / 2)
        .translateZ(-P / 2 + parede + (usbIni - parede) / 2),
    );
    base.add(
      caixaMesh(parede, hUsb, P - parede - (usbIni + usbLarg), "#6b7280")
        .translateY(alturaParede - hUsb / 2)
        .translateX(-L / 2 + parede / 2)
        .translateZ(-P / 2 + usbIni + usbLarg + (P - parede - (usbIni + usbLarg)) / 2),
    );

    // Pilares da placa.
    for (const px of [10 * E, 73 * E])
      for (const pz of [10 * E, 93 * E])
        base.add(
          caixaMesh(7 * E, 5 * E, 7 * E, "#4b5563")
            .translateY(piso + 2.5 * E)
            .translateX(-L / 2 + px)
            .translateZ(-P / 2 + pz),
        );

    registrar("base", base, 0);

    // ------------------------------------------------------------ placa
    const alturaPlaca = piso + 5 * E;
    const placa = new THREE.Group();
    placa.add(
      caixaMesh(CAIXA.placaLargura * E, 1.6 * E, CAIXA.placaProfundidade * E, "#3f6d4a")
        .translateY(alturaPlaca + 0.8 * E),
    );
    registrar("placa", placa, 1.4);

    const yComp = alturaPlaca + 1.6 * E;
    const offX = (mm: number) => -L / 2 + mm * E;
    const offZ = (mm: number) => -P / 2 + mm * E;

    // ------------------------------------------------------------ ESP32
    const esp = new THREE.Group();
    esp.add(
      caixaMesh(55 * E, 1.6 * E, 28 * E, "#123a2a").translateY(yComp + 6 * E),
    );
    esp.add(
      caixaMesh(18 * E, 3 * E, 16 * E, "#b9bcc0").translateY(yComp + 8.4 * E).translateX(-4 * E),
    );
    // Conector USB voltado para a parede esquerda, onde está o entalhe.
    esp.add(
      caixaMesh(3 * E, 3 * E, 9 * E, "#c8cbd0")
        .translateY(yComp + 6.8 * E)
        .translateX(-28 * E),
    );
    esp.position.set(offX(41), 0, offZ(33));
    registrar("esp", esp, 3.2);

    // ------------------------------------------------------------ regulador
    const reg = new THREE.Group();
    reg.add(caixaMesh(22 * E, 1.2 * E, 17 * E, "#1b4fa0").translateY(yComp + 3 * E));
    reg.add(caixaMesh(6 * E, 4 * E, 6 * E, "#3a3a3a").translateY(yComp + 5.6 * E));
    reg.position.set(offX(20), 0, offZ(74));
    registrar("regulador", reg, 2.4);

    // ------------------------------------------------------------ CI
    const ci = new THREE.Group();
    ci.add(caixaMesh(19 * E, 4 * E, 7 * E, "#1a1a1a").translateY(yComp + 2 * E));
    ci.position.set(offX(56), 0, offZ(74));
    registrar("ci", ci, 2.0);

    // ------------------------------------------------------------ capacitor
    const cap = new THREE.Group();
    const corpo = new THREE.Mesh(
      new THREE.CylinderGeometry(5 * E, 5 * E, 16 * E, 20),
      new THREE.MeshStandardMaterial({ color: "#2b3a55", roughness: 0.5 }),
    );
    corpo.position.y = yComp + 8 * E;
    cap.add(corpo);
    cap.position.set(offX(20), 0, offZ(30));
    registrar("capacitor", cap, 2.8);

    // ------------------------------------------------------------ bornes
    const bornes = new THREE.Group();
    for (const [bx, vias] of [
      [18, 2],
      [44, 3],
    ] as [number, number][]) {
      const b = caixaMesh(vias * 5 * E, 10 * E, 8 * E, "#1f7a34");
      b.position.set(offX(bx + vias * 2.5), yComp + 5 * E, offZ(94));
      bornes.add(b);
    }
    registrar("bornes", bornes, 1.8);

    // ------------------------------------------------------------ tampa
    const tampa = new THREE.Group();
    tampa.add(caixaMesh(L, 2.5 * E, P, "#7a8a99").translateY(alturaParede + 1.25 * E));
    for (let i = 0; i < 5; i++)
      tampa.add(
        caixaMesh(30 * E, 2.8 * E, 3 * E, "#100f0d")
          .translateY(alturaParede + 1.25 * E)
          .translateZ((i - 2) * 6 * E),
      );
    registrar("tampa", tampa, 5.5);

    // ------------------------------------------------------------ órbita
    const orbita = { theta: -0.7, phi: 1.05, raio: 31 };
    let arrastando = false;
    let ux = 0;
    let uy = 0;
    let ocioso = 0;

    const tela = renderizador.domElement;
    const aoPressionar = (e: PointerEvent) => {
      arrastando = true;
      ux = e.clientX;
      uy = e.clientY;
      tela.setPointerCapture(e.pointerId);
    };
    const aoMover = (e: PointerEvent) => {
      if (!arrastando) return;
      orbita.theta -= (e.clientX - ux) * 0.008;
      orbita.phi = Math.min(Math.max(orbita.phi - (e.clientY - uy) * 0.008, 0.15), Math.PI / 2 - 0.02);
      ux = e.clientX;
      uy = e.clientY;
      ocioso = 0;
    };
    const aoSoltar = (e: PointerEvent) => {
      arrastando = false;
      tela.releasePointerCapture?.(e.pointerId);
    };
    const aoRolar = (e: WheelEvent) => {
      if (!e.ctrlKey && Math.abs(e.deltaY) < 40) return;
      e.preventDefault();
      orbita.raio = Math.min(Math.max(orbita.raio + e.deltaY * 0.02, 16), 52);
    };
    tela.addEventListener("pointerdown", aoPressionar);
    tela.addEventListener("pointermove", aoMover);
    tela.addEventListener("pointerup", aoSoltar);
    tela.addEventListener("pointercancel", aoSoltar);
    tela.addEventListener("wheel", aoRolar, { passive: false });

    const observador = new ResizeObserver(() => {
      const l = elemento.clientWidth;
      const a = elemento.clientHeight;
      if (!l || !a) return;
      camera.aspect = l / a;
      camera.updateProjectionMatrix();
      renderizador.setSize(l, a);
    });
    observador.observe(elemento);

    const relogio = new THREE.Clock();
    let quadro = 0;
    const reduzida = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const desenhar = () => {
      quadro = requestAnimationFrame(desenhar);
      const dt = relogio.getDelta();

      if (!arrastando) ocioso += dt;
      if (!arrastando && ocioso > 2.5 && refGirando.current && !reduzida)
        orbita.theta += dt * 0.14;

      camera.position.set(
        orbita.raio * Math.sin(orbita.phi) * Math.sin(orbita.theta),
        orbita.raio * Math.cos(orbita.phi),
        orbita.raio * Math.sin(orbita.phi) * Math.cos(orbita.theta),
      );
      camera.lookAt(0, 4.2, 0);

      // Cada peça caminha suavemente até a altura da vista explodida. Corte
      // seco entre montado e explodido esconde justamente o que a animação
      // deveria mostrar: qual peça sai de onde.
      for (const { id, grupo, alvoY } of pecas) {
        const destino = refExplodida.current ? alvoY : 0;
        grupo.position.y += (destino - grupo.position.y) * Math.min(1, dt * 5);

        const destacado = refFoco.current === null || refFoco.current === id;
        const ehCasca = id === "base" || id === "tampa";
        const querTransparente = ehCasca && refTransp.current;
        const transparente = querTransparente || !destacado;

        grupo.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const m = o.material as THREE.MeshStandardMaterial;

          // `opacity` é uniforme e muda de graça. `transparent` e `side` fazem
          // parte da assinatura do programa: trocar sem avisar deixa o material
          // com o shader antigo, que ignora a opacidade e desenha opaco. Só
          // marcamos quando o valor realmente muda, para não recompilar a cada
          // quadro.
          m.opacity = !destacado ? 0.12 : querTransparente ? 0.3 : 1;
          const lado = querTransparente ? THREE.DoubleSide : THREE.FrontSide;
          if (m.transparent !== transparente || m.side !== lado) {
            m.transparent = transparente;
            m.side = lado;
            m.depthWrite = !transparente;
            m.needsUpdate = true;
          }
        });
      }

      renderizador.render(cena, camera);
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
  }, []);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-xl border border-[var(--borda)] bg-[var(--superficie-2)]">
        <div
          ref={alvo}
          className="h-[340px] w-full cursor-grab active:cursor-grabbing sm:h-[440px] lg:h-[520px]"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
          <span className="rounded-md bg-[color-mix(in_srgb,var(--fundo)_80%,transparent)] px-2 py-1 text-[11px] text-[var(--texto-fraco)] backdrop-blur-sm">
            arraste para girar
          </span>
          <div className="pointer-events-auto flex flex-wrap justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setExplodida((v) => !v)}
              className="flex items-center gap-1.5 rounded-md border border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_88%,transparent)] px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-sm transition-colors hover:bg-[var(--superficie-2)]"
            >
              {explodida ? <Package size={12} /> : <Layers size={12} />}
              {explodida ? "montar" : "explodir"}
            </button>
            <button
              type="button"
              onClick={() => setTransparente((v) => !v)}
              className="rounded-md border border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_88%,transparent)] px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-sm transition-colors hover:bg-[var(--superficie-2)]"
            >
              {transparente ? "caixa opaca" : "ver por dentro"}
            </button>
            <button
              type="button"
              onClick={() => setGirando((v) => !v)}
              aria-label={girando ? "Parar de girar" : "Girar sozinho"}
              className="rounded-md border border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_88%,transparent)] p-1.5 backdrop-blur-sm transition-colors hover:bg-[var(--superficie-2)]"
            >
              {girando ? <Pause size={12} /> : <Play size={12} />}
            </button>
            <button
              type="button"
              onClick={() => setFoco(null)}
              aria-label="Mostrar tudo"
              className="rounded-md border border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_88%,transparent)] p-1.5 backdrop-blur-sm transition-colors hover:bg-[var(--superficie-2)]"
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PARTES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setFoco(p.id === foco ? null : p.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
              p.id === foco
                ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_12%,transparent)] font-medium"
                : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--texto-fraco)]",
            )}
          >
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: p.cor }}
            />
            {p.nome}
          </button>
        ))}
      </div>

      <div className="min-h-[72px] rounded-xl border border-[var(--borda)] bg-[var(--superficie-2)] p-3.5 text-sm">
        {parteAtual ? (
          <>
            <p className="mb-1 font-medium">{parteAtual.nome}</p>
            <p className="text-[var(--texto-fraco)]">{parteAtual.texto}</p>
          </>
        ) : (
          <p className="text-[var(--texto-fraco)]">
            Clique numa peça para isolá-la. O botão de explodir separa as camadas na ordem em
            que elas entram na caixa, e o de ver por dentro deixa as paredes translúcidas.
          </p>
        )}
      </div>
    </div>
  );
}
