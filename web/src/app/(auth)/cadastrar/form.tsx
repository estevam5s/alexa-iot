"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, UserPlus } from "lucide-react";
import { cadastrar, type EstadoForm } from "../acoes";
import { Botao, Campo } from "@/components/ui";

/** Regras simples e visíveis: o usuário vê o que falta antes de enviar. */
function forcaSenha(senha: string) {
  const regras = [
    { ok: senha.length >= 8, texto: "8 caracteres ou mais" },
    { ok: /[a-z]/.test(senha) && /[A-Z]/.test(senha), texto: "maiúscula e minúscula" },
    { ok: /\d/.test(senha), texto: "pelo menos um número" },
  ];
  return { regras, todas: regras.every((r) => r.ok) };
}

function BotaoEnviar() {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante="primario" className="w-full" disabled={pending}>
      <UserPlus size={16} />
      {pending ? "Criando..." : "Criar conta"}
    </Botao>
  );
}

export default function FormCadastrar() {
  const [estado, acao] = useActionState<EstadoForm, FormData>(cadastrar, {});
  const [senha, setSenha] = useState("");
  const { regras } = forcaSenha(senha);

  return (
    <form action={acao} className="space-y-4">
      <Campo rotulo="Nome" name="nome" autoComplete="name" placeholder="Como te chamamos" required />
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
        autoComplete="new-password"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        required
      />

      {senha.length > 0 && (
        <ul className="space-y-1 text-xs">
          {regras.map((r) => (
            <li
              key={r.texto}
              className={r.ok ? "flex items-center gap-1.5 text-[var(--aceso)]" : "flex items-center gap-1.5 text-[var(--texto-fraco)]"}
            >
              <CheckCircle2 size={13} />
              {r.texto}
            </li>
          ))}
        </ul>
      )}

      <Campo
        rotulo="Confirmar senha"
        name="confirmacao"
        type="password"
        autoComplete="new-password"
        required
      />

      {estado.erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {estado.erro}
        </p>
      )}
      {estado.aviso && (
        <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          {estado.aviso}
        </p>
      )}

      <BotaoEnviar />
    </form>
  );
}
