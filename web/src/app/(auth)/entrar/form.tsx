"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, LogIn } from "lucide-react";
import { entrar, type EstadoForm } from "../acoes";
import { Botao, Campo } from "@/components/ui";

function BotaoEnviar() {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante="primario" className="w-full" disabled={pending}>
      <LogIn size={16} />
      {pending ? "Entrando..." : "Entrar"}
    </Botao>
  );
}

export default function FormEntrar({ proximo }: { proximo: string }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(entrar, {});

  return (
    <form action={acao} className="space-y-4">
      <input type="hidden" name="proximo" value={proximo} />

      <Campo
        rotulo="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="voce@exemplo.com"
        required
      />
      <Campo
        rotulo="Senha"
        name="senha"
        type="password"
        autoComplete="current-password"
        placeholder="Sua senha"
        required
      />

      {estado.erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {estado.erro}
        </p>
      )}

      <BotaoEnviar />
    </form>
  );
}
