-- ---------------------------------------------------------------------------
-- Varredura de redes Wi-Fi feita pela própria placa.
--
-- QUEM VARRE, E POR QUÊ IMPORTA
--
-- A lista tem que vir do ESP32, nunca do navegador. O computador está na mesa e
-- a placa está atrás do móvel, dentro de uma caixa impressa, do outro lado da
-- parede: elas enxergam redes diferentes e com sinais diferentes. Uma lista
-- montada no navegador ofereceria redes que a placa não alcança, e o erro só
-- apareceria depois — com a placa fora do ar, que é o pior momento possível.
--
-- O CAMINHO
--
--   painel pede  ->  MQTT {"acao":"escanear"}  ->  placa varre (assíncrono)
--   placa termina  ->  registrar_redes()  ->  painel lê e desenha
--
-- O pedido vai por MQTT porque chega em milissegundos; a resposta volta pelo
-- banco porque é ali que o painel lê. O `buscar_config` seria caminho de volta
-- mais simples, mas ele só roda de minuto em minuto — e um minuto entre clicar
-- e ver a lista não é "tempo real" para ninguém.
--
-- POR QUE NÃO REALTIME
--
-- Porque ele não entrega neste projeto. O painel assina `devices` e `telemetry`
-- desde sempre, as linhas entram, e o canal não avisa — está no AGENTS.md, §10.
-- Quem lê aqui é a mesma consulta repetida que o `estado-ao-vivo.ts` já usa.
-- ---------------------------------------------------------------------------

-- Uma linha por rede vista na última varredura. Some e volta a cada varredura
-- nova: histórico de rede Wi-Fi não serve para nada e só cresceria sem limite.
create table if not exists public.wifi_redes (
  id         bigserial primary key,
  device_id  uuid not null references public.devices(id) on delete cascade,
  ssid       text not null,
  -- Em dBm, sempre negativo. -30 é excelente, -90 é inútil.
  rssi       int  not null,
  canal      int,
  -- 'aberta', 'wep', 'wpa', 'wpa2', 'wpa3', 'wpa2-empresarial', 'desconhecida'
  seguranca  text not null default 'desconhecida',
  criado_em  timestamptz not null default now()
);

create index if not exists idx_wifi_redes_device on public.wifi_redes(device_id, rssi desc);

alter table public.devices
  add column if not exists wifi_pedido_em    timestamptz,
  add column if not exists wifi_escaneado_em timestamptz;

alter table public.wifi_redes enable row level security;

drop policy if exists "redes dos meus aparelhos" on public.wifi_redes;
create policy "redes dos meus aparelhos" on public.wifi_redes
  for select using (
    exists (select 1 from public.devices d
             where d.id = wifi_redes.device_id and d.user_id = auth.uid())
  );

-- --------------------------- a placa registra ------------------------------

/**
 * Guarda o resultado de uma varredura.
 *
 * Assinatura FIXA, com a lista num jsonb — a mesma escolha da
 * `registrar_telemetria_extra`, e pelo mesmo motivo: o PostgREST resolve função
 * pelo conjunto exato de nomes, e uma lista de tamanho variável não cabe em
 * parâmetros nomeados.
 *
 * Formato esperado de p_redes:
 *   [{"ssid":"Casa","rssi":-52,"canal":6,"seguranca":"wpa2"}, ...]
 */
create or replace function public.registrar_redes(p_token text, p_redes jsonb)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device_id uuid;
  v_quantas   int;
begin
  select id into v_device_id from public.devices where device_token = p_token;
  -- Mesma frase da telemetria: o firmware compara este texto.
  if v_device_id is null then
    raise exception 'token invalido';
  end if;

  -- Apaga e insere na mesma transação: a lista nunca fica meio velha e meio
  -- nova, que é o estado em que o painel mostraria uma rede que sumiu.
  delete from public.wifi_redes where device_id = v_device_id;

  insert into public.wifi_redes (device_id, ssid, rssi, canal, seguranca)
  select v_device_id,
         r->>'ssid',
         coalesce((r->>'rssi')::int, -100),
         (r->>'canal')::int,
         coalesce(r->>'seguranca', 'desconhecida')
    from jsonb_array_elements(coalesce(p_redes, '[]'::jsonb)) r
   -- Rede sem nome é rede oculta: existe, mas não dá para escolher clicando.
   where coalesce(r->>'ssid', '') <> '';

  get diagnostics v_quantas = row_count;

  update public.devices
     set wifi_escaneado_em = now(),
         status = 'online',
         ultimo_contato = now()
   where id = v_device_id;

  return v_quantas;
end;
$$;

grant execute on function public.registrar_redes(text, jsonb) to anon, authenticated;

-- --------------------------- o painel pede ---------------------------------

/**
 * Marca que uma varredura foi pedida agora.
 *
 * O painel compara `wifi_escaneado_em` com `wifi_pedido_em` para saber se a
 * lista que ele tem é resposta a este pedido ou sobra do anterior. Sem essa
 * comparação, clicar em "procurar" mostraria na hora a lista velha e pareceria
 * instantâneo — e estaria errado.
 */
create or replace function public.pedir_varredura(p_device_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_agora timestamptz := now();
begin
  if not exists (
    select 1 from public.devices
     where id = p_device_id and user_id = auth.uid()
  ) then
    raise exception 'aparelho nao encontrado';
  end if;

  update public.devices set wifi_pedido_em = v_agora where id = p_device_id;
  return v_agora;
end;
$$;

grant execute on function public.pedir_varredura(uuid) to authenticated;

-- ------------------------- trocar a rede escolhida -------------------------

/**
 * Grava a rede escolhida e faz a placa buscar a configuração.
 *
 * Existe em vez de um UPDATE direto do painel por causa da ordem: o gatilho
 * `marcar_config_mudou` sobe o `config_versao` ao ver `wifi_ssid` mudar, e é
 * ele que faz a placa perceber que há coisa nova. Passando por aqui, os dois
 * campos entram juntos e a versão sobe uma vez só.
 *
 * A senha vazia é aceita de propósito: rede aberta existe. O que NÃO se aceita
 * é ssid vazio — isso apagaria a rede da placa e a deixaria sem caminho de
 * volta.
 */
create or replace function public.trocar_wifi(
  p_device_id uuid,
  p_ssid      text,
  p_senha     text default ''
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_versao int;
begin
  if coalesce(trim(p_ssid), '') = '' then
    raise exception 'ssid vazio';
  end if;

  if not exists (
    select 1 from public.devices
     where id = p_device_id and user_id = auth.uid()
  ) then
    raise exception 'aparelho nao encontrado';
  end if;

  update public.devices
     set wifi_ssid = p_ssid,
         wifi_senha = coalesce(p_senha, '')
   where id = p_device_id
  returning config_versao into v_versao;

  return v_versao;
end;
$$;

grant execute on function public.trocar_wifi(uuid, text, text) to authenticated;

-- --------------------------- a mesma checagem ------------------------------
-- A 08 aprendeu a conferir em vez de confiar: duas funções com o mesmo nome e
-- assinaturas diferentes deixam o PostgREST sem saber qual chamar, e o erro
-- aparece meses depois, em silêncio.

do $$
declare n int;
begin
  select count(*) into n
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public'
     and p.proname in ('registrar_redes', 'pedir_varredura', 'trocar_wifi');
  if n <> 3 then
    raise exception 'esperava 3 funcoes novas, encontrei %', n;
  end if;
end $$;
