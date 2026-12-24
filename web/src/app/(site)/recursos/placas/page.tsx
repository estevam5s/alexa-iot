import { ContentPage } from '@/components/landing/ContentPage';
import { COMO_ACRESCENTAR, PLATAFORMAS, ROTULO_SUPORTE } from '@/lib/plataformas';

/**
 * A página que responde "serve na minha placa?".
 *
 * O texto das seções é escrito à mão, mas a lista de placas é montada a partir
 * de `lib/plataformas` — o mesmo módulo que o painel lê. Uma placa que entrar
 * no catálogo aparece aqui sem ninguém lembrar desta página, e uma que ainda
 * não foi compilada aparece com o selo dizendo isso.
 */
export default function Page() {
  return (
    <ContentPage
      content={{
        title: 'Placas suportadas',
        subtitle:
          'O firmware compila para ESP32 e para o Renesas do Arduino UNO R4 WiFi. O que cada placa deixa de fazer está escrito aqui, e não descoberto depois.',
        badge: 'Hardware',
        sections: [
          {
            heading: 'O estado de cada uma',
            body:
              'Este projeto separa "compila" de "funciona" em selo visual, e a mesma régua vale para placa. "Em produção" quer dizer que existe um aparelho ligado nela agora. "Gravada" quer dizer que o binário sobe e a placa roda, sem que ninguém tenha deixado um aparelho de pé por um dia. "Prevista" quer dizer que a camada de compatibilidade cobre e ninguém compilou.',
            bullets: PLATAFORMAS.map(
              (p) => `${p.nome} — ${ROTULO_SUPORTE[p.suporte]}. ${p.situacao}`,
            ),
          },
          {
            heading: 'O que não é contornável por software',
            body:
              'Arduino Uno, Nano, Mega e a UNO R4 Minima não têm rádio. Não é caso de escrever mais código: sem rede não há como falar com o broker, e o broker é como o painel chega ao aparelho. O caminho para essas placas é serem o sensor, ligadas por serial a uma placa que tem rede. No UNO R4 WiFi, dois recursos faltam pelo mesmo tipo de motivo: a SinricPro, que leva a voz direto ao firmware, declara suportar esp8266, esp32 e rp2040; e a gravação pela rede é o ArduinoOTA, que vem no core do ESP. Nas duas, o que falta é da biblioteca de terceiros.',
          },
          {
            heading: 'Acrescentar uma placa',
            body:
              'O que dependia da placa vivia espalhado pela biblioteca comum do firmware: reiniciar, medir a RAM livre, ler o MAC, abrir a conexão TLS. Isso foi para um arquivo só. O teste de que a separação está certa é este: se você precisar abrir a AlexaIotBase.h para acrescentar uma placa, a separação está errada.',
            bullets: COMO_ACRESCENTAR.map((c) => `${c.passo} — ${c.detalhe}`),
          },
        ],
        cta: { text: 'Ver o painel', href: '/entrar' },
      }}
    />
  );
}
