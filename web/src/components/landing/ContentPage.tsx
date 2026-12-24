import { criarClienteServidor } from '@/lib/supabase/server';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export interface ContentSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface PageContent {
  title: string;
  subtitle: string;
  badge: string;
  sections: ContentSection[];
  cta?: { text: string; href: string };
}

/**
 * Deixou de ser componente de cliente: ele não usa estado, efeito nem
 * evento — o `'use client'` era herança do projeto de origem. Como Server
 * Component ele consulta a sessão sozinho, e as 28 páginas institucionais
 * ganham o cabeçalho certo sem precisar passar nada.
 */
export async function ContentPage({ content }: { content: PageContent }) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <Navbar logado={Boolean(user)} />
      <div className="pt-32 pb-20 bg-white min-h-screen">
        <div className="container-wide">
          <div className="max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#e4e7ed] bg-white text-[12.5px] font-medium text-[#4a5066] mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00b4a6] animate-pulse-dot" />
              {content.badge}
            </div>
            <h1 className="text-[clamp(2rem,5vw,3.5rem)] font-medium tracking-[-0.03em] leading-[1.1] text-[#0a0a0f]">
              {content.title}
            </h1>
            <p className="mt-4 text-[17px] leading-[1.6] text-[#4a5066] max-w-2xl">
              {content.subtitle}
            </p>

            <div className="mt-12 space-y-12">
              {content.sections.map((section, i) => (
                <div key={i}>
                  <h2 className="text-[22px] font-medium tracking-tight text-[#0a0a0f] mb-3">{section.heading}</h2>
                  <p className="text-[15px] leading-[1.7] text-[#4a5066]">{section.body}</p>
                  {section.bullets && (
                    <ul className="mt-4 space-y-2">
                      {section.bullets.map((b, j) => (
                        <li key={j} className="flex items-start gap-2 text-[14px] text-[#4a5066]">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#00b4a6] shrink-0" />
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {content.cta && (
              <div className="mt-16 rounded-2xl bg-[#0a0a0f] p-8 text-center">
                <h3 className="text-[22px] font-medium text-white mb-2">Pronto para começar?</h3>
                {/* Dizia "junte-se a milhares de engenheiros que já usam a
                    plataforma", em 28 páginas de uma vez. É um projeto de
                    estágio com três aparelhos numa bancada. */}
                <p className="text-white/60 text-[14px] mb-6">
                  O painel, o firmware e as migrações estão no mesmo repositório. Entre e veja os
                  aparelhos que existem.
                </p>
                <Link href={content.cta.href} className="btn-primary inline-flex">
                  {content.cta.text}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
