-- ---------------------------------------------------------------------------
-- 23 — o secrets.h passa a saber em que placa vai ser usado.
--
-- Até aqui o `gerar_secrets` montava sempre o mesmo arquivo, e estava certo
-- enquanto toda placa do projeto era um ESP32. Deixou de estar no dia em que a
-- cortina foi para um Arduino UNO R4 WiFi: o arquivo gerado pede
-- SINRIC_APP_KEY, SINRIC_APP_SECRET e SINRIC_DEVICE_ID de uma placa que não
-- roda a SinricPro (a biblioteca declara `architectures=esp8266,esp32,rp2040`).
--
-- Isso não é só campo sobrando. A regra do projeto é que segredo pedido à toa
-- acaba preenchido com o de outro aparelho — e a chave do Sinric é a mesma
-- para a conta inteira, então o palpite mais provável de quem preenche é
-- exatamente o errado.
--
-- ⚠️ A ASSINATURA NÃO MUDA, e isso é deliberado. `gerar_secrets(uuid)` continua
-- com um parâmetro só. O `08-corrige-sobrecarga.sql` existe porque uma migração
-- criou uma segunda versão de `buscar_config` com assinatura diferente: o
-- Postgres aceitou as duas, o PostgREST não soube qual chamar, e a telemetria
-- parou sem erro visível. Acrescentar `p_placa` aqui repetiria aquilo.
--
-- A mensagem de erro também é preservada ('dispositivo nao encontrado'): o
-- painel compara texto.
-- ---------------------------------------------------------------------------

create or replace function public.gerar_secrets(p_device uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  d record;
  cabecalho text;
  tem_sinric boolean;
begin
  select * into d from public.devices where id = p_device and user_id = auth.uid();
  if d is null then
    raise exception 'dispositivo nao encontrado';
  end if;

  -- Por texto, porque `placa` é texto livre e é a única coluna que diz qual é.
  -- Uma tabela de placas seria mais limpa e seria schema novo para resolver uma
  -- pergunta de duas linhas; quando houver a terceira arquitetura, vale.
  --
  -- O sentido do teste é este: a lista de quem TEM SinricPro é conhecida e
  -- curta (esp8266, esp32, rp2040). Então o padrão é "tem", e quem não tem se
  -- declara. Placa nova desconhecida cai no padrão e gera o arquivo completo —
  -- que é o erro barato, porque campo a mais o compilador ignora e campo a
  -- menos ele reclama.
  tem_sinric := coalesce(d.placa, '') not ilike '%R4%';

  cabecalho := format(
E'#pragma once\n\n'
'// Gerado pelo painel em %s, para: %s\n'
'// Arquivo no .gitignore: contém a senha do Wi-Fi e as credenciais da nuvem.\n\n'
'#define WIFI_SSID "%s"\n'
'#define WIFI_PASS "%s"\n\n',
    to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
    coalesce(d.placa, 'placa não informada'),
    coalesce(d.wifi_ssid, 'NOME_DA_SUA_REDE'),
    coalesce(d.wifi_senha, 'SENHA_DA_SUA_REDE')
  );

  if tem_sinric then
    cabecalho := cabecalho || format(
E'#define SINRIC_APP_KEY    "%s"\n'
'#define SINRIC_APP_SECRET "%s"\n'
'#define SINRIC_DEVICE_ID  "%s"\n\n',
      coalesce(d.sinric_app_key, ''),
      coalesce(d.sinric_app_secret, ''),
      coalesce(d.sinric_device_id, '')
    );
  else
    cabecalho := cabecalho ||
E'// Sem SINRIC_* e sem SENHA_OTA de propósito: esta placa não roda a SinricPro\n'
'// (a biblioteca suporta esp8266, esp32 e rp2040) nem o ArduinoOTA, que vem no\n'
'// core do ESP. Ela grava por cabo, e o comando continua vindo pelo MQTT — que\n'
'// é o caminho do painel e do aplicativo, igual em toda placa com rede.\n\n';
  end if;

  cabecalho := cabecalho || format(
E'#define MQTT_HOST "%s"\n'
'#define MQTT_PORT %s\n'
'#define MQTT_USER "%s"\n'
'#define MQTT_PASS "%s"\n'
'#define MQTT_BASE "%s"\n\n'
'#define SUPABASE_URL   "https://ijqddazeeghynbcuhjut.supabase.co"\n'
'#define SUPABASE_ANON  "<cole a chave anon aqui>"\n'
'#define DEVICE_TOKEN   "%s"\n',
    d.mqtt_host, d.mqtt_porta,
    coalesce(d.mqtt_usuario, ''),
    coalesce(d.mqtt_senha, ''),
    d.mqtt_base,
    d.device_token
  );

  if d.saida = 'ws2812' then
    cabecalho := cabecalho || format(
      E'\n#define NUM_LEDS  %s\n#define PINO_DADOS %s\n', d.num_leds, d.gpio_saida);
  else
    cabecalho := cabecalho || format(
      E'\n#define PINO_RELE %s\n#define RELE_ATIVO_EM_LOW %s\n',
      d.gpio_saida, case when d.rele_ativo_baixo then 'true' else 'false' end);
  end if;

  return cabecalho;
end;
$$;

grant execute on function public.gerar_secrets(uuid) to authenticated;
