import { ContentPage } from '@/components/landing/ContentPage';

/**
 * Esta página dizia "SDK oficial... compatível com Uno, Mega, Nano, ESP32,
 * ESP8266 e ESP32-S3", "conexão automática ao broker, reconexão com backoff,
 * buffer de telemetria offline" e "mais de 30 exemplos incluídos".
 *
 * Nada disso existia. Não há SDK publicado no Library Manager, não há buffer
 * offline, os exemplos são os sketches do repositório, e três das placas
 * listadas não têm rádio. O que existe é uma biblioteca header-only dentro do
 * repositório, e ela é mais interessante do que a ficção era.
 */
export default function Page() {
  return (
    <ContentPage
      content={{
        title: 'AlexaIotBase',
        subtitle:
          'A biblioteca que os sketches compartilham: Wi-Fi com reconexão, MQTT com last will, telemetria no Supabase — e, desde agosto de 2026, sem saber em que placa está rodando.',
        badge: 'Firmware',
        sections: [
          {
            heading: 'Onde ela mora',
            body:
              'Em firmware/integracoes/biblioteca/AlexaIotBase, dentro do repositório. Não está no Library Manager do Arduino IDE, e é header-only de propósito: assim ela enxerga o secrets.h do sketch, que é justamente o arquivo que não pode ser versionado. O caminho dela entra no arduino-cli pelo --libraries, e os scripts de gravação já fazem isso.',
          },
          {
            heading: 'O contrato',
            body:
              'Cada sketch implementa duas funções e ganha o resto de graça. aoReceberComando recebe o que chegou pelo MQTT; camposDeTelemetria devolve o que aquele aparelho mede. O ciclo é baseIniciar no setup e baseAtualizar no loop. Um aparelho novo costuma caber em quarenta linhas.',
            bullets: [
              'Wi-Fi com reconexão, e reinício depois de trinta segundos sem conseguir — o aparelho fica atrás de um móvel, e quem reinicia lá é a tomada.',
              'MQTT com last will retido: se a placa cair sem se despedir, quem publica "offline" é o próprio broker.',
              'Telemetria pela função registrar_telemetria_extra, de assinatura fixa, com o que varia num jsonb. Aparelho novo não muda assinatura nenhuma.',
              'Gravação pela rede nas placas que a têm, e uma função que não faz nada nas que não têm — o ciclo é o mesmo em todas.',
            ],
          },
          {
            heading: 'Como ela deixou de ser só de ESP32',
            body:
              'Metade dela nunca foi sobre a placa. A outra metade era chamada direta da API da Espressif no meio da lógica: ESP.restart(), ESP.getFreeHeap(), WiFi.macAddress() devolvendo String, Serial.printf, HTTPClient. Isso foi para um placas.h ao lado, que é a lista dessas chamadas e só delas. O primeiro Arduino UNO R4 WiFi entrou como um bloco de dez linhas nesse arquivo — e o Renesas RA4M1 não tem printf no Serial nem heap medível pela API do ESP, o que era exatamente o que precisava aparecer.',
          },
          {
            heading: 'Arduino sem rede',
            body:
              'Uno, Nano e Mega não rodam esta biblioteca, e não por falta de camada de compatibilidade: eles não têm rádio. Dois kilobytes de RAM e nenhum Wi-Fi. O caminho para eles é lerem o sensor e mandarem por serial para uma placa com rede — e os sketches que fazem sentido nessa forma explicam como no próprio cabeçalho.',
          },
        ],
        cta: { text: 'Ver as placas suportadas', href: '/recursos/placas' },
      }}
    />
  );
}
