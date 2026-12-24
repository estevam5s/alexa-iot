import Link from "next/link";
import { CircuitBoard, Cpu, Mic, Radio } from "lucide-react";

/**
 * A casca do login e do cadastro.
 *
 * O desenho veio do arduino-iot-saas: duas colunas, formulário à esquerda e um
 * painel escuro à direita. O que mudou foi tudo o que o painel dizia — ele
 * prometia "milhares de dispositivos", "latência de 120ms" e "segurança de
 * nível empresarial" para um projeto de bancada com três aparelhos. No lugar
 * entraram três coisas que o projeto faz mesmo, e que dá para conferir abrindo
 * o painel depois de entrar.
 *
 * O painel some abaixo de `lg` porque numa tela estreita ele empurraria o
 * formulário para fora da primeira dobra — e quem abre o login veio entrar.
 */

const DESTAQUES = [
  {
    icone: Radio,
    titulo: "Comando em tempo real",
    texto: "MQTT do painel à placa, com a confirmação vindo pela telemetria",
  },
  {
    icone: Mic,
    titulo: "Voz pela Alexa",
    texto: "Sinric Pro como ponte, com as frases certas por tipo de aparelho",
  },
  {
    icone: CircuitBoard,
    titulo: "Firmware junto",
    texto: "Os sketches ficam na própria página, copiados do repositório",
  },
];

export default function LayoutAuth({ children }: { children: React.ReactNode }) {
  return (
    // Login e cadastro pertencem ao site, não ao painel: mesma marca clara.
    <div data-tema="site" className="flex min-h-dvh">
      {/* ------------------------------------------------------ formulário */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:max-w-[560px]">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-10 flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-[#0a0a0f]">
              <Cpu className="size-5 text-[#00b4a6]" strokeWidth={2.2} />
            </span>
            <span className="text-[15px] font-medium tracking-tight text-[#0a0a0f]">
              AlexaIoT
            </span>
          </Link>

          {children}
        </div>
      </div>

      {/* --------------------------------------------------- painel visual */}
      <div className="relative hidden flex-1 items-center justify-center overflow-hidden bg-[#0a0a0f] lg:flex">
        <div className="absolute left-1/4 top-1/3 h-[300px] w-[400px] rounded-full bg-[#00b4a6]/15 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 h-[300px] w-[400px] rounded-full bg-[#0066cc]/12 blur-[120px]" />

        <div className="relative z-10 max-w-md p-12 text-white">
          <h2 className="text-[36px] font-medium leading-[1.1] tracking-tight">
            Um ESP32, uma fita de LED e a Alexa
          </h2>
          <p className="mt-4 text-[16px] leading-[1.55] text-white/60">
            Projeto de estágio, com o firmware, o painel, o aplicativo de celular e o de
            computador no mesmo repositório.
          </p>

          <div className="mt-10 space-y-4">
            {DESTAQUES.map((d) => (
              <div key={d.titulo} className="flex items-start gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                  <d.icone className="size-[18px] text-[#00b4a6]" />
                </span>
                <div>
                  <div className="text-[14px] font-medium text-white">{d.titulo}</div>
                  <div className="text-[12.5px] text-white/50">{d.texto}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
