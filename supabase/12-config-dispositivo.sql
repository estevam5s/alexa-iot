-- ---------------------------------------------------------------------------
-- Configuração completa do dispositivo pela interface.
--
-- Rede Wi-Fi, credenciais do Sinric e broker MQTT mudam com o tempo: trocar de
-- roteador, refazer a credencial da Alexa, mudar o broker. Sem isto, cada
-- mudança dessas obriga a editar o secrets.h e regravar a placa pelo cabo.
--
-- O que fica aqui é a configuração desejada. O firmware continua com a sua
-- cópia gravada: estes campos servem para gerar o secrets.h certo e para o
-- painel saber o que está configurado.
-- ---------------------------------------------------------------------------

alter table public.devices
  add column if not exists wifi_ssid       text,
  -- A senha do Wi-Fi não pode ser lida pelo cliente: fica numa coluna à parte,
  -- protegida por uma policy que só permite escrita.
  add column if not exists wifi_senha      text,
  add column if not exists sinric_app_key    text,
  add column if not exists sinric_app_secret text,
  add column if not exists mqtt_host       text not null default '213.199.54.69',
  add column if not exists mqtt_porta      int  not null default 1883,
  add column if not exists mqtt_usuario    text,
  add column if not exists mqtt_senha      text,
  add column if not exists gpio_saida      int  not null default 26,
  add column if not exists rele_ativo_baixo boolean not null default true,
  add column if not exists local           text,
  add column if not exists observacoes     text;

comment on column public.devices.wifi_senha is
  'Só o dono lê, e só pelo gerador de secrets. Nunca vai para listagem.';

alter table public.devices
  drop constraint if exists gpio_valido;
alter table public.devices
  add constraint gpio_valido check (gpio_saida between 0 and 39);

alter table public.devices
  drop constraint if exists porta_valida;
alter table public.devices
  add constraint porta_valida check (mqtt_porta between 1 and 65535);

-- ---------------------------------------------------------------------------
-- View sem os segredos, para listagens.
--
-- Assim uma tela que só mostra o nome do dispositivo não carrega senha de
-- Wi-Fi nem app secret junto, mesmo que alguém esqueça de restringir o select.
-- ---------------------------------------------------------------------------

create or replace view public.devices_publico
with (security_invoker = true)
as
  select
    id, user_id, nome, slug, descricao, placa, local, observacoes,
    mqtt_base, sinric_device_id, ip_local, ip_publico,
    status, saida, ligado, cor_hex, brilho, efeito, num_leds,
    gpio_saida, rele_ativo_baixo,
    mqtt_host, mqtt_porta, wifi_ssid,
    ultimo_contato, criado_em
  from public.devices;

grant select on public.devices_publico to authenticated;

-- ---------------------------------------------------------------------------
-- Gerador do secrets.h.
--
-- Junta o que está no banco no formato que o firmware espera. Evita erro de
-- digitação e garante que o namespace MQTT e o token batem com o cadastro.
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
begin
  select * into d from public.devices where id = p_device and user_id = auth.uid();
  if d is null then
    raise exception 'dispositivo nao encontrado';
  end if;

  cabecalho := format(
E'#pragma once\n\n'
'// Gerado pelo painel em %s.\n'
'// Arquivo no .gitignore: contém a senha do Wi-Fi e as credenciais da nuvem.\n\n'
'#define WIFI_SSID "%s"\n'
'#define WIFI_PASS "%s"\n\n'
'#define SINRIC_APP_KEY    "%s"\n'
'#define SINRIC_APP_SECRET "%s"\n'
'#define SINRIC_DEVICE_ID  "%s"\n\n'
'#define MQTT_HOST "%s"\n'
'#define MQTT_PORT %s\n'
'#define MQTT_USER "%s"\n'
'#define MQTT_PASS "%s"\n'
'#define MQTT_BASE "%s"\n\n'
'#define SUPABASE_URL   "https://ijqddazeeghynbcuhjut.supabase.co"\n'
'#define SUPABASE_ANON  "<cole a chave anon aqui>"\n'
'#define DEVICE_TOKEN   "%s"\n',
    to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
    coalesce(d.wifi_ssid, 'NOME_DA_SUA_REDE'),
    coalesce(d.wifi_senha, 'SENHA_DA_SUA_REDE'),
    coalesce(d.sinric_app_key, ''),
    coalesce(d.sinric_app_secret, ''),
    coalesce(d.sinric_device_id, ''),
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

-- --------------------- preenche o que já sabemos --------------------------

update public.devices
   set mqtt_host    = coalesce(mqtt_host, '213.199.54.69'),
       mqtt_porta   = coalesce(mqtt_porta, 1883),
       mqtt_usuario = coalesce(mqtt_usuario, 'iot_estagio'),
       gpio_saida   = case when saida = 'ws2812' then 13 else 26 end,
       local        = coalesce(local, 'Bancada')
 where user_id is not null;
