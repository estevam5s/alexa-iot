import { useEffect, useRef, useState } from "react";
import { PanResponder, Pressable, View } from "react-native";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import * as THREE from "three";
import { Layers, Package } from "lucide-react-native";
import { espaco, raio, useTema } from "../lib/tema";
import { Texto } from "./ui";
import { CAIXA, PARTES_DA_CAIXA } from "../lib/projeto-final";

/**
 * A caixa impressa, em 3D, dentro do aplicativo.
 *
 * No painel e no desktop o Three.js desenha num canvas comum. Aqui ele desenha
 * num contexto WebGL que o Expo entrega pelo GLView — mesma biblioteca, mesma
 * geometria, só a superfície é outra.
 *
 * Duas diferenças que o React Native impõe e que não existem na web:
 *
 * 1. Cada quadro precisa terminar com `gl.endFrameEXP()`, senão nada aparece.
 * 2. O `drawingBufferWidth` já vem com a densidade da tela aplicada, então o
 *    renderizador não deve multiplicar de novo pelo pixelRatio.
 *
 * O giro é por PanResponder em vez de eventos de ponteiro, e o toque de rolagem
 * da tela continua funcionando porque só capturamos movimento horizontal
 * relevante.
 */

const E = 0.1;

function caixaMesh(l: number, a: number, p: number, cor: string) {
  return new THREE.Mesh(
    new THREE.BoxGeometry(l, a, p),
    new THREE.MeshStandardMaterial({ color: cor, roughness: 0.8, metalness: 0.05 }),
  );
}

export default function CenaCaixa() {
  const { cores } = useTema();
  const [explodida, setExplodida] = useState(true);
  const [foco, setFoco] = useState<string | null>(null);

  const refExplodida = useRef(explodida);
  const refFoco = useRef(foco);
  refExplodida.current = explodida;
  refFoco.current = foco;

  // O giro vive fora do estado do React: mudar estado a cada dedo arrastado
  // remontaria a árvore sessenta vezes por segundo à toa.
  const orbita = useRef({ theta: -0.7, phi: 1.05 });
  const ultimo = useRef({ x: 0, y: 0 });

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
      onPanResponderGrant: (e) => {
        ultimo.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      },
      onPanResponderMove: (e) => {
        const { pageX, pageY } = e.nativeEvent;
        orbita.current.theta -= (pageX - ultimo.current.x) * 0.01;
        orbita.current.phi = Math.min(
          Math.max(orbita.current.phi - (pageY - ultimo.current.y) * 0.01, 0.2),
          Math.PI / 2 - 0.05,
        );
        ultimo.current = { x: pageX, y: pageY };
      },
    }),
  ).current;

  const parteAtual = PARTES_DA_CAIXA.find((p) => p.id === foco) ?? null;

  // Guarda o laço para poder encerrá-lo quando a tela sair.
  const quadroRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (quadroRef.current != null) cancelAnimationFrame(quadroRef.current);
  }, []);

  function aoCriarContexto(gl: ExpoWebGLRenderingContext) {
    const largura = gl.drawingBufferWidth;
    const altura = gl.drawingBufferHeight;

    const renderizador = new THREE.WebGLRenderer({
      canvas: {
        width: largura,
        height: altura,
        style: {},
        addEventListener: () => {},
        removeEventListener: () => {},
        clientHeight: altura,
        getContext: () => gl,
      } as unknown as HTMLCanvasElement,
      context: gl as unknown as WebGLRenderingContext,
      antialias: true,
    });
    renderizador.setSize(largura, altura, false);
    renderizador.setClearColor(0x000000, 0);

    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, largura / altura, 0.1, 200);

    cena.add(new THREE.HemisphereLight(0xdfe9ff, 0x1a1a20, 1.3));
    const chave = new THREE.DirectionalLight(0xffffff, 2.2);
    chave.position.set(8, 14, 10);
    cena.add(chave);

    const raizCena = new THREE.Group();
    cena.add(raizCena);

    const L = CAIXA.externoLargura * E;
    const P = CAIXA.externoProfundidade * E;
    const parede = CAIXA.parede * E;
    const alturaParede = 35 * E;
    const piso = 2.5 * E;

    const pecas: { id: string; grupo: THREE.Group; alvoY: number }[] = [];
    const registrar = (id: string, grupo: THREE.Group, subida: number) => {
      raizCena.add(grupo);
      pecas.push({ id, grupo, alvoY: subida });
    };

    // ---------------------------------------------------------------- base
    const base = new THREE.Group();
    base.add(caixaMesh(L, piso, P, "#6b7280").translateY(piso / 2));

    const hParede = alturaParede - piso;
    const yParede = piso + hParede / 2;
    base.add(
      caixaMesh(L, hParede, parede, "#6b7280").translateY(yParede).translateZ(-P / 2 + parede / 2),
    );
    base.add(
      caixaMesh(parede, hParede, P - 2 * parede, "#6b7280")
        .translateY(yParede)
        .translateX(L / 2 - parede / 2),
    );

    // Parede da frente, partida nos dois entalhes.
    const hEntalhe = 7 * E;
    base.add(
      caixaMesh(L, hParede - hEntalhe, parede, "#6b7280")
        .translateY(piso + (hParede - hEntalhe) / 2)
        .translateZ(P / 2 - parede / 2),
    );
    let cursor = 0;
    const segmentos: [number, number][] = [];
    for (const [inicio, larg] of [
      [18, 9],
      [44, 9],
    ] as [number, number][]) {
      if (inicio > cursor) segmentos.push([cursor, inicio - cursor]);
      cursor = inicio + larg;
    }
    if (cursor < CAIXA.externoLargura)
      segmentos.push([cursor, CAIXA.externoLargura - cursor]);
    for (const [inicio, larg] of segmentos)
      base.add(
        caixaMesh(larg * E, hEntalhe, parede, "#6b7280")
          .translateY(alturaParede - hEntalhe / 2)
          .translateZ(P / 2 - parede / 2)
          .translateX(-L / 2 + (inicio + larg / 2) * E),
      );

    // Parede da esquerda, com o entalhe do USB.
    const hUsb = 9 * E;
    base.add(
      caixaMesh(parede, hParede - hUsb, P - 2 * parede, "#6b7280")
        .translateY(piso + (hParede - hUsb) / 2)
        .translateX(-L / 2 + parede / 2),
    );
    for (const [z0, z1] of [
      [parede, 26],
      [40, CAIXA.externoProfundidade - parede],
    ] as [number, number][])
      base.add(
        caixaMesh(parede, hUsb, (z1 - z0) * E, "#6b7280")
          .translateY(alturaParede - hUsb / 2)
          .translateX(-L / 2 + parede / 2)
          .translateZ(-P / 2 + (z0 + (z1 - z0) / 2) * E),
      );

    for (const px of [10, 73])
      for (const pz of [10, 93])
        base.add(
          caixaMesh(7 * E, 5 * E, 7 * E, "#4b5563")
            .translateY(piso + 2.5 * E)
            .translateX(-L / 2 + px * E)
            .translateZ(-P / 2 + pz * E),
        );
    registrar("base", base, 0);

    // --------------------------------------------------------------- placa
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

    const esp = new THREE.Group();
    esp.add(caixaMesh(55 * E, 1.6 * E, 28 * E, "#123a2a").translateY(yComp + 6 * E));
    esp.add(
      caixaMesh(18 * E, 3 * E, 16 * E, "#b9bcc0").translateY(yComp + 8.4 * E).translateX(-4 * E),
    );
    esp.add(
      caixaMesh(3 * E, 3 * E, 9 * E, "#c8cbd0").translateY(yComp + 6.8 * E).translateX(-28 * E),
    );
    esp.position.set(offX(41), 0, offZ(33));
    registrar("esp", esp, 3.2);

    const reg = new THREE.Group();
    reg.add(caixaMesh(22 * E, 1.2 * E, 17 * E, "#1b4fa0").translateY(yComp + 3 * E));
    reg.add(caixaMesh(6 * E, 4 * E, 6 * E, "#3a3a3a").translateY(yComp + 5.6 * E));
    reg.position.set(offX(20), 0, offZ(74));
    registrar("regulador", reg, 2.4);

    const ci = new THREE.Group();
    ci.add(caixaMesh(19 * E, 4 * E, 7 * E, "#1a1a1a").translateY(yComp + 2 * E));
    ci.position.set(offX(56), 0, offZ(74));
    registrar("ci", ci, 2.0);

    const cap = new THREE.Group();
    const corpo = new THREE.Mesh(
      new THREE.CylinderGeometry(5 * E, 5 * E, 16 * E, 18),
      new THREE.MeshStandardMaterial({ color: "#2b3a55", roughness: 0.5 }),
    );
    corpo.position.y = yComp + 8 * E;
    cap.add(corpo);
    cap.position.set(offX(20), 0, offZ(30));
    registrar("capacitor", cap, 2.8);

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

    const tampa = new THREE.Group();
    tampa.add(caixaMesh(L, 2.5 * E, P, "#7a8a99").translateY(alturaParede + 1.25 * E));
    registrar("tampa", tampa, 5.5);

    let anterior = Date.now();
    const desenhar = () => {
      quadroRef.current = requestAnimationFrame(desenhar);
      const agora = Date.now();
      const dt = Math.min((agora - anterior) / 1000, 0.1);
      anterior = agora;

      const { theta, phi } = orbita.current;
      const raioCamera = 31;
      camera.position.set(
        raioCamera * Math.sin(phi) * Math.sin(theta),
        raioCamera * Math.cos(phi),
        raioCamera * Math.sin(phi) * Math.cos(theta),
      );
      camera.lookAt(0, 4.2, 0);

      for (const { id, grupo, alvoY } of pecas) {
        const destino = refExplodida.current ? alvoY : 0;
        grupo.position.y += (destino - grupo.position.y) * Math.min(1, dt * 5);

        const destacado = refFoco.current === null || refFoco.current === id;
        grupo.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const m = o.material as THREE.MeshStandardMaterial;

          // Trocar `transparent` muda o programa do shader: sem avisar, o
          // material fica com o antigo e a opacidade não tem efeito nenhum.
          m.opacity = destacado ? 1 : 0.12;
          if (m.transparent === destacado) {
            m.transparent = !destacado;
            m.depthWrite = destacado;
            m.needsUpdate = true;
          }
        });
      }

      renderizador.render(cena, camera);
      // Sem isto o quadro nunca chega à tela no React Native.
      gl.endFrameEXP();
    };
    desenhar();
  }

  return (
    <View style={{ gap: espaco.md }}>
      <View
        {...pan.panHandlers}
        style={{
          height: 300,
          borderRadius: raio.lg,
          overflow: "hidden",
          backgroundColor: cores.superficie2,
          borderWidth: 1,
          borderColor: cores.borda,
        }}
      >
        <GLView style={{ flex: 1 }} onContextCreate={aoCriarContexto} />
      </View>

      <View style={{ flexDirection: "row", gap: espaco.sm }}>
        <Pressable
          onPress={() => setExplodida((v) => !v)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: espaco.md,
            paddingVertical: espaco.sm,
            borderRadius: raio.md,
            borderWidth: 1,
            borderColor: cores.borda,
          }}
        >
          {explodida ? (
            <Package size={14} color={cores.texto} />
          ) : (
            <Layers size={14} color={cores.texto} />
          )}
          <Texto tamanho={13}>{explodida ? "montar" : "explodir"}</Texto>
        </Pressable>
        <Texto fraco tamanho={12} style={{ flex: 1, alignSelf: "center" }}>
          arraste na cena para girar
        </Texto>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {PARTES_DA_CAIXA.map((p) => {
          const ativo = p.id === foco;
          return (
            <Pressable
              key={p.id}
              onPress={() => setFoco(ativo ? null : p.id)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingHorizontal: espaco.md,
                paddingVertical: 7,
                borderRadius: raio.md,
                borderWidth: 1,
                borderColor: ativo ? cores.acento : cores.borda,
                backgroundColor: ativo ? cores.superficie2 : "transparent",
              }}
            >
              <View
                style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.cor }}
              />
              <Texto tamanho={12} peso={ativo ? "600" : "400"}>
                {p.nome}
              </Texto>
            </Pressable>
          );
        })}
      </View>

      <View
        style={{
          minHeight: 70,
          borderRadius: raio.md,
          borderWidth: 1,
          borderColor: cores.borda,
          backgroundColor: cores.superficie2,
          padding: espaco.md,
          gap: 4,
        }}
      >
        {parteAtual ? (
          <>
            <Texto peso="600" tamanho={14}>
              {parteAtual.nome}
            </Texto>
            <Texto fraco tamanho={13}>
              {parteAtual.texto}
            </Texto>
          </>
        ) : (
          <Texto fraco tamanho={13}>
            Toque numa peça para isolá-la. O botão de explodir separa as camadas na ordem em
            que elas entram na caixa.
          </Texto>
        )}
      </View>
    </View>
  );
}
