"use client";

import { useState } from "react";
import { AlertCircle, Check, Copy, Send, Trash2 } from "lucide-react";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { Botao, Cartao, Selo } from "@/components/ui";

type Vinculo = { chat_id: number; nome: string | null; username: string | null };

/**
 * Liga a conta ao bot do Telegram.
 *
 * O código nasce aqui, do lado em que a sessão já é confiável, e é ele que
 * atravessa a ponte. O caminho inverso — o bot pedir e-mail e senha — seria mais
 * curto e entregaria a senha da casa a uma conversa que fica gravada no
 * aparelho, nos servidores do Telegram e em qualquer backup do celular.
 */
export default function Telegram({
  usuario,
  vinculos: iniciais,
}: {
  usuario: string;
  vinculos: Vinculo[];
}) {
  const [vinculos, setVinculos] = useState(iniciais);
  const [codigo, setCodigo] = useState<string | null>(null);
  const [expira, setExpira] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function gerar() {
    setOcupado(true);
    setErro(null);
    const supabase = criarClienteNavegador();
    const { data, error } = await supabase.rpc("gerar_codigo_telegram");
    setOcupado(false);

    if (error || !data?.[0]) {
      setErro(error?.message ?? "não deu para gerar o código");
      return;
    }
    setCodigo(data[0].codigo);
    setExpira(data[0].expira_em);
  }

  async function desvincular(chatId: number) {
    setOcupado(true);
    const supabase = criarClienteNavegador();
    const { error } = await supabase.from("telegram_contas").delete().eq("chat_id", chatId);
    setOcupado(false);
    if (error) return setErro(error.message);
    setVinculos((v) => v.filter((x) => x.chat_id !== chatId));
  }

  async function copiar() {
    if (!codigo) return;
    try {
      await navigator.clipboard.writeText(`/vincular ${codigo}`);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // sem permissão: a pessoa seleciona à mão
    }
  }

  return (
    <Cartao className="space-y-4">
      <div className="flex items-start gap-3">
        <Send size={18} className="mt-0.5 shrink-0 text-[var(--acento)]" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium">Bot do Telegram</h3>
          <p className="mt-0.5 text-sm text-[var(--texto-fraco)]">
            Controle os aparelhos por mensagem, falando do jeito que você fala. Abra{" "}
            <a
              href="https://t.me/iot_home_project_bot"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--acento)] underline underline-offset-2"
            >
              @iot_home_project_bot
            </a>{" "}
            e mande o código abaixo.
          </p>
        </div>
      </div>

      {vinculos.length > 0 && (
        <div className="space-y-2">
          {vinculos.map((v) => (
            <div
              key={v.chat_id}
              className="flex items-center gap-3 rounded-lg bg-[var(--superficie-2)] px-3 py-2.5"
            >
              <Selo cor="aceso">vinculado</Selo>
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-medium">{v.nome ?? "conversa"}</p>
                {v.username && (
                  <p className="truncate text-xs text-[var(--texto-fraco)]">@{v.username}</p>
                )}
              </div>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void desvincular(v.chat_id)}
                title="Desvincular"
                className="rounded-lg p-2 text-[var(--texto-fraco)] transition-colors hover:text-[var(--perigo)] disabled:opacity-50"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {codigo ? (
        <div className="space-y-2 rounded-lg border border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_6%,transparent)] p-4">
          <p className="text-xs text-[var(--texto-fraco)]">Mande isto no bot:</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 select-all font-mono text-lg tracking-wider">
              /vincular {codigo}
            </code>
            <button
              type="button"
              onClick={copiar}
              title="Copiar"
              className="rounded-md p-2 text-[var(--texto-fraco)] transition-colors hover:text-[var(--texto)]"
            >
              {copiado ? <Check size={16} className="text-[var(--aceso)]" /> : <Copy size={16} />}
            </button>
          </div>
          {expira && (
            <p className="text-xs text-[var(--texto-fraco)]">
              Vale até {new Date(expira).toLocaleTimeString("pt-BR")}. Depois disso, gere
              outro — código de vida curta é o que impede alguém de reutilizar um print.
            </p>
          )}
        </div>
      ) : (
        <Botao variante="primario" onClick={gerar} disabled={ocupado}>
          <Send size={16} />
          {vinculos.length > 0 ? "Vincular outra conversa" : "Gerar código de vínculo"}
        </Botao>
      )}

      {erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {erro}
        </p>
      )}

      <p className="text-xs text-[var(--texto-fraco)]">
        Quem vincular controla os aparelhos de <b>{usuario}</b> sem senha nenhuma, a partir
        daquele celular. Desvincule aqui se perder o aparelho.
      </p>
    </Cartao>
  );
}
