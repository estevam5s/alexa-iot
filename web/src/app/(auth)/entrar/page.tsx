import Link from "next/link";
import type { Metadata } from "next";
import FormEntrar from "./form";

export const metadata: Metadata = { title: "Entrar" };

export default async function PaginaEntrar({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string }>;
}) {
  const { proximo } = await searchParams;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Entrar</h1>
      <p className="mt-1 mb-6 text-sm text-[var(--texto-fraco)]">
        Acesse o painel de controle dos seus dispositivos.
      </p>

      <FormEntrar proximo={proximo ?? "/painel"} />

      <p className="mt-6 text-center text-sm text-[var(--texto-fraco)]">
        Ainda não tem conta?{" "}
        <Link href="/cadastrar" className="font-medium text-[var(--texto)] underline underline-offset-4">
          Criar agora
        </Link>
      </p>
    </>
  );
}
