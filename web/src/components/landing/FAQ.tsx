'use client';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/landing/ui/accordion';

const faqs = [
  { q: 'Qual hardware é suportado?', a: 'ESP32 (core 2.0.17, preso de propósito) e Arduino UNO R4 WiFi — as duas com binário gerado aqui. O ESP8266 é atendido pela mesma biblioteca, mas o core não está instalado nesta máquina e por isso nunca foi compilado; a página de placas mostra esse selo separado. Arduino Uno, Nano, Mega e a R4 Minima não servem como aparelho: não têm rádio, e isso não é contornável por software.' },
  { q: 'O que muda de uma placa para outra?', a: 'Menos do que parece. Painel, aplicativo, broker e banco nunca souberam qual placa está do outro lado. Quem sabia era a biblioteca comum do firmware, e o que dependia da placa foi para um arquivo só: reiniciar, medir RAM, ler o MAC e abrir a conexão TLS. O que uma placa não faz — a voz direta do UNO R4, por exemplo — é limitação da biblioteca de terceiros, não do projeto, e está escrito antes de você comprar.' },
  { q: 'Preciso instalar algo nos meus dispositivos?', a: 'Não. Você pode conectar via MQTT com poucas linhas de código, ou gravar nosso agente open-source leve para descoberta automática de sensores e atuadores. Ambos os caminhos levam minutos.' },
  { q: 'Quão em tempo real é o dashboard?', a: 'A telemetria é transmitida via WebSockets com latência média ponta a ponta de 120ms. Mensagens MQTT são entregues com garantias de QoS e criptografia TLS opcional.' },
  { q: 'Meus dados estão seguros?', a: 'Sim. Todo o tráfego é criptografado em trânsito. Dispositivos autenticam com credenciais individuais. O acesso de usuários é controlado por permissões baseadas em papel e cada ação é registrada em logs de auditoria.' },
  { q: 'Posso exportar meus dados?', a: 'Com certeza. Cada ponto de dado está disponível via API REST e pode ser exportado como CSV ou JSON. Você é dono dos seus dados — nunca os bloqueamos.' },
  { q: 'O que acontece quando atingo o limite de dispositivos?', a: 'Você pode fazer upgrade do plano a qualquer momento. No plano Enterprise, não há limites de dispositivos. Avisaremos com antecedência antes de você atingir o limite.' },
  { q: 'Oferecem suporte para escolas e estudantes?', a: 'Sim. O plano Maker é grátis para sempre para até 3 dispositivos, e oferecemos planos Education com desconto para salas de aula. Fale com nossa equipe para detalhes.' },
];

export default function FAQ() {
  return (
    <section id="faq" className="section-padding">
      <div className="container-wide max-w-3xl">
        <div className="text-center" data-anime="reveal">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#00b4a6]">FAQ</span>
          <h2 className="text-display-lg mt-3 text-[#0a0a0f]">Perguntas frequentes</h2>
        </div>
        <div className="mt-12" data-anime="reveal">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border-b border-[#eff1f5]">
                <AccordionTrigger className="text-left text-[15.5px] font-medium text-[#0a0a0f] hover:no-underline py-5">{f.q}</AccordionTrigger>
                <AccordionContent className="text-[14px] leading-[1.6] text-[#4a5066] pb-5">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
