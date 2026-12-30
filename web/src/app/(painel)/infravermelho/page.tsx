import type { Metadata } from "next";
import ControleInfravermelho from "@/components/infravermelho";

export const metadata: Metadata = { title: "Infravermelho" };

// A página é só a moldura: quem busca é o componente, pelo `/api/infravermelho`.
// É assim de propósito, para o aplicativo de computador montar o mesmo
// componente sem App Router — ver `desktop/src/app.tsx`.
export default function PaginaInfravermelho() {
  return <ControleInfravermelho />;
}
