"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  Check,
  ChevronDown,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  Package,
  Send,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  UserPlus,
  X,
} from "lucide-react";
import {
  criarConta,
  desfazerEnvio,
  enviarProjetos,
  type EstadoContas,
} from "@/app/(painel)/contas/acoes";
import { Botao, Cartao, Selo, TituloSecao, cn } from "@/components/ui";
import {
  CATALOGO,
  INTEGRACOES_DO_CATALOGO,
  PRODUTOS_DO_CATALOGO,
  acharMolde,
} from "@/lib/catalogo-projetos";

/** O que `listar_contas()` devolve. */
export type Conta = {
  id: string;
  email: string;
  nome: string | null;
  admin: boolean;
  criado_em: string;
  aparelhos: number;
  projetos: string[];
};

function BotaoEnviar({ rotulo, icone }: { rotulo: string; icone: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante="primario" disabled={pending}>
      {pending ? <Loader2 size={15} className="animate-spin" /> : icone}
      {pending ? "Enviando..." : rotulo}
    </Botao>
  );
}

function Recado({ estado }: { estado: EstadoContas }) {
  if (estado.erro)
    return (
      <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
        <TriangleAlert size={15} className="mt-0.5 shrink-0" />
        {estado.erro}
      </p>
    );
  if (estado.ok)
    return (
      <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
        <Check size={15} className="mt-0.5 shrink-0" />
        {estado.ok}
      </p>
    );
  return null;
}

export default function GerenciarContas({ contas }: { contas: Conta[] }) {
  const [criando, setCriando] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null);
  const [verSenha, setVerSenha] = useState(false);
  const [marcados, setMarcados] = useState<string[]>([]);

  const [estadoCriar, acaoCriar] = useActionState(criarConta, {});
  const [estadoEnviar, acaoEnviar] = useActionState(enviarProjetos, {});
  const [estadoDesfazer, acaoDesfazer] = useActionState(desfazerEnvio, {});

  function alternar(slug: string) {
    setMarcados((m) => (m.includes(slug) ? m.filter((x) => x !== slug) : [...m, slug]));
  }

  /** Projetos que esta conta ainda não tem. Oferecer o que ela já tem seria
   *  prometer um clique que a função do banco ignora em silêncio. */
  function disponiveis(conta: Conta) {
    return CATALOGO.filter((p) => !conta.projetos.includes(p.slug));
  }

  return (
    <div className="space-y-8">
      {/* ------------------------------------------------------- criar conta */}
      <section>
        <TituloSecao
          acao={
            <button
              type="button"
              onClick={() => setCriando((v) => !v)}
              className="flex items-center gap-1.5 text-xs text-[var(--acento)] underline underline-offset-4"
            >
              <UserPlus size={13} />
              {criando ? "cancelar" : "criar conta"}
            </button>
          }
        >
          {contas.length} {contas.length === 1 ? "conta cadastrada" : "contas cadastradas"}
        </TituloSecao>

        {criando && (
          <Cartao className="mb-4 space-y-4">
            <form action={acaoCriar} className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">E-mail</span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="off"
                  placeholder="pessoa@exemplo.com"
                  className="w-full rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] px-3 py-2 text-sm outline-none focus:border-[var(--acento)]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Nome</span>
                <input
                  name="nome"
                  autoComplete="off"
                  placeholder="opcional"
                  className="w-full rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] px-3 py-2 text-sm outline-none focus:border-[var(--acento)]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Senha</span>
                <span className="relative block">
                  <input
                    name="senha"
                    type={verSenha ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="mínimo 8 caracteres"
                    className="w-full rounded-lg border border-[var(--borda)] bg-[var(--superficie-2)] px-3 py-2 pr-10 text-sm outline-none focus:border-[var(--acento)]"
                  />
                  <button
                    type="button"
                    onClick={() => setVerSenha((v) => !v)}
                    aria-label={verSenha ? "Esconder a senha" : "Mostrar a senha"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--texto-fraco)] hover:text-[var(--texto)]"
                  >
                    {verSenha ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </span>
              </label>
              <div className="sm:col-span-3">
                <BotaoEnviar rotulo="Criar conta" icone={<UserPlus size={15} />} />
              </div>
            </form>
            <Recado estado={estadoCriar} />
            <p className="border-t border-[var(--borda)] pt-3 text-xs text-[var(--texto-fraco)]">
              A conta já nasce confirmada — quem cria é você, e mandar a pessoa procurar um
              e-mail de confirmação de uma conta que ela não pediu é atrito sem ganho nenhum.
              Passe a senha por um canal que não seja este painel.
            </p>
          </Cartao>
        )}

        {/* ------------------------------------------------------ as contas */}
        <div className="overflow-hidden rounded-xl border border-[var(--borda)]">
          {contas.map((c, i) => {
            const abertaAqui = aberta === c.id;
            return (
              <div key={c.id} className={i > 0 ? "border-t border-[var(--borda)]" : undefined}>
                <button
                  type="button"
                  onClick={() => {
                    setAberta(abertaAqui ? null : c.id);
                    setMarcados([]);
                  }}
                  aria-expanded={abertaAqui}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--superficie-2)]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--superficie-2)] text-sm font-medium">
                    {(c.nome ?? c.email).charAt(0).toUpperCase()}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {c.nome || c.email.split("@")[0]}
                      </span>
                      {c.admin && (
                        <Selo cor="aceso">
                          <ShieldCheck size={11} />
                          admin
                        </Selo>
                      )}
                    </span>
                    <span className="block truncate text-xs text-[var(--texto-fraco)]">
                      {c.email}
                    </span>
                  </span>

                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--texto-fraco)]">
                    <Cpu size={13} />
                    {c.aparelhos}
                  </span>
                  <ChevronDown
                    size={17}
                    className={cn(
                      "shrink-0 text-[var(--texto-fraco)] transition-transform",
                      abertaAqui && "rotate-180",
                    )}
                  />
                </button>

                {abertaAqui && (
                  <div className="space-y-5 border-t border-[var(--borda)] bg-[var(--superficie-2)] px-4 py-4">
                    {/* projetos que a conta já tem */}
                    <div>
                      <p className="mb-2 text-xs font-medium text-[var(--texto-fraco)]">
                        Projetos desta conta
                      </p>
                      {c.projetos.length === 0 ? (
                        <p className="text-sm text-[var(--texto-fraco)]">
                          Nenhum ainda. Marque abaixo e envie.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {c.projetos.map((slug) => (
                            <form key={slug} action={acaoDesfazer}>
                              <input type="hidden" name="conta" value={c.id} />
                              <input type="hidden" name="projeto" value={slug} />
                              <button
                                type="submit"
                                title="Remover, apagando o dispositivo"
                                className="group flex items-center gap-1.5 rounded-lg border border-[var(--borda)] bg-[var(--superficie)] px-2.5 py-1.5 text-xs transition-colors hover:border-[var(--perigo)]"
                              >
                                {acharMolde(slug)?.nome ?? slug}
                                <Trash2
                                  size={12}
                                  className="text-[var(--texto-fraco)] group-hover:text-[var(--perigo)]"
                                />
                              </button>
                            </form>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* enviar projetos novos */}
                    {disponiveis(c).length > 0 ? (
                      <form action={acaoEnviar} className="space-y-4">
                        <input type="hidden" name="conta" value={c.id} />
                        {marcados.map((slug) => (
                          <input key={slug} type="hidden" name="projeto" value={slug} />
                        ))}

                        {[
                          { titulo: "Produtos montados", itens: PRODUTOS_DO_CATALOGO },
                          { titulo: "Integrações", itens: INTEGRACOES_DO_CATALOGO },
                        ].map((grupo) => {
                          const itens = grupo.itens.filter((p) => !c.projetos.includes(p.slug));
                          if (itens.length === 0) return null;
                          return (
                            <div key={grupo.titulo}>
                              <p className="mb-2 text-xs font-medium text-[var(--texto-fraco)]">
                                {grupo.titulo}
                              </p>
                              <div className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
                                {itens.map((p) => {
                                  const marcado = marcados.includes(p.slug);
                                  return (
                                    <button
                                      key={p.slug}
                                      type="button"
                                      onClick={() => alternar(p.slug)}
                                      aria-pressed={marcado}
                                      className={cn(
                                        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors",
                                        marcado
                                          ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_10%,transparent)]"
                                          : "border-[var(--borda)] bg-[var(--superficie)] hover:border-[var(--texto-fraco)]",
                                      )}
                                    >
                                      <span
                                        className={cn(
                                          "mt-0.5 grid size-4 shrink-0 place-items-center rounded border",
                                          marcado
                                            ? "border-[var(--acento)] bg-[var(--acento)]"
                                            : "border-[var(--texto-fraco)]",
                                        )}
                                      >
                                        {marcado && (
                                          <Check size={11} className="text-[var(--fundo)]" />
                                        )}
                                      </span>
                                      <span className="min-w-0">
                                        <span className="block text-sm font-medium">
                                          {p.nome}
                                        </span>
                                        <span className="block text-[11px] text-[var(--texto-fraco)]">
                                          {p.resumo}
                                        </span>
                                        <span className="mt-1 block text-[10.5px] text-[var(--texto-fraco)]">
                                          GPIO {p.gpio_saida}
                                          {p.sinric ? ` · ${p.sinric}` : " · sem voz"}
                                          {p.carga === "rede_eletrica" && " · rede elétrica"}
                                        </span>
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        <div className="flex flex-wrap items-center gap-3">
                          <BotaoEnviar
                            rotulo={`Enviar ${marcados.length || ""}`.trim()}
                            icone={<Send size={15} />}
                          />
                          {marcados.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setMarcados([])}
                              className="flex items-center gap-1 text-xs text-[var(--texto-fraco)] underline underline-offset-4"
                            >
                              <X size={12} />
                              limpar
                            </button>
                          )}
                        </div>
                      </form>
                    ) : (
                      <p className="flex items-center gap-2 text-sm text-[var(--texto-fraco)]">
                        <Package size={14} />
                        Esta conta já tem os {CATALOGO.length} projetos.
                      </p>
                    )}

                    <Recado estado={estadoEnviar} />
                    <Recado estado={estadoDesfazer} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
