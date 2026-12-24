"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { AlertCircle, Camera, Check, Loader2, Trash2, User } from "lucide-react";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { salvarPerfil } from "./acoes";
import { Botao, Cartao } from "@/components/ui";

/** O bucket aceita 2 MB; barrar aqui evita subir para receber erro do outro lado. */
const LIMITE_BYTES = 2 * 1024 * 1024;
const TIPOS = ["image/jpeg", "image/png", "image/webp"];

/**
 * Nome e foto do usuário.
 *
 * A foto vai direto do navegador para o Storage, sem passar pelo servidor do
 * painel. É de propósito: uma imagem de 2 MB atravessando uma função serverless
 * gasta memória e tempo de execução para nada, já que o Storage sabe validar
 * dono, tamanho e tipo sozinho pelas policies. O servidor só grava a URL.
 *
 * O caminho é sempre `<uid>/avatar.<ext>`, e a policy do bucket compara essa
 * primeira pasta com o uid de quem está enviando — é o que impede alguém de
 * gravar por cima da foto de outro.
 */
export default function Perfil({
  id,
  nome: nomeInicial,
  email,
  avatarUrl,
}: {
  id: string;
  nome: string | null;
  email: string;
  avatarUrl: string | null;
}) {
  const [nome, setNome] = useState(nomeInicial ?? "");
  const [avatar, setAvatar] = useState(avatarUrl);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const entrada = useRef<HTMLInputElement>(null);

  async function enviarFoto(arquivo: File) {
    setErro(null);
    setOk(null);

    if (!TIPOS.includes(arquivo.type)) {
      setErro("A foto precisa ser JPEG, PNG ou WebP.");
      return;
    }
    if (arquivo.size > LIMITE_BYTES) {
      setErro(
        `A foto tem ${(arquivo.size / 1024 / 1024).toFixed(1)} MB e o limite é 2 MB.`,
      );
      return;
    }

    setEnviando(true);
    const supabase = criarClienteNavegador();
    const ext = arquivo.type === "image/png" ? "png" : arquivo.type === "image/webp" ? "webp" : "jpg";
    const caminho = `${id}/avatar.${ext}`;

    const { error } = await supabase.storage
      .from("avatares")
      .upload(caminho, arquivo, { upsert: true, contentType: arquivo.type });

    if (error) {
      setEnviando(false);
      setErro(`Não deu para enviar: ${error.message}`);
      return;
    }

    const { data } = supabase.storage.from("avatares").getPublicUrl(caminho);
    // O nome do arquivo não muda entre trocas, então o navegador serviria a
    // foto antiga do cache. A marca de tempo força ele a buscar de novo.
    const url = `${data.publicUrl}?v=${Date.now()}`;

    iniciar(async () => {
      const r = await salvarPerfil({ nome, avatar_url: url });
      setEnviando(false);
      if (r.erro) return setErro(r.erro);
      setAvatar(url);
      setOk("Foto atualizada.");
    });
  }

  function removerFoto() {
    setErro(null);
    iniciar(async () => {
      const r = await salvarPerfil({ nome, avatar_url: null });
      if (r.erro) return setErro(r.erro);
      setAvatar(null);
      setOk("Foto removida.");
    });
  }

  function salvarNome() {
    setErro(null);
    setOk(null);
    iniciar(async () => {
      const r = await salvarPerfil({ nome, avatar_url: avatar });
      if (r.erro) return setErro(r.erro);
      setOk("Perfil salvo.");
    });
  }

  const ocupado = enviando || salvando;

  return (
    <Cartao className="space-y-5">
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="grid size-20 place-items-center overflow-hidden rounded-full border border-[var(--borda)] bg-[var(--superficie-2)]">
            {avatar ? (
              <Image
                src={avatar}
                alt="Sua foto de perfil"
                width={80}
                height={80}
                unoptimized
                className="size-20 object-cover"
              />
            ) : (
              <User size={30} className="text-[var(--texto-fraco)]" strokeWidth={1.5} />
            )}
          </div>

          <button
            type="button"
            disabled={ocupado}
            onClick={() => entrada.current?.click()}
            className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full border border-[var(--borda)] bg-[var(--superficie)] transition-colors hover:border-[var(--acento)] disabled:opacity-50"
            title="Trocar a foto"
          >
            {enviando ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Camera size={14} />
            )}
          </button>

          <input
            ref={entrada}
            type="file"
            accept={TIPOS.join(",")}
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              // Limpa o valor para escolher o mesmo arquivo de novo disparar.
              e.target.value = "";
              if (f) void enviarFoto(f);
            }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{nome || "sem nome"}</p>
          <p className="truncate text-sm text-[var(--texto-fraco)]">{email}</p>
          {avatar && (
            <button
              type="button"
              disabled={ocupado}
              onClick={removerFoto}
              className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--texto-fraco)] transition-colors hover:text-[var(--perigo)] disabled:opacity-50"
            >
              <Trash2 size={12} />
              remover foto
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="perfil-nome">
          Nome
        </label>
        <div className="flex gap-2">
          <input
            id="perfil-nome"
            value={nome}
            maxLength={80}
            disabled={ocupado}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Como você quer ser chamado"
            className="min-w-0 flex-1 rounded-lg border border-[var(--borda)] bg-[var(--fundo)] px-3 py-2.5 text-[15px] disabled:opacity-50"
          />
          <Botao
            variante="primario"
            onClick={salvarNome}
            disabled={ocupado || nome === (nomeInicial ?? "")}
          >
            {salvando ? "Salvando..." : "Salvar"}
          </Botao>
        </div>
      </div>

      {erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {erro}
        </p>
      )}
      {ok && !erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
          <Check size={15} className="mt-0.5 shrink-0" />
          {ok}
        </p>
      )}

      <p className="text-xs text-[var(--texto-fraco)]">
        JPEG, PNG ou WebP, até 2 MB. A foto fica pública para quem tiver o endereço dela —
        é como o avatar aparece no painel sem uma ida ao servidor a cada carregamento.
      </p>
    </Cartao>
  );
}
