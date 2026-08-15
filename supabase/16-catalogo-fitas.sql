-- ---------------------------------------------------------------------------
-- Fita de LED: qualquer uma, não só as duas que apareceram até agora.
--
-- `chip_fita` nasceu com dois valores no check, o que resolveu o problema do
-- dia mas transformou "comprei outra fita" em "mexer no banco". Agora a coluna
-- guarda o identificador do catálogo em `web/src/lib/fitas.ts`, e as três
-- características que mudam a fiação viram colunas próprias — o painel precisa
-- delas para desenhar, e o firmware para dimensionar.
--
-- Sem check de valores de propósito: o catálogo é da aplicação, e uma fita nova
-- não deve exigir migração. O que o banco garante é o que é numérico e o que
-- não pode ser negativo.
-- ---------------------------------------------------------------------------

alter table devices
  drop constraint if exists devices_chip_fita_check;

comment on column devices.chip_fita is
  'Identificador do catálogo de fitas da aplicação: ws2812b, ws2811, ws2815, sk6812, apa102, lpd8806 ou monocromatica.';

-- Quantos LEDs vêm em cada metro. Junto com o comprimento e os LEDs por pixel,
-- é o que dá a contagem real de pixels.
alter table devices
  add column if not exists leds_por_metro integer not null default 60
    check (leds_por_metro between 1 and 300);

alter table devices
  add column if not exists metros_fita numeric(5, 2) not null default 1
    check (metros_fita > 0 and metros_fita <= 50);

-- Fitas com relógio próprio (APA102, LPD8806) gastam um segundo GPIO.
alter table devices
  add column if not exists gpio_relogio integer
    check (gpio_relogio is null or (gpio_relogio between 0 and 39));

comment on column devices.leds_por_metro is 'Densidade impressa no anúncio: 30, 60, 96 ou 144.';
comment on column devices.metros_fita is 'Comprimento do rolo em metros.';
comment on column devices.gpio_relogio is 'Só para fitas com relógio separado do dado. Nulo nas demais.';

-- ---------------------------------------------------------------------------
-- A configuração remota ganha três campos.
--
-- A assinatura e o contrato de erro ficam exatamente como estavam: mesmo
-- `p_versao int default 0`, mesmo `raise exception` para token inválido, mesma
-- chave `mudou`. Mudar qualquer um dos três criaria uma sobrecarga ou quebraria
-- o firmware que já está gravado — foi assim que a telemetria caiu uma vez, e o
-- conserto virou o arquivo 08.
--
-- O que entra é o que a placa não tinha como saber sozinha: a densidade, o
-- comprimento e o segundo GPIO das fitas que têm relógio.
-- ---------------------------------------------------------------------------

create or replace function public.buscar_config(p_token text, p_versao int default 0)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d record;
begin
  select * into d from public.devices where device_token = p_token;
  if d is null then
    raise exception 'token invalido';
  end if;

  -- Nada mudou desde a última vez: resposta curta, para não trafegar senha à toa.
  if d.config_versao <= p_versao then
    return jsonb_build_object('versao', d.config_versao, 'mudou', false);
  end if;

  return jsonb_build_object(
    'versao', d.config_versao,
    'mudou', true,
    'wifi_ssid', d.wifi_ssid,
    'wifi_senha', d.wifi_senha,
    'sinric_app_key', d.sinric_app_key,
    'sinric_app_secret', d.sinric_app_secret,
    'sinric_device_id', d.sinric_device_id,
    'mqtt_host', d.mqtt_host,
    'mqtt_porta', d.mqtt_porta,
    'mqtt_usuario', d.mqtt_usuario,
    'mqtt_senha', d.mqtt_senha,
    'mqtt_base', d.mqtt_base,
    'gpio', d.gpio_saida,
    'rele_baixo', d.rele_ativo_baixo,
    'num_leds', d.num_leds,
    'gpio_relogio', d.gpio_relogio,
    'leds_por_metro', d.leds_por_metro,
    'metros_fita', d.metros_fita
  );
end;
$$;

grant execute on function public.buscar_config(text, int) to anon, authenticated;
