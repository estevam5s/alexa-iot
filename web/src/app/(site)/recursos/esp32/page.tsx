import { ContentPage } from '@/components/landing/ContentPage';

/**
 * Esta página dizia "conecte um ESP32 em menos de 10 minutos", com um passo a
 * passo para uma plataforma que não existe: instalar a biblioteca pelo Library
 * Manager, gerar credenciais, arrastar widgets. O caminho real é outro, é mais
 * curto de descrever e tem a vantagem de ser executável.
 */
export default function Page() {
  return (
    <ContentPage
      content={{
        title: 'Começar no ESP32',
        subtitle:
          'A placa dos três aparelhos que existem hoje. Do repositório clonado ao relé clicando, são quatro comandos.',
        badge: 'Firmware',
        sections: [
          {
            heading: 'O que você precisa',
            body:
              'Um ESP32 com conversor USB-serial (as placas de kit trazem CH340 ou CP2102), um cabo USB de dados — cabo só de carga não tem os fios de dados e a placa nem aparece na lista de portas — e o arduino-cli. O script de preparação instala o core e as bibliotecas já presos nas versões certas.',
          },
          {
            heading: 'Preparar',
            body:
              './scripts/setup.sh instala o core esp32:esp32 na 2.0.17 e as bibliotecas. As versões são presas de propósito, e o motivo está no cabeçalho do luz-rgb.ino: da FastLED 3.9 em diante a biblioteca decide se pode usar a RMT do ESP32 por uma macro que só nasceu no ESP-IDF 5. No core 2.0.17 ela não existe, e num #if macro que não existe vale zero — a FastLED conclui que a placa não tem RMT e cai num driver que gera os pulsos batendo o pino em software. A fita fica apagada e o firmware acha que escreveu.',
          },
          {
            heading: 'Credenciais',
            body:
              'Cada sketch tem um secrets.h ao lado, e um secrets.h.example para copiar. Os valores saem do painel, na página do dispositivo. O token que vai para a placa é o do aparelho, não a chave de serviço do banco: se este firmware for lido da flash por alguém, o que se perde é um aparelho, não a base inteira. Os secrets.h estão no .gitignore, e uma varredura roda antes de cada commit.',
          },
          {
            heading: 'Gravar e conferir',
            body:
              'A gravação é por um comando, e o passo seguinte é sempre o mesmo: ler o boot. O banner diz qual firmware está gravado, e a placa já esteve com o errado — nenhuma fiação do mundo funcionaria naquele caso.',
            bullets: [
              './scripts/gravar.sh rgb — fita endereçável, por cabo',
              './scripts/gravar.sh rgb ota 192.168.0.50 — pela rede, sem cabo, depois da primeira vez',
              'python3 scripts/boot.py — reseta a placa e mostra o boot com os tempos',
              'node scripts/testar-fita.mjs — vermelho, verde, azul, arco-íris e branco, sem abrir o painel',
            ],
          },
          {
            heading: 'Se a placa não for um ESP32',
            body:
              'O mesmo aparelho compila para o Arduino UNO R4 WiFi, com ./scripts/gravar.sh r4. O que muda entre as duas está num arquivo só, e a página de placas lista o que cada uma faz e o que não faz.',
          },
        ],
        cta: { text: 'Ver as placas suportadas', href: '/recursos/placas' },
      }}
    />
  );
}
