import Link from "next/link";
import type { Metadata } from "next";
import FormCadastrar from "./form";

export const metadata: Metadata = { title: "Criar conta" };

export default function PaginaCadastrar() {
  return (
    <>
      <h1 className="text-[28px] font-medium tracking-tight text-[#0a0a0f]">Criar conta</h1>
      <p className="mt-2 text-[14px] text-[#6b7280]">
        Leva menos de um minuto. Depois é só parear o ESP32.
      </p>

      <FormCadastrar />

      <p className="mt-6 text-center text-[13px] text-[#6b7280]">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-medium text-[#0a0a0f] transition-colors hover:text-[#00b4a6]">
          Entrar
        </Link>
      </p>
    </>
  );
}
