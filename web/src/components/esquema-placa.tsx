/**
 * Esquema elétrico e mapa da placa, em SVG desenhado à mão.
 *
 * Mesma razão dos outros diagramas do projeto: acompanha o tema claro e escuro,
 * continua legível em qualquer largura e não depende de nenhuma ferramenta
 * externa para ser corrigido.
 */

const VERMELHO = "#dc2626";
const CINZA = "#525252";
const VERDE = "#22c55e";
const AZUL = "#3b82f6";
const AMARELO = "#eab308";

function Bloco({
  x,
  y,
  w,
  h,
  titulo,
  sub,
  destaque = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  titulo: string;
  sub?: string;
  destaque?: boolean;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="8"
        fill={
          destaque
            ? "color-mix(in srgb, var(--acento) 12%, transparent)"
            : "var(--superficie-2)"
        }
        stroke={destaque ? "var(--acento)" : "var(--borda)"}
        strokeWidth="1.5"
      />
      <text
        x={x + w / 2}
        y={y + (sub ? 22 : h / 2 + 4)}
        textAnchor="middle"
        fontSize="12"
        fontWeight="600"
        fill="var(--texto)"
      >
        {titulo}
      </text>
      {sub && (
        <text
          x={x + w / 2}
          y={y + 38}
          textAnchor="middle"
          fontSize="9.5"
          fill="var(--texto-fraco)"
        >
          {sub}
        </text>
      )}
    </g>
  );
}

/** O circuito inteiro, do borne de entrada ao borne da fita. */
export function EsquemaEletrico() {
  return (
    <div className="overflow-x-auto">
      <svg
        viewBox="0 0 760 380"
        className="h-auto w-full min-w-[700px]"
        role="img"
        aria-label="Os 12 volts entram pelo borne, passam pelo fusível e se dividem entre a fita, o capacitor e o regulador de 5 volts. O ESP32 manda o dado pelo GPIO13, o 74AHCT125 eleva para 5 volts e o resistor de 330 ohm entrega no borne da fita."
      >
        <defs>
          <marker id="pe-seta" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 z" fill="var(--texto-fraco)" />
          </marker>
        </defs>

        {/* Entrada e proteção */}
        <Bloco x={16} y={30} w={96} h={56} titulo="X1" sub="12V da fonte" />
        <Bloco x={140} y={30} w={80} h={56} titulo="F1" sub="fusível 5A" />

        <line x1="112" y1="58" x2="136" y2="58" stroke={VERMELHO} strokeWidth="3" />

        {/* Trilho de 12V */}
        <line x1="220" y1="58" x2="700" y2="58" stroke={VERMELHO} strokeWidth="3.5" />
        <text x="360" y="24" fontSize="11" fontWeight="700" fill={VERMELHO}>
          trilho +12V
        </text>

        {/* Capacitor */}
        <line x1="272" y1="58" x2="272" y2="120" stroke={VERMELHO} strokeWidth="2" />
        <line x1="256" y1="120" x2="288" y2="120" stroke="var(--texto)" strokeWidth="2.5" />
        <line x1="256" y1="128" x2="288" y2="128" stroke="var(--texto)" strokeWidth="2.5" />
        <line x1="272" y1="128" x2="272" y2="300" stroke={CINZA} strokeWidth="2" />
        <text x="296" y="128" fontSize="10" fill="var(--texto-fraco)">
          C1 1000 µF
        </text>

        {/* Regulador */}
        <line x1="380" y1="58" x2="380" y2="104" stroke={VERMELHO} strokeWidth="2" />
        <Bloco x={324} y={104} w={112} h={54} titulo="REG1" sub="12V → 5,0V" destaque />
        <line x1="380" y1="158" x2="380" y2="180" stroke={AMARELO} strokeWidth="3" />
        <line x1="180" y1="180" x2="640" y2="180" stroke={AMARELO} strokeWidth="3" />
        <text x="196" y="172" fontSize="11" fontWeight="700" fill={AMARELO}>
          trilho 5V
        </text>

        {/* ESP32 */}
        <Bloco x={24} y={210} w={150} h={78} titulo="ESP1" sub="ESP32, em soquete" />
        <line x1="120" y1="180" x2="120" y2="210" stroke={AMARELO} strokeWidth="2.5" />
        <text x="128" y="204" fontSize="9.5" fill="var(--texto-fraco)">
          5V
        </text>

        {/* Dado 3,3V */}
        <line x1="174" y1="248" x2="300" y2="248" stroke={AZUL} strokeWidth="2.5" markerEnd="url(#pe-seta)" />
        <text x="188" y="240" fontSize="10" fontFamily="monospace" fill={AZUL}>
          GPIO13, 3,3V
        </text>

        {/* Level shifter */}
        <Bloco x={304} y={210} w={132} h={78} titulo="CI1" sub="74AHCT125" destaque />
        <line x1="370" y1="180" x2="370" y2="210" stroke={AMARELO} strokeWidth="2.5" />

        {/* Saída 5V do buffer, resistor e borne */}
        <line x1="436" y1="248" x2="492" y2="248" stroke={VERDE} strokeWidth="2.5" />
        <rect
          x="492"
          y="238"
          width="48"
          height="20"
          rx="3"
          fill="var(--superficie)"
          stroke="var(--texto-fraco)"
          strokeWidth="1.5"
        />
        <text x="516" y="252" textAnchor="middle" fontSize="9.5" fill="var(--texto)">
          330Ω
        </text>
        <line x1="540" y1="248" x2="612" y2="248" stroke={VERDE} strokeWidth="2.5" markerEnd="url(#pe-seta)" />
        <text x="452" y="240" fontSize="9.5" fill={VERDE}>
          dado 5V
        </text>

        {/* Borne de saída */}
        <Bloco x={616} y={210} w={124} h={110} titulo="X2" sub="para a fita" destaque />
        <line x1="700" y1="58" x2="700" y2="210" stroke={VERMELHO} strokeWidth="3.5" />
        <text x="708" y="140" fontSize="10" fontWeight="600" fill={VERMELHO}>
          12V
        </text>

        {/* Terra */}
        <line x1="64" y1="288" x2="64" y2="330" stroke={CINZA} strokeWidth="2.5" />
        <line x1="40" y1="330" x2="680" y2="330" stroke={CINZA} strokeWidth="3.5" />
        <line x1="370" y1="288" x2="370" y2="330" stroke={CINZA} strokeWidth="2.5" />
        <line x1="380" y1="158" x2="380" y2="158" stroke={CINZA} strokeWidth="2" />
        <line x1="640" y1="320" x2="640" y2="330" stroke={CINZA} strokeWidth="2.5" />
        <line x1="64" y1="86" x2="64" y2="330" stroke={CINZA} strokeWidth="2" strokeDasharray="4 3" />
        <text x="300" y="352" fontSize="11" fontWeight="700" fill="var(--texto)">
          terra comum: fonte, regulador, ESP32, circuito integrado e fita
        </text>

        <text x="16" y="372" fontSize="9.5" fill="var(--texto-fraco)">
          O caminho de 12V até X2 é fio de 20 AWG direto entre os bornes: é ele que leva os 3 A.
        </text>
      </svg>
    </div>
  );
}

/** Onde cada peça fica na placa ilhada de 7 x 9 cm. */
export function MapaDaPlaca() {
  // Grade de 2,54 mm. A placa tem 27 colunas por 35 linhas úteis.
  const colunas = 27;
  const linhas = 35;
  const passo = 14;
  const margem = 26;

  const pecas = [
    { x: 3, y: 2, w: 21, h: 11, nome: "ESP32 em soquete", cor: "#123a2a", claro: true },
    { x: 3, y: 16, w: 9, h: 7, nome: "REG1", cor: "#1b4fa0", claro: true },
    { x: 15, y: 16, w: 8, h: 4, nome: "CI1", cor: "#3a3a3a", claro: true },
    { x: 3, y: 26, w: 4, h: 4, nome: "C1", cor: "#2b3a55", claro: true },
    { x: 10, y: 27, w: 6, h: 2, nome: "R1", cor: "#8a6d3b", claro: true },
    { x: 18, y: 26, w: 5, h: 3, nome: "F1", cor: "#7a5c2e", claro: true },
    { x: 4, y: 31, w: 5, h: 3, nome: "X1", cor: "#1f7a34", claro: true },
    { x: 15, y: 31, w: 7, h: 3, nome: "X2", cor: "#1f7a34", claro: true },
  ];

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${margem * 2 + colunas * passo} ${margem * 2 + linhas * passo + 30}`}
        className="h-auto w-full min-w-[420px] max-w-[560px]"
        role="img"
        aria-label="Mapa da placa ilhada mostrando onde fica cada componente: ESP32 em cima, regulador e circuito integrado no meio, capacitor, resistor e fusível abaixo, e os dois bornes na borda da frente."
      >
        <rect
          x={margem - 10}
          y={margem - 10}
          width={colunas * passo + 20}
          height={linhas * passo + 20}
          rx="8"
          fill="#3f6d4a"
          stroke="var(--borda)"
          strokeWidth="1.5"
        />

        {Array.from({ length: linhas }).map((_, l) =>
          Array.from({ length: colunas }).map((_, c) => (
            <circle
              key={`${l}-${c}`}
              cx={margem + c * passo}
              cy={margem + l * passo}
              r="2.2"
              fill="#d8c98a"
              opacity="0.55"
            />
          )),
        )}

        {/* Fio grosso de 12V, de borne a borne. Desenhado antes das peças para
            passar por baixo delas em vez de cobrir os rótulos. */}
        <path
          d={`M${margem + 6 * passo},${margem + 32.5 * passo} L${margem + 17 * passo},${margem + 32.5 * passo}`}
          stroke={VERMELHO}
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.9"
        />

        {pecas.map((p) => (
          <g key={p.nome}>
            <rect
              x={margem + p.x * passo - 6}
              y={margem + p.y * passo - 6}
              width={p.w * passo + 12}
              height={p.h * passo + 12}
              rx="5"
              fill={p.cor}
              opacity="0.92"
              stroke="#0f172a"
              strokeWidth="1"
            />
            <text
              x={margem + p.x * passo + (p.w * passo) / 2}
              y={margem + p.y * passo + (p.h * passo) / 2 + 4}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#f5f5f5"
            >
              {p.nome}
            </text>
          </g>
        ))}

        <text
          x={margem}
          y={margem + linhas * passo + 26}
          fontSize="11"
          fill="var(--texto-fraco)"
        >
          A borda de baixo é a que encosta na parede da frente da caixa.
        </text>
      </svg>
    </div>
  );
}
