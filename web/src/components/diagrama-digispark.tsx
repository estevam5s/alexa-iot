/**
 * O Digispark, desenhado.
 *
 * A página de automações explicava a placa em texto e nunca a mostrava — e o
 * Digispark é justamente a placa em que a pinagem confunde, porque os pinos têm
 * dois nomes. P0 a P5 é como o `DigiKeyboard` os chama; PB0 a PB5 é como o
 * ATtiny85 os chama na folha de dados. São os mesmos pinos, e quem procura
 * "pino 2" acha três coisas diferentes.
 *
 * SVG e não imagem: ele acompanha o tema (as cores saem das variáveis do
 * painel), fica nítido em qualquer zoom e pesa uns poucos KB. Um PNG de placa
 * precisaria de duas versões para tema claro e escuro.
 *
 * Sem `"use client"`: é desenho puro, sem estado nem evento. Isso o deixa
 * renderizar no servidor — e a rota `/produtos` já quebrou em produção por
 * chamar função de módulo cliente no servidor.
 */

type Pino = {
  /** Nome no código: é o que se escreve em `digitalWrite`. */
  p: string;
  /** Nome no chip, o que aparece na folha de dados do ATtiny85. */
  pb: string;
  /** Para que serve além de digital comum. */
  papel: string;
  /** Cuidado que morde quem usa este pino sem saber. */
  aviso?: boolean;
};

const PINOS: Pino[] = [
  { p: "P0", pb: "PB0", papel: "PWM, I2C SDA" },
  { p: "P1", pb: "PB1", papel: "PWM, LED da placa", aviso: true },
  { p: "P2", pb: "PB2", papel: "I2C SCK, analógico A1" },
  { p: "P3", pb: "PB3", papel: "USB D−, analógico A3", aviso: true },
  { p: "P4", pb: "PB4", papel: "USB D+, PWM, analógico A2", aviso: true },
  { p: "P5", pb: "PB5", papel: "RESET — só com fuse queimado", aviso: true },
];

export default function DiagramaDigispark() {
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 520 260"
          className="h-auto w-full min-w-[30rem]"
          role="img"
          aria-label="Diagrama do Digispark: a placa vista de cima, com o conector USB, o chip ATtiny85, o regulador, o LED da placa e os pinos P0 a P5 identificados também pelo nome PB do chip"
        >
          {/* Placa */}
          <rect x="120" y="60" width="280" height="140" rx="8"
            fill="#7b1d3f" stroke="var(--borda)" strokeWidth="1.5" />

          {/* Conector USB tipo A, que é macho e entra direto na porta — a placa
              inteira é o pendrive, e é por isso que ela não precisa de cabo. */}
          <rect x="60" y="98" width="62" height="64" rx="3"
            fill="#c8cbd0" stroke="var(--borda)" strokeWidth="1" />
          <rect x="70" y="112" width="42" height="36" rx="2" fill="#8d9096" />
          <text x="91" y="86" textAnchor="middle" fontSize="11" fill="var(--texto-fraco)">
            USB-A macho
          </text>

          {/* ATtiny85 */}
          <rect x="228" y="104" width="66" height="52" rx="3" fill="#16161a" />
          <circle cx="238" cy="114" r="3" fill="#3d3d42" />
          <text x="261" y="127" textAnchor="middle" fontSize="10" fill="#d4d4d8">ATtiny</text>
          <text x="261" y="141" textAnchor="middle" fontSize="10" fill="#d4d4d8">85</text>

          {/* Regulador e LED */}
          <rect x="318" y="112" width="30" height="22" rx="2" fill="#16161a" />
          <text x="333" y="150" textAnchor="middle" fontSize="9" fill="#e5c9d3">78M05</text>
          <circle cx="180" cy="170" r="7" fill="#ef4444" />
          <text x="180" y="192" textAnchor="middle" fontSize="9" fill="#e5c9d3">LED (P1)</text>

          {/* Barras de pinos: seis de um lado, e alimentação do outro. */}
          {PINOS.map((pino, i) => {
            const x = 150 + i * 42;
            return (
              <g key={pino.p}>
                <rect x={x - 9} y="44" width="18" height="18" rx="2"
                  fill="var(--superficie-2)" stroke="var(--borda)" />
                <text x={x} y="34" textAnchor="middle" fontSize="12"
                  fill={pino.aviso ? "var(--acento)" : "var(--texto)"} fontWeight="500">
                  {pino.p}
                </text>
                <text x={x} y="20" textAnchor="middle" fontSize="9" fill="var(--texto-fraco)">
                  {pino.pb}
                </text>
              </g>
            );
          })}

          {[
            { r: "5V", x: 168 },
            { r: "GND", x: 232 },
            { r: "VIN", x: 296 },
          ].map((a) => (
            <g key={a.r}>
              <rect x={a.x - 9} y="198" width="18" height="18" rx="2"
                fill="var(--superficie-2)" stroke="var(--borda)" />
              <text x={a.x} y="234" textAnchor="middle" fontSize="11" fill="var(--texto)">
                {a.r}
              </text>
            </g>
          ))}

          <text x="404" y="76" fontSize="10" fill="var(--texto-fraco)">
            6 KB de flash
          </text>
          <text x="404" y="92" fontSize="10" fill="var(--texto-fraco)">
            512 B de RAM
          </text>
          <text x="404" y="108" fontSize="10" fill="var(--texto-fraco)">
            16,5 MHz
          </text>
        </svg>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PINOS.map((pino) => (
          <div
            key={pino.p}
            className="rounded-lg border border-[var(--borda)] px-3 py-2"
          >
            <p className="flex items-baseline gap-2 text-sm font-medium">
              {pino.p}
              <span className="font-mono text-[11px] text-[var(--texto-fraco)]">{pino.pb}</span>
            </p>
            <p className="text-xs text-[var(--texto-fraco)]">{pino.papel}</p>
          </div>
        ))}
      </div>

      <div className="space-y-1.5 rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] px-3.5 py-3 text-xs text-[var(--texto-fraco)]">
        <p>
          <b className="text-[var(--texto)]">P3 e P4 são o próprio USB.</b> Usá-los como
          entrada ou saída enquanto a placa fala com o computador derruba a comunicação — e
          o sintoma é a automação parar no meio, sem erro.
        </p>
        <p>
          <b className="text-[var(--texto)]">P5 é o RESET.</b> Ele só vira pino comum depois
          de queimar um fuse, o que exige um gravador externo e torna a placa não regravável
          pelo caminho normal. Na prática: são cinco pinos, não seis.
        </p>
        <p>
          <b className="text-[var(--texto)]">P1 já tem o LED soldado.</b> Ótimo para o
          primeiro teste, e uma armadilha depois: o LED puxa corrente e altera a leitura se
          você usar P1 como entrada.
        </p>
      </div>
    </div>
  );
}
