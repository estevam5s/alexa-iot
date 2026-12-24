'use client';

import { useEffect, useRef } from 'react';
import anime from 'animejs';
import { devoAnimar, prepararAnime } from '@/lib/anime-config';
import { GradientWave } from '@/components/landing/ui/gradient-wave';
import { ArrowRight, Play } from 'lucide-react';
import Image from 'next/image';
import { NUMEROS } from '@/lib/site';

// Vinham "99,99% de disponibilidade", "120ms de latência", "50K+ dispositivos"
// e "2,4M pontos/dia" — de um modelo de SaaS, num projeto de bancada. Estes
// são contados dos módulos gerados: ver lib/site.ts.

export default function Hero() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    prepararAnime();

    const root = rootRef.current;
    if (!root) return;

    // Sem condição de animar, o conteúdo simplesmente fica visível. Esconder
    // primeiro e contar com a animação para revelar é o que deixava a capa em
    // branco numa aba de segundo plano.
    if (!devoAnimar()) return;

    const targets = root.querySelectorAll('[data-hero-anim]');
    targets.forEach((el) => { (el as HTMLElement).style.opacity = '0'; });

    anime.timeline({ easing: 'cubicBezier(0.16, 1, 0.3, 1)' })
      .add({
        targets: root.querySelectorAll('[data-hero-anim="badge"]'),
        opacity: [0, 1],
        translateY: [-16, 0],
        duration: 700,
      })
      .add({
        targets: root.querySelectorAll('[data-hero-anim="title"]'),
        opacity: [0, 1],
        translateY: [40, 0],
        duration: 1000,
      }, '-=400')
      .add({
        targets: root.querySelectorAll('[data-hero-anim="subtitle"]'),
        opacity: [0, 1],
        translateY: [24, 0],
        duration: 800,
      }, '-=600')
      .add({
        targets: root.querySelectorAll('[data-hero-anim="cta"]'),
        opacity: [0, 1],
        translateY: [20, 0],
        duration: 700,
        delay: anime.stagger(100),
      }, '-=500')
      .add({
        targets: root.querySelectorAll('[data-hero-anim="stat"]'),
        opacity: [0, 1],
        translateY: [24, 0],
        duration: 700,
        delay: anime.stagger(80),
      }, '-=400')
      .add({
        targets: root.querySelectorAll('[data-hero-anim="dash"]'),
        opacity: [0, 1],
        translateY: [48, 0],
        scale: [0.94, 1],
        duration: 1100,
      }, '-=800');
  }, []);

  return (
    <section ref={rootRef} className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden pt-24 pb-16">
      {/* WebGL animated gradient background */}
      <GradientWave
        colors={['#00b4a6', '#ffffff', '#0066cc', '#ffffff', '#00b4a6', '#f0f7f5']}
        className="opacity-60"
        noiseSpeed={0.000008}
        deform={{ incline: 0.3, noiseAmp: 200, noiseFlow: 4 }}
      />

      {/* Main hero card — per heroe.md structure */}
      {/* `relative` não é enfeite: sem posicionamento o z-10 não vale nada,
          e o canvas do fundo, que é absolute, pinta por cima do texto. */}
      <div className="relative z-10 mt-20 mx-auto max-w-6xl w-full px-4">
        <div
          data-hero-anim="badge"
          className="flex justify-center mb-8"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#e4e7ed] bg-white/80 backdrop-blur-md shadow-sm">
            <span className="relative flex w-2 h-2">
              <span className="absolute inline-flex w-full h-full rounded-full bg-[#00b4a6] opacity-75 animate-ping" />
              <span className="relative inline-flex w-2 h-2 rounded-full bg-[#00b4a6]" />
            </span>
            <span className="text-[12.5px] font-medium text-[#4a5066]">
              ESP32 Freenove WROOM, na bancada
            </span>
          </div>
        </div>

        {/* Headline + subtitle row */}
        <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12 mb-10">
          <h1
            data-hero-anim="title"
            className="text-[clamp(2.5rem,7vw,5rem)] font-medium tracking-[-0.04em] leading-[1.05] text-center lg:text-left text-[#0a0a0f]"
          >
            Um ESP32, uma fita de LED e a Alexa
          </h1>
          <p
            data-hero-anim="subtitle"
            className="max-w-md text-[16px] md:text-[17px] leading-[1.55] text-[#4a5066] text-center lg:text-left"
          >
            Firmware, painel, aplicativo de celular e de computador no mesmo repositório.
            O comando sai do navegador, passa pelo broker e chega na placa — e a
            confirmação volta pela telemetria.
          </p>
        </div>

        {/* CTA row */}
        <div data-hero-anim="cta" className="flex flex-col sm:flex-row gap-3 justify-center mb-12">
          <a href="/entrar" className="btn-primary group">
            Entrar no painel
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </a>
          <a href="#showcase" className="btn-secondary group">
            <Play className="w-3.5 h-3.5 fill-current" />
            Ver os produtos
          </a>
        </div>

        {/*
          Antes daqui saía uma maquete desenhada à mão: uma estufa com doze
          dispositivos, sensor de CO2 e uma cafeteira ligada num "Mega 2560".
          Nada disso existe — a cafeteira é um ESP32 e a fita não mede
          temperatura.

          O que está aqui agora é a tela de verdade, capturada do painel em
          funcionamento — e desde 23/08/2026 em movimento: cinco telas reais,
          do controle da fita à telemetria e à maquete 3D da cortina. Vale mais
          que qualquer maquete justamente por não precisar ser inventada.

          GIF, e não vídeo, por três motivos concretos: toca sozinho sem
          `autoplay` (que o iOS bloqueia sem `muted` e `playsinline`), não
          carrega nenhum player, e o arquivo inteiro tem 586 KB — menos que
          muitas fotos de hero. O custo é a paleta de 64 cores, que num painel
          escuro quase não se nota.

          `unoptimized` não é preguiça: o otimizador do Next serve GIF como
          imagem estática por padrão, e a animação simplesmente sumiria.
        */}
        <div data-hero-anim="dash" className="relative">
          <div className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_24px_80px_rgba(10,10,15,0.14)]">
            <Image
              src="/painel-real.gif"
              alt="O painel do AlexaIoT em uso: controle da fita de LED com cor e efeitos, os tópicos MQTT, os gráficos de sinal e memória, o mapa de uso por hora e a maquete 3D da ligação da cortina"
              width={760}
              height={412}
              priority
              unoptimized
              className="block h-auto w-full"
            />
          </div>
        </div>

        {/* Stats row */}
        <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8">
          {NUMEROS.map((s) => (
            <div key={s.rotulo} data-hero-anim="stat" className="text-center">
              <div className="text-[clamp(1.75rem,4vw,2.5rem)] font-medium tracking-tight text-[#0a0a0f]">
                {s.valor}
              </div>
              <div className="mt-1 text-[12px] text-[#6b7280] font-medium">
                {s.rotulo}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================ DASHBOARD MOCKUP ============================================================ */




