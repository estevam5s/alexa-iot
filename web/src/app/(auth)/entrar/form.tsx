"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { entrar, type EstadoForm } from "../acoes";

/**
 * O formulário de entrada, com o desenho que veio do arduino-iot-saas.
 *
 * O que NÃO veio junto foi a autenticação: lá ela era falsa — um `MOCK_EMAIL`,
 * um `setTimeout` e um `router.push('/dashboard')`, com as credenciais de
 * demonstração impressas na própria tela. Aqui quem autentica é a mesma ação de
 * servidor de sempre, que fala com o Supabase e respeita a RLS.
 *
 * As classes são literais em hex, e não as variáveis do painel, porque esta
 * tela pertence ao site: o site é claro e de acento turquesa, o painel é quente
 * e de acento âmbar. Misturar os dois sistemas aqui faria a tela não pertencer
 * a nenhum dos dois.
 */
function BotaoEnviar() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0a0a0f] text-[14px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {pending ? (
        <>
          <Loader2 size={15} className="animate-spin" />
          Entrando...
        </>
      ) : (
        <>
          Entrar
          <ArrowRight size={15} />
        </>
      )}
    </button>
  );
}

export default function FormEntrar({ proximo }: { proximo: string }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(entrar, {});
  const [verSenha, setVerSenha] = useState(false);

  const campo =
    "h-11 w-full rounded-lg border border-[#c8cdd8] bg-white pl-10 text-[14px] text-[#0a0a0f] outline-none transition-all placeholder:text-[#c4c9d4] focus:border-[#00b4a6] focus:ring-2 focus:ring-[#00b4a6]/15";

  return (
    <form action={acao} className="mt-6 space-y-4">
      <input type="hidden" name="proximo" value={proximo} />

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-[12.5px] font-medium text-[#4a5066]"
        >
          E-mail
        </label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="voce@exemplo.com"
            className={`${campo} pr-4`}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="senha"
          className="mb-1.5 block text-[12.5px] font-medium text-[#4a5066]"
        >
          Senha
        </label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
          <input
            id="senha"
            name="senha"
            type={verSenha ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className={`${campo} pr-10`}
          />
          <button
            type="button"
            onClick={() => setVerSenha((v) => !v)}
            aria-label={verSenha ? "Esconder a senha" : "Mostrar a senha"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ca3af] transition-colors hover:text-[#4a5066]"
          >
            {verSenha ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {estado.erro && (
        <p className="flex items-start gap-2 rounded-lg border border-[#ffe9e6] bg-[#fff5f4] p-3 text-[13px] text-[#a8382e]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {estado.erro}
        </p>
      )}

      <BotaoEnviar />
    </form>
  );
}
