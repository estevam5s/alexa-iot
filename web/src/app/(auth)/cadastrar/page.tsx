import Link from "next/link";
import type { Metadata } from "next";
import FormCadastrar from "./form";

export const metadata: Metadata = { title: "Criar conta" };

export default function PaginaCadastrar() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Criar conta</h1>
      <p className="mt-1 mb-6 text-sm text-[var(--texto-fraco)]">
        Leva menos de um minuto. Depois é só parear o ESP32.
      </p>

      <FormCadastrar />

      <p className="mt-6 text-center text-sm text-[var(--texto-fraco)]">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-medium text-[var(--texto)] underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </>
  );
}
