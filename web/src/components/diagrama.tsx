/**
 * Diagramas de ligação em SVG. Feitos à mão em vez de imagem para acompanhar o
 * tema claro e escuro e continuar legíveis em qualquer tamanho de tela.
 */

const VERMELHO = "#dc2626";
const CINZA = "#525252";
const AMARELO = "#eab308";
const VERDE = "#22c55e";
const AZUL = "#3b82f6";

function Setas() {
  return (
    <defs>
      <marker id="seta" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,1 L7,4 L0,7 z" fill="var(--texto-fraco)" />
      </marker>
      <marker id="seta-perigo" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,1 L7,4 L0,7 z" fill={VERMELHO} />
      </marker>
    </defs>
  );
}

function Caixa({
  x,
  y,
  w,
  h,
  titulo,
  sub,
  destaque = false,
  perigo = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  titulo: string;
  sub?: string;
  destaque?: boolean;
  perigo?: boolean;
}) {
  const preenchimento = perigo
    ? "color-mix(in srgb, #dc2626 10%, transparent)"
    : destaque
      ? "color-mix(in srgb, var(--acento) 12%, transparent)"
      : "var(--superficie-2)";
  const borda = perigo ? VERMELHO : destaque ? "var(--acento)" : "var(--borda)";

  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={preenchimento} stroke={borda} strokeWidth="1.5" />
      <text x={x + w / 2} y={y + 24} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--texto)">
        {titulo}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + 40} textAnchor="middle" fontSize="10" fill="var(--texto-fraco)">
          {sub}
        </text>
      )}
    </g>
  );
}

/** Três fios do ESP32 ao módulo relé. É igual em toda montagem com relé. */
function LadoDeControle({ xEsp = 20, xRele = 290 }: { xEsp?: number; xRele?: number }) {
  return (
    <>
      {[
        { y: 140, rotulo: "GPIO26", destino: "IN", cor: AMARELO },
        { y: 168, rotulo: "5V (VIN)", destino: "VCC", cor: VERMELHO },
        { y: 196, rotulo: "GND", destino: "GND", cor: CINZA },
      ].map(({ y, rotulo, destino, cor }) => (
        <g key={rotulo}>
          <text x={xEsp + 18} y={y + 4} fontSize="11" fontFamily="monospace" fill="var(--texto)">
            {rotulo}
          </text>
          <circle cx={xEsp + 166} cy={y} r="4" fill="var(--acento)" />
          <line
            x1={xEsp + 166}
            y1={y}
            x2={xRele + 4}
            y2={y}
            stroke={cor}
            strokeWidth="2"
            markerEnd="url(#seta)"
          />
          <circle cx={xRele + 4} cy={y} r="4" fill="var(--acento)" />
          <text x={xRele + 16} y={y + 4} fontSize="11" fontFamily="monospace" fill="var(--texto)">
            {destino}
          </text>
        </g>
      ))}
    </>
  );
}

function DiagramaRele() {
  return (
    <svg
      viewBox="0 0 640 300"
      className="h-auto w-full min-w-[560px]"
      role="img"
      aria-label="ESP32 no GPIO26 aciona o módulo relé, que chaveia o positivo de 12 volts para a fita de LED."
    >
      <Setas />
      <Caixa x={20} y={70} w={170} h={150} titulo="ESP32 WROOM" sub="Freenove" />
      <Caixa x={290} y={70} w={150} h={150} titulo="Módulo relé" sub="canal 1" />
      <Caixa x={500} y={40} w={120} h={50} titulo="Fonte 12V" sub="com folga" />
      <Caixa x={500} y={200} w={120} h={50} titulo="Fita de LED" sub="12V comum" destaque />

      <LadoDeControle />

      {[
        { y: 140, rotulo: "COM" },
        { y: 175, rotulo: "NO" },
      ].map(({ y, rotulo }) => (
        <g key={rotulo}>
          <text x="428" y={y + 4} textAnchor="end" fontSize="11" fontFamily="monospace" fill="var(--texto)">
            {rotulo}
          </text>
          <circle cx="436" cy={y} r="4" fill="var(--texto-fraco)" />
        </g>
      ))}

      <polyline points="500,65 468,65 468,140 436,140" fill="none" stroke={VERMELHO} strokeWidth="2" markerEnd="url(#seta)" />
      <polyline points="436,175 470,175 470,212 500,212" fill="none" stroke={VERMELHO} strokeWidth="2" markerEnd="url(#seta)" />
      <polyline points="620,78 634,78 634,268 105,268 105,224" fill="none" stroke={CINZA} strokeWidth="2" strokeDasharray="5 3" />
      <polyline points="634,238 560,238 560,250" fill="none" stroke={CINZA} strokeWidth="2" />
      <text x="320" y="284" fontSize="10" fill="var(--texto-fraco)">
        negativo comum: fonte, fita e GND do ESP32
      </text>
    </svg>
  );
}

/**
 * Cafeteira: o lado de controle é idêntico ao da fita, o de potência não.
 * O desenho separa visualmente as duas metades porque uma é inofensiva e a
 * outra mata.
 */
function DiagramaCafeteira() {
  return (
    <svg
      viewBox="0 0 640 340"
      className="h-auto w-full min-w-[560px]"
      role="img"
      aria-label="ESP32 no GPIO26 aciona o módulo relé, que interrompe a fase da rede elétrica para a cafeteira. O neutro passa direto."
    >
      <Setas />

      {/* Divisória: à esquerda é seguro, à direita é rede elétrica. */}
      <line x1="462" y1="20" x2="462" y2="300" stroke={VERMELHO} strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
      <text x="470" y="32" fontSize="10" fontWeight="600" fill={VERMELHO}>
        daqui para a direita: 127V ou 220V
      </text>

      <Caixa x={20} y={70} w={170} h={150} titulo="ESP32 WROOM" sub="Freenove" />
      <Caixa x={290} y={70} w={150} h={150} titulo="Módulo relé" sub="contato seco" />
      <Caixa x={490} y={58} w={130} h={54} titulo="Tomada" sub="127V ou 220V" perigo />
      <Caixa x={490} y={205} w={130} h={54} titulo="Cafeteira" sub="carga" perigo />

      <LadoDeControle />

      {/* Bornes de potência do relé */}
      {[
        { y: 140, rotulo: "COM" },
        { y: 178, rotulo: "NO" },
      ].map(({ y, rotulo }) => (
        <g key={rotulo}>
          <text x="428" y={y + 4} textAnchor="end" fontSize="11" fontFamily="monospace" fill="var(--texto)">
            {rotulo}
          </text>
          <circle cx="436" cy={y} r="4" fill={VERMELHO} />
        </g>
      ))}

      {/* Fase: tomada -> COM, e NO -> cafeteira. É a única linha interrompida. */}
      <polyline points="490,80 470,80 470,140 436,140" fill="none" stroke={VERMELHO} strokeWidth="2.5" markerEnd="url(#seta-perigo)" />
      <text x="474" y="120" fontSize="10" fontWeight="600" fill={VERMELHO}>
        fase
      </text>

      <polyline points="436,178 462,178 462,222 490,222" fill="none" stroke={VERMELHO} strokeWidth="2.5" markerEnd="url(#seta-perigo)" />
      <text x="440" y="205" fontSize="10" fill={VERMELHO}>
        fase chaveada
      </text>

      {/* Neutro: passa direto, sem tocar no relé. */}
      <polyline points="620,95 634,95 634,232 620,232" fill="none" stroke={AZUL} strokeWidth="2.5" />
      <text x="576" y="160" fontSize="10" fontWeight="600" fill={AZUL}>
        neutro
      </text>
      <text x="540" y="175" fontSize="9" fill="var(--texto-fraco)">
        passa direto
      </text>

      {/* Terra opcional */}
      <polyline points="490,100 476,100 476,300 604,300 604,259" fill="none" stroke={VERDE} strokeWidth="2" strokeDasharray="4 3" />
      <text x="500" y="314" fontSize="9" fill={VERDE}>
        terra, quando a cafeteira tiver: passa direto, nunca interrompa
      </text>

      <text x="20" y="252" fontSize="10" fill="var(--texto-fraco)">
        lado de controle: 5V, seguro
      </text>
      <text x="20" y="266" fontSize="10" fill="var(--texto-fraco)">
        o relé isola um lado do outro
      </text>
    </svg>
  );
}

function DiagramaFita({ numLeds }: { numLeds: number }) {
  return (
    <svg
      viewBox="0 0 640 300"
      className="h-auto w-full min-w-[560px]"
      role="img"
      aria-label="ESP32 envia dados pelo GPIO13, com resistor de 330 ohm, para o DIN da fita WS2812B. A fita é alimentada pela fonte de 5 volts, com terra comum."
    >
      <Setas />
      <Caixa x={20} y={80} w={170} h={140} titulo="ESP32 WROOM" sub="Freenove" />
      <Caixa x={470} y={40} w={150} h={50} titulo="Fonte 5V" sub="3 A ou mais" />
      <Caixa x={400} y={140} w={220} h={80} titulo="Fita WS2812B" sub={`${numLeds} LEDs endereçáveis`} destaque />

      {["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"].map((c, i) => (
        <circle key={c} cx={425 + i * 34} cy={200} r="7" fill={c} opacity="0.9" />
      ))}

      <text x="38" y="124" fontSize="11" fontFamily="monospace" fill="var(--texto)">
        GPIO13
      </text>
      <circle cx="186" cy="120" r="4" fill="var(--acento)" />
      <line x1="186" y1="120" x2="250" y2="120" stroke={VERDE} strokeWidth="2" />
      <rect x="250" y="111" width="42" height="18" rx="3" fill="var(--superficie)" stroke="var(--texto-fraco)" strokeWidth="1.5" />
      <text x="271" y="124" textAnchor="middle" fontSize="9" fill="var(--texto)">
        330Ω
      </text>
      <polyline points="292,120 380,120 380,160 400,160" fill="none" stroke={VERDE} strokeWidth="2" markerEnd="url(#seta)" />
      <text x="404" y="136" fontSize="10" fontFamily="monospace" fill="var(--texto)">
        DIN
      </text>

      <text x="38" y="184" fontSize="11" fontFamily="monospace" fill="var(--texto)">
        GND
      </text>
      <circle cx="186" cy="180" r="4" fill="var(--acento)" />
      <polyline points="186,180 330,180 330,262 560,262 560,220" fill="none" stroke={CINZA} strokeWidth="2" strokeDasharray="5 3" />

      <polyline points="470,65 440,65 440,140" fill="none" stroke={VERMELHO} strokeWidth="2" markerEnd="url(#seta)" />
      <text x="446" y="110" fontSize="10" fontFamily="monospace" fill="var(--texto)">
        5V
      </text>
      <polyline points="620,65 634,65 634,262 560,262" fill="none" stroke={CINZA} strokeWidth="2" />

      <text x="200" y="284" fontSize="10" fill="var(--texto-fraco)">
        o terra da fonte precisa ser comum com o GND do ESP32
      </text>
      <text x="20" y="252" fontSize="10" fill="var(--texto-fraco)">
        sem relé: o dado
      </text>
      <text x="20" y="266" fontSize="10" fill="var(--texto-fraco)">
        vai direto do GPIO
      </text>
    </svg>
  );
}

export default function DiagramaLigacao({
  saida = "rele",
  carga = "baixa_tensao",
  numLeds = 60,
}: {
  saida?: "rele" | "ws2812";
  carga?: "baixa_tensao" | "rede_eletrica";
  numLeds?: number;
}) {
  return (
    <div className="overflow-x-auto">
      {saida === "ws2812" ? (
        <DiagramaFita numLeds={numLeds} />
      ) : carga === "rede_eletrica" ? (
        <DiagramaCafeteira />
      ) : (
        <DiagramaRele />
      )}
    </div>
  );
}
