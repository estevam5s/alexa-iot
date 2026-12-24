-- ---------------------------------------------------------------------------
-- Configuração remota: a placa busca o que mudou, sem cabo.
--
-- Antes, alterar a rede Wi-Fi ou as credenciais no painel exigia gerar o
-- secrets.h, colar no arquivo e regravar por USB. Agora a placa pergunta ao
-- banco, junto da telemetria, e aplica sozinha.
--
-- Uma versão incremental evita reaplicar a mesma configuração toda vez: o
-- firmware guarda a última versão vista e só age quando o número muda.
-- ---------------------------------------------------------------------------

alter table public.devices
  add column if not exists config_versao int not null default 1;

comment on column public.devices.config_versao is
  'Sobe a cada mudança de configuração. O firmware compara com o que tem guardado.';

-- Qualquer alteração nos campos que o firmware usa incrementa a versão.
create or replace function public.marcar_config_mudou()
returns trigger
language plpgsql
as $$
begin
  if new.wifi_ssid          is distinct from old.wifi_ssid
  or new.wifi_senha         is distinct from old.wifi_senha
  or new.sinric_app_key     is distinct from old.sinric_app_key
  or new.sinric_app_secret  is distinct from old.sinric_app_secret
  or new.sinric_device_id   is distinct from old.sinric_device_id
  or new.mqtt_host          is distinct from old.mqtt_host
  or new.mqtt_porta         is distinct from old.mqtt_porta
  or new.mqtt_usuario       is distinct from old.mqtt_usuario
  or new.mqtt_senha         is distinct from old.mqtt_senha
  or new.mqtt_base          is distinct from old.mqtt_base
  or new.gpio_saida         is distinct from old.gpio_saida
  or new.rele_ativo_baixo   is distinct from old.rele_ativo_baixo
  or new.num_leds           is distinct from old.num_leds
  then
    new.config_versao := old.config_versao + 1;
  end if;
  return new;
end;
$$;

drop trigger if exists ao_mudar_config on public.devices;
create trigger ao_mudar_config
  before update on public.devices
  for each row execute function public.marcar_config_mudou();

-- ---------------------------------------------------------------------------
-- O que a placa lê.
--
-- Devolve a configuração inteira, incluindo as senhas: quem chama é o próprio
-- dispositivo, autenticado pelo device_token, e ele precisa delas para
-- conectar. Nenhum cliente do painel chama esta função.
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
    'num_leds', d.num_leds
  );
end;
$$;

grant execute on function public.buscar_config(text, int) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- A placa avisa o que conseguiu aplicar.
--
-- Sem isto o painel não teria como distinguir "mudei e a placa aplicou" de
-- "mudei e a placa nunca viu", que são situações bem diferentes.
-- ---------------------------------------------------------------------------

alter table public.devices
  add column if not exists config_aplicada int,
  add column if not exists config_aplicada_em timestamptz;

create or replace function public.confirmar_config(p_token text, p_versao int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.devices where device_token = p_token;
  if v_id is null then
    raise exception 'token invalido';
  end if;

  update public.devices
     set config_aplicada = p_versao,
         config_aplicada_em = now()
   where id = v_id;

  insert into public.events (device_id, tipo, mensagem, metadados)
  values (v_id, 'sistema',
          format('Configuração versão %s aplicada pelo dispositivo.', p_versao),
          jsonb_build_object('versao', p_versao));

  return true;
end;
$$;

grant execute on function public.confirmar_config(text, int) to anon, authenticated;

-- Quem já está no ar recebeu a configuração pelo secrets.h gravado à mão.
update public.devices set config_aplicada = config_versao where config_aplicada is null;
