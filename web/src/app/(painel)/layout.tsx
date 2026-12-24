import Link from "next/link";
import { redirect } from "next/navigation";
import { Globe, LogOut } from "lucide-react";
import { criarClienteServidor } from "@/lib/supabase/server";
import {
  BarraLateral,
  MenuMobile,
  NavegacaoInferior,
  type AparelhoNaLateral,
} from "@/components/lateral";
import { MarcaComNome } from "@/components/marca";

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/entrar");

  const [{ data: perfil }, { data: dispositivos }, { data: admin }] = await Promise.all([
    supabase.from("profiles").select("nome, email, avatar_url").eq("id", user.id).single(),
    supabase
      .from("devices")
      .select("id, nome, slug, saida, status, ligado, local")
      .order("criado_em"),
    supabase.rpc("eh_admin"),
  ]);

  const nome = perfil?.nome ?? user.email?.split("@")[0] ?? "você";
  const email = perfil?.email ?? user.email ?? "";
  const avatar = perfil?.avatar_url ?? null;

  // A lateral recebe os aparelhos inteiros, e não só a contagem: "1 de 3
  // online" não diz QUAL está online, e foi exatamente essa a dúvida que
  // custou uma sessão inteira — a placa no cabo estava com o firmware da
  // cafeteira e nada na tela contava isso.
  const lista = (dispositivos ?? []) as AparelhoNaLateral[];

  return (
    <div className="flex min-h-dvh">
      <BarraLateral nome={nome} email={email} avatar={avatar} aparelhos={lista} admin={Boolean(admin)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Cabeçalho só aparece onde a lateral não cabe. */}
        <header className="sticky top-0 z-20 border-b border-[var(--borda)] bg-[color-mix(in_srgb,var(--fundo)_88%,transparent)] backdrop-blur lg:hidden">
          <div className="flex h-14 items-center gap-2 px-3">
            <MenuMobile nome={nome} email={email} avatar={avatar} aparelhos={lista} admin={Boolean(admin)} />

            <Link href="/painel" className="flex-1">
              <MarcaComNome tamanho={28} />
            </Link>

            <Link
              href="/"
              title="Voltar ao site"
              className="rounded-lg p-2 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
            >
              <Globe size={17} />
            </Link>
            <form action="/auth/sair" method="post">
              <button
                type="submit"
                title="Sair"
                className="rounded-lg p-2 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
              >
                <LogOut size={17} />
              </button>
            </form>
          </div>
        </header>

        <main className="w-full flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-10 lg:pb-10 lg:pt-8 2xl:px-14">
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>

      <NavegacaoInferior />
    </div>
  );
}
