"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { cadastrar, type EstadoForm } from "../acoes";

/** Regras simples e visíveis: a pessoa vê o que falta antes de enviar. */
function forcaSenha(senha: string) {
  const regras = [
    { ok: senha.length >= 8, texto: "8 caracteres ou mais" },
    { ok: /[a-z]/.test(senha) && /[A-Z]/.test(senha), texto: "maiúscula e minúscula" },
    { ok: /\d/.test(senha), texto: "pelo menos um número" },
  ];
  return { regras, todas: regras.every((r) => r.ok) };
}

/**
 * O formulário de cadastro, na paleta do site.
 *
 * Antes usava o `Campo` de `components/ui`, que é do painel e pinta com
 * `--superficie-2`. No painel isso está certo; aqui não: `--superficie-2` vira
 * quase preto quando o sistema está em modo escuro, e os campos apareciam como
 * faixas pretas numa página branca.
 *
 * O login já tinha sido convertido e este ficou para trás — o mesmo descuido de
 * corrigir um lado e esquecer o outro que o script de espelho existe para
 * evitar do lado das bibliotecas.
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
          Criando...
        </>
      ) : (
        <>
          Criar conta
          <ArrowRight size={15} />
        </>
      )}
    </button>
  );
}

const CAMPO =
  "h-11 w-full rounded-lg border border-[#c8cdd8] bg-white pl-10 text-[14px] text-[#0a0a0f] outline-none transition-all placeholder:text-[#c4c9d4] focus:border-[#00b4a6] focus:ring-2 focus:ring-[#00b4a6]/15";

const ROTULO = "mb-1.5 block text-[12.5px] font-medium text-[#4a5066]";

export default function FormCadastrar() {
  const [estado, acao] = useActionState<EstadoForm, FormData>(cadastrar, {});
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const { regras } = forcaSenha(senha);

  return (
    <form action={acao} className="mt-6 space-y-4">
      <div>
        <label htmlFor="nome" className={ROTULO}>
          Nome
        </label>
        <div className="relative">
          <User className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
          <input
            id="nome"
            name="nome"
            autoComplete="name"
            required
            placeholder="Como te chamamos"
            className={`${CAMPO} pr-4`}
          />
        </div>
      </div>

      <div>
        <label htmlFor="email" className={ROTULO}>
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
            className={`${CAMPO} pr-4`}
          />
        </div>
      </div>

      <div>
        <label htmlFor="senha" className={ROTULO}>
          Senha
        </label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
          <input
            id="senha"
            name="senha"
            type={verSenha ? "text" : "password"}
            autoComplete="new-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
            placeholder="••••••••"
            className={`${CAMPO} pr-10`}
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

      {senha.length > 0 && (
        <ul className="space-y-1">
          {regras.map((r) => (
            <li
              key={r.texto}
              className={
                r.ok
                  ? "flex items-center gap-1.5 text-[12px] text-[#00875a]"
                  : "flex items-center gap-1.5 text-[12px] text-[#9ca3af]"
              }
            >
              {r.ok ? <Check size={12} /> : <CheckCircle2 size={12} />}
              {r.texto}
            </li>
          ))}
        </ul>
      )}

      <div>
        <label htmlFor="confirmacao" className={ROTULO}>
          Confirmar senha
        </label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
          <input
            id="confirmacao"
            name="confirmacao"
            type="password"
            autoComplete="new-password"
            required
            placeholder="••••••••"
            className={`${CAMPO} pr-4`}
          />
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
