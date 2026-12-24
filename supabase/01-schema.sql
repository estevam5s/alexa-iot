-- ---------------------------------------------------------------------------
-- Projeto de estágio IoT: fita de LED controlada por ESP32
-- Schema completo: perfis, dispositivos, pinagem, comandos, telemetria e log.
--
-- Aplicar com:  ./scripts/supabase.sh aplicar
-- ---------------------------------------------------------------------------

-- ============================ tipos =======================================

do $$ begin
  create type public.status_dispositivo as enum ('online', 'offline', 'desconhecido');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.origem_comando as enum ('web', 'alexa', 'mqtt', 'api', 'automacao');
exception when duplicate_object then null; end $$;

-- ============================ perfis ======================================

create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  nome          text,
  email         text not null,
  avatar_url    text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

comment on table public.profiles is 'Dados públicos do usuário, espelhados de auth.users.';

-- Todo usuário novo ganha um perfil automaticamente.
create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, nome)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ============================ dispositivos ================================

create table if not exists public.devices (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  nome              text not null,
  slug              text not null,
  descricao         text,
  placa             text not null default 'ESP32 Freenove WROOM',

  -- Namespace dos tópicos MQTT. Ex: "estagio/a1b2c3" gera
  -- estagio/a1b2c3/comando, /estado, /telemetria, /online
  mqtt_base         text not null,

  -- Segredo que o firmware usa para gravar telemetria sem service_role.
  device_token      text not null default encode(gen_random_bytes(24), 'hex'),

  sinric_device_id  text,
  ip_local          text,
  ip_publico        text,
  status            public.status_dispositivo not null default 'desconhecido',
  ligado            boolean not null default false,
  ultimo_contato    timestamptz,
  criado_em         timestamptz not null default now(),

  unique (user_id, slug),
  unique (device_token)
);

create index if not exists idx_devices_user on public.devices(user_id);

comment on column public.devices.device_token is
  'Segredo do firmware. Usado nas funções RPC para gravar telemetria sem expor a service_role.';

-- ============================ pinagem =====================================

create table if not exists public.device_pins (
  id               uuid primary key default gen_random_uuid(),
  device_id        uuid not null references public.devices(id) on delete cascade,
  rotulo           text not null,       -- GPIO26, 5V, GND
  gpio             int,                 -- nulo em pinos de alimentação
  funcao           text not null,       -- o que esse pino faz
  componente       text,                -- para onde vai o fio
  pino_componente  text,                -- qual borne do componente
  cor_fio          text,
  tipo             text not null default 'sinal',  -- sinal | alimentacao | terra
  obrigatorio      boolean not null default true,
  observacao       text,
  ordem            int not null default 0
);

create index if not exists idx_pins_device on public.device_pins(device_id, ordem);

-- ============================ comandos ====================================

create table if not exists public.commands (
  id          uuid primary key default gen_random_uuid(),
  device_id   uuid not null references public.devices(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete set null,
  acao        text not null check (acao in ('ligar', 'desligar', 'alternar')),
  origem      public.origem_comando not null default 'web',
  payload     jsonb,
  aplicado    boolean not null default false,
  aplicado_em timestamptz,
  criado_em   timestamptz not null default now()
);

create index if not exists idx_commands_device on public.commands(device_id, criado_em desc);

-- ============================ telemetria ==================================

create table if not exists public.telemetry (
  id          bigserial primary key,
  device_id   uuid not null references public.devices(id) on delete cascade,
  ligado      boolean,
  rssi        int,
  heap_livre  int,
  uptime_ms   bigint,
  ip          text,
  criado_em   timestamptz not null default now()
);

create index if not exists idx_telemetry_device on public.telemetry(device_id, criado_em desc);

-- ============================ eventos =====================================

create table if not exists public.events (
  id         bigserial primary key,
  device_id  uuid references public.devices(id) on delete cascade,
  user_id    uuid references auth.users(id) on delete set null,
  tipo       text not null default 'sistema',  -- comando | conexao | erro | sistema
  mensagem   text not null,
  metadados  jsonb,
  criado_em  timestamptz not null default now()
);

create index if not exists idx_events_device on public.events(device_id, criado_em desc);
