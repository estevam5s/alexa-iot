"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import FormDispositivo from "./form";
import { Botao, Cartao, TituloSecao } from "@/components/ui";

/** O formulário completo é longo: fica recolhido até alguém querer cadastrar. */
export default function NovoDispositivo() {
  const [aberto, setAberto] = useState(false);

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--borda)] py-6 text-sm text-[var(--texto-fraco)] transition-colors hover:border-[var(--texto-fraco)] hover:text-[var(--texto)]"
      >
        <Plus size={18} />
        Cadastrar novo dispositivo
      </button>
    );
  }

  return (
    <section>
      <TituloSecao
        acao={
          <button
            type="button"
            onClick={() => setAberto(false)}
            className="rounded-lg p-1 text-[var(--texto-fraco)] hover:text-[var(--texto)]"
            aria-label="Fechar formulário"
          >
            <X size={16} />
          </button>
        }
      >
        Novo dispositivo
      </TituloSecao>
      <Cartao>
        <FormDispositivo aoFechar={() => setAberto(false)} />
      </Cartao>
    </section>
  );
}
