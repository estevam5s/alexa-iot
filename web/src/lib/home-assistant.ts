import { topicos, type Dispositivo, type Efeito } from "@/lib/tipos";

/**
 * Anúncio do aparelho para o Home Assistant, pelo MQTT Discovery.
 *
 * O Home Assistant escuta `homeassistant/<tipo>/<id>/config` e monta a entidade
 * sozinho a partir do que encontra ali. A mensagem é retida, então ele descobre
 * o aparelho mesmo tendo sido ligado depois — e some com a entidade quando
 * publicamos uma mensagem vazia no mesmo lugar.
 *
 * O ponto que fez isso ser possível sem regravar a placa: o esquema padrão de
 * luz do Home Assistant aceita *templates* nos comandos. Em vez de exigir que o
 * firmware fale o formato dele, a gente ensina ele a falar o formato do
 * firmware. O esquema "json", que seria o caminho óbvio, não aceita template e
 * obrigaria a mexer no ESP32.
 *
 * O firmware aceita comando parcial — só as chaves presentes mudam —, e é
 * exatamente disso que o Home Assistant precisa, porque ele manda brilho e cor
 * em mensagens separadas.
 */

export type AnuncioHa = { topico: string; carga: string };

/**
 * Onde os anúncios são publicados.
 *
 * Volta a ser o padrão do Home Assistant. A primeira versão usava
 * `estagio/homeassistant` porque a ACL do broker só liberava `estagio/#` para a
 * credencial do painel — e o MQTT 3.1.1 **não avisa quem publica que foi
 * barrado**, então o anúncio sumia em silêncio.
 *
 * O que essa saída não previa: o Home Assistant da VPS já estava configurado e
 * escutando em `homeassistant/`, o padrão dele. Os dois lados ficaram corretos
 * e desencontrados, sem erro em lugar nenhum — o pior tipo de falha.
 *
 * A ACL do broker passou a permitir ESCRITA em `homeassistant/#` para o usuário
 * do servidor. Consertar do lado do broker, e não mudar o prefixo do Home
 * Assistant, foi de propósito: o prefixo dele é global, e mexer nele quebraria
 * qualquer outro aparelho que publique discovery no padrão.
 *
 * A variável continua existindo para quem rodar contra outro broker.
 */
export const PREFIXO_HA = process.env.MQTT_PREFIXO_HA || "homeassistant";

function identidade(d: Dispositivo) {
  return {
    identifiers: [`alexaiot_${d.id}`],
    name: d.nome,
    manufacturer: "AlexaIoT",
    model: d.placa ?? "ESP32",
    suggested_area: d.local ?? undefined,
  };
}

/**
 * O que anunciar para um aparelho.
 *
 * Fita endereçável vira `light` com cor, brilho e efeitos. Relé vira `switch`,
 * porque anunciar cor num aparelho que só liga e desliga faria o Home Assistant
 * mostrar controles que não obedecem — o mesmo tipo de mentira de interface que
 * este projeto passou o dia caçando.
 */
export function anunciosPara(d: Dispositivo, efeitos: Efeito[]): AnuncioHa[] {
  const t = topicos(d.mqtt_base);
  const uid = `alexaiot_${d.id}`;
  const disponibilidade = {
    availability_topic: t.presenca,
    payload_available: "online",
    payload_not_available: "offline",
  };

  const anuncios: AnuncioHa[] = [];

  if (d.saida === "ws2812") {
    anuncios.push({
      topico: `${PREFIXO_HA}/light/${uid}/config`,
      carga: JSON.stringify({
        // Nulo de propósito: o Home Assistant junta o nome do aparelho com o da
        // entidade, e mandar o mesmo nos dois produzia "Fita de LED Fita de
        // LED". Nulo significa "esta é A entidade do aparelho", e o nome fica
        // só o do aparelho — que é o que a pessoa cadastrou no painel.
        name: null,
        unique_id: uid,
        device: identidade(d),
        qos: 1,
        ...disponibilidade,

        // O firmware entende "ligar" e "desligar" em texto puro desde o
        // firmware do relé. É mais simples que JSON e já está lá.
        command_topic: t.comando,
        payload_on: "ligar",
        payload_off: "desligar",
        state_topic: t.estado,
        state_value_template: "{{ 'ON' if value_json.ligado else 'OFF' }}",

        // O painel trabalha em 0-100, não em 0-255. Sem esta escala o Home
        // Assistant mandaria 255 e a fita entenderia como 100 por saturação —
        // funcionaria por acidente, e o controle ficaria todo torto no meio.
        brightness_scale: 100,
        brightness_command_topic: t.comando,
        brightness_command_template: '{"brilho": {{ value }} }',
        brightness_state_topic: t.estado,
        brightness_value_template: "{{ value_json.brilho }}",

        rgb_command_topic: t.comando,
        rgb_command_template:
          '{"cor": "#{{ \'%02X\' % red }}{{ \'%02X\' % green }}{{ \'%02X\' % blue }}"}',
        rgb_state_topic: t.estado,
        // O firmware publica "#RRGGBB"; o Home Assistant quer "r,g,b".
        rgb_value_template:
          "{{ value_json.cor[1:3]|int(base=16) }},{{ value_json.cor[3:5]|int(base=16) }},{{ value_json.cor[5:7]|int(base=16) }}",

        effect_command_topic: t.comando,
        effect_command_template: '{"efeito": "{{ value }}"}',
        effect_state_topic: t.estado,
        effect_value_template: "{{ value_json.efeito }}",
        effect_list: efeitos.map((e) => e.slug),
      }),
    });
  } else {
    anuncios.push({
      topico: `${PREFIXO_HA}/switch/${uid}/config`,
      carga: JSON.stringify({
        // Ver a nota do light acima: nulo evita o nome duplicado.
        name: null,
        unique_id: uid,
        device: identidade(d),
        qos: 1,
        ...disponibilidade,
        command_topic: t.comando,
        payload_on: "ligar",
        payload_off: "desligar",
        state_topic: t.estado,
        state_on: "true",
        state_off: "false",
        value_template: "{{ value_json.ligado | lower }}",
      }),
    });
  }

  // A telemetria é retida e já traz tudo isto. Anunciar como sensor deixa o
  // histórico e os alertas do Home Assistant funcionarem sem nada a mais.
  const sensores: {
    sufixo: string;
    nome: string;
    campo: string;
    unidade?: string;
    classe?: string;
    categoria?: string;
  }[] = [
    {
      sufixo: "rssi",
      nome: "Sinal Wi-Fi",
      campo: "rssi",
      unidade: "dBm",
      classe: "signal_strength",
      categoria: "diagnostic",
    },
    {
      sufixo: "heap",
      nome: "Memória livre",
      campo: "heap",
      unidade: "B",
      classe: "data_size",
      categoria: "diagnostic",
    },
  ];

  for (const s of sensores) {
    anuncios.push({
      topico: `${PREFIXO_HA}/sensor/${uid}_${s.sufixo}/config`,
      carga: JSON.stringify({
        name: s.nome,
        unique_id: `${uid}_${s.sufixo}`,
        device: identidade(d),
        ...disponibilidade,
        state_topic: t.telemetria,
        value_template: `{{ value_json.${s.campo} }}`,
        unit_of_measurement: s.unidade,
        device_class: s.classe,
        entity_category: s.categoria,
        state_class: "measurement",
      }),
    });
  }

  return anuncios;
}

/**
 * As mesmas posições, com carga vazia.
 *
 * É assim que se apaga uma entidade no Home Assistant: mensagem vazia e retida
 * no tópico de configuração. Apagar a entidade pela interface dele não resolve,
 * porque o anúncio retido a traz de volta no próximo reinício.
 */
export function remocoesPara(d: Dispositivo, efeitos: Efeito[]): AnuncioHa[] {
  return anunciosPara(d, efeitos).map((a) => ({ topico: a.topico, carga: "" }));
}
