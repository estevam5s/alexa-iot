-- ---------------------------------------------------------------------------
-- Row Level Security: cada usuário só enxerga o que é dele.
-- ---------------------------------------------------------------------------

alter table public.profiles    enable row level security;
alter table public.devices     enable row level security;
alter table public.device_pins enable row level security;
alter table public.commands    enable row level security;
alter table public.telemetry   enable row level security;
alter table public.events      enable row level security;

-- ---------------------------- profiles ------------------------------------

drop policy if exists "perfil proprio: ler" on public.profiles;
create policy "perfil proprio: ler" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "perfil proprio: atualizar" on public.profiles;
create policy "perfil proprio: atualizar" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ---------------------------- devices -------------------------------------

drop policy if exists "dispositivos proprios: ler" on public.devices;
create policy "dispositivos proprios: ler" on public.devices
  for select using (auth.uid() = user_id);

drop policy if exists "dispositivos proprios: criar" on public.devices;
create policy "dispositivos proprios: criar" on public.devices
  for insert with check (auth.uid() = user_id);

drop policy if exists "dispositivos proprios: atualizar" on public.devices;
create policy "dispositivos proprios: atualizar" on public.devices
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "dispositivos proprios: apagar" on public.devices;
create policy "dispositivos proprios: apagar" on public.devices
  for delete using (auth.uid() = user_id);

-- ------------------------- tabelas filhas ---------------------------------
-- O acesso é herdado do dono do dispositivo.

create or replace function public.e_meu_dispositivo(alvo uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.devices d
    where d.id = alvo and d.user_id = auth.uid()
  );
$$;

drop policy if exists "pinagem: ler" on public.device_pins;
create policy "pinagem: ler" on public.device_pins
  for select using (public.e_meu_dispositivo(device_id));

drop policy if exists "pinagem: escrever" on public.device_pins;
create policy "pinagem: escrever" on public.device_pins
  for all using (public.e_meu_dispositivo(device_id))
  with check (public.e_meu_dispositivo(device_id));

drop policy if exists "comandos: ler" on public.commands;
create policy "comandos: ler" on public.commands
  for select using (public.e_meu_dispositivo(device_id));

drop policy if exists "comandos: criar" on public.commands;
create policy "comandos: criar" on public.commands
  for insert with check (public.e_meu_dispositivo(device_id) and auth.uid() = user_id);

drop policy if exists "telemetria: ler" on public.telemetry;
create policy "telemetria: ler" on public.telemetry
  for select using (public.e_meu_dispositivo(device_id));

drop policy if exists "eventos: ler" on public.events;
create policy "eventos: ler" on public.events
  for select using (public.e_meu_dispositivo(device_id));

-- ---------------------------------------------------------------------------
-- Escrita vinda do firmware.
--
-- O ESP32 não tem login e não pode carregar a service_role. Ele usa a anon key
-- mais o device_token, validado dentro de funções security definer. Assim o
-- pior caso de um token vazado é mexer em um dispositivo, não na base inteira.
-- ---------------------------------------------------------------------------

create or replace function public.registrar_telemetria(
  p_token      text,
  p_ligado     boolean default null,
  p_rssi       int     default null,
  p_heap_livre int     default null,
  p_uptime_ms  bigint  default null,
  p_ip         text    default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device_id uuid;
begin
  select id into v_device_id from public.devices where device_token = p_token;
  if v_device_id is null then
    raise exception 'token invalido';
  end if;

  insert into public.telemetry (device_id, ligado, rssi, heap_livre, uptime_ms, ip)
  values (v_device_id, p_ligado, p_rssi, p_heap_livre, p_uptime_ms, p_ip);

  update public.devices
     set ligado         = coalesce(p_ligado, ligado),
         ip_local       = coalesce(p_ip, ip_local),
         status         = 'online',
         ultimo_contato = now()
   where id = v_device_id;

  return v_device_id;
end;
$$;

create or replace function public.registrar_evento(
  p_token     text,
  p_tipo      text,
  p_mensagem  text,
  p_metadados jsonb default null
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device_id uuid;
  v_id bigint;
begin
  select id into v_device_id from public.devices where device_token = p_token;
  if v_device_id is null then
    raise exception 'token invalido';
  end if;

  insert into public.events (device_id, tipo, mensagem, metadados)
  values (v_device_id, p_tipo, p_mensagem, p_metadados)
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.registrar_telemetria(text, boolean, int, int, bigint, text) to anon, authenticated;
grant execute on function public.registrar_evento(text, text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Marca como offline quem sumiu. Chamada pelo app ao carregar o dashboard.
-- ---------------------------------------------------------------------------

create or replace function public.marcar_offline(p_minutos int default 3)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  update public.devices
     set status = 'offline'
   where status = 'online'
     and (ultimo_contato is null or ultimo_contato < now() - make_interval(mins => p_minutos));
  get diagnostics n = row_count;
  return n;
end;
$$;

grant execute on function public.marcar_offline(int) to authenticated;
