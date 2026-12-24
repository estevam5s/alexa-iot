import type { Metadata } from "next";
import { Keyboard, Monitor } from "lucide-react";
import { Cartao, TituloSecao } from "@/components/ui";
import DiagramaDigispark from "@/components/diagrama-digispark";
import CatalogoDigispark from "@/components/catalogo-digispark";

export const metadata: Metadata = { title: "Automações" };

export default function PaginaAutomacoes() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Keyboard size={22} className="text-[var(--acento)]" />
          Automações com Digispark
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--texto-fraco)]">
          O ESP32 deste projeto fala com a nuvem. O Digispark fala com a máquina em que está
          plugado: o computador o enxerga como teclado ou mouse de verdade, e nenhum sistema
          pede permissão para um teclado. São 6 KB de flash — cabe uma automação bem feita,
          não duas.
        </p>
        <p className="mt-2 max-w-2xl text-sm text-[var(--texto-fraco)]">
          E ele não serve só para digitar. Os scripts em{" "}
          <b className="text-[var(--texto)]">Sem teclado</b> usam os pinos: LED RGB, sensor de
          luz e um potenciômetro de volume — os únicos que continuam funcionando com a placa
          longe de qualquer computador, alimentada por uma fonte no VIN.
        </p>
      </div>

      <section>
        <TituloSecao>A placa, pino a pino</TituloSecao>
        <Cartao className="space-y-4">
          <p className="text-sm text-[var(--texto-fraco)]">
            Os pinos têm dois nomes, e é a origem da maior parte da confusão: o código chama
            de P0 a P5, a folha de dados do ATtiny85 chama de PB0 a PB5, e a numeração
            analógica não segue nenhum dos dois — P2 é o A1. Três dos seis pinos têm
            ressalva, e elas estão embaixo do desenho.
          </p>
          <DiagramaDigispark />
        </Cartao>
      </section>

      <CatalogoDigispark
        detector={
          <Cartao className="flex items-start gap-3">
            <Monitor size={18} className="mt-0.5 shrink-0 text-[var(--texto-fraco)]" />
            <div className="space-y-1.5 text-sm">
              <p className="font-medium">A detecção da placa fica no aplicativo de computador</p>
              <p className="text-[var(--texto-fraco)]">
                O Digispark não é uma porta serial: o USB dele é feito em software e ele se
                apresenta como HID. Navegador não enxerga HID cru, então esta página não tem
                como saber se a placa está plugada — e um botão de detectar que nunca acha
                nada seria pior que não ter botão.
              </p>
              <p className="text-[var(--texto-fraco)]">
                Tudo mais desta página funciona aqui: o código, o passo a passo e o download
                do arquivo <code className="text-xs">.ino</code>.
              </p>
            </div>
          </Cartao>
        }
      />
    </div>
  );
}
