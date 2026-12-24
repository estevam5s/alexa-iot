import { criarClienteServidor } from '@/lib/supabase/server';
import Navbar from '@/components/landing/Navbar';
import Hero from '@/components/landing/Hero';
import LogoWall from '@/components/landing/LogoWall';
import Benefits from '@/components/landing/Benefits';
import Features from '@/components/landing/Features';
import DashboardShowcase from '@/components/landing/DashboardShowcase';
import HowItWorks from '@/components/landing/HowItWorks';
import UseCases from '@/components/landing/UseCases';
import Integrations from '@/components/landing/Integrations';
import Placas from '@/components/landing/Placas';
import Stats from '@/components/landing/Stats';
import Testimonials from '@/components/landing/Testimonials';
import Pricing from '@/components/landing/Pricing';
import FAQ from '@/components/landing/FAQ';
import CTA from '@/components/landing/CTA';
import Footer from '@/components/landing/Footer';
import AnimeScrollProvider from '@/components/landing/AnimeScrollProvider';

// Sessão consultada aqui, no servidor: o cabeçalho já chega decidido, e não
// pisca "Entrar" antes de virar "Abrir o painel".
export default async function Home() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <Navbar logado={Boolean(user)} />
      <AnimeScrollProvider />
      <main>
        <Hero />
        <LogoWall />
        <Benefits />
        <Features />
        <DashboardShowcase />
        <HowItWorks />
        <UseCases />
        <Integrations />
        <Placas />
        <Stats />
        <Testimonials />
        <Pricing />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
