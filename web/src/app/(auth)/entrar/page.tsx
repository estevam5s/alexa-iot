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
      <h1 className="text-[28px] font-medium tracking-tight text-[#0a0a0f]">
        Bem-vindo de volta
      </h1>
      <p className="mt-2 text-[14px] text-[#6b7280]">
        Entre para controlar os seus aparelhos.
      </p>

      <FormEntrar proximo={proximo ?? "/painel"} />

      <p className="mt-6 text-center text-[13px] text-[#6b7280]">
        Ainda não tem conta?{" "}
        <Link
          href="/cadastrar"
          className="font-medium text-[#0a0a0f] transition-colors hover:text-[#00b4a6]"
        >
          Criar agora
        </Link>
      </p>
    </>
  );
}
