-- ---------------------------------------------------------------------------
-- Agendamentos e cenas.
--
-- Agendamento: ligar ou desligar em um horário, nos dias escolhidos.
-- Cena: um conjunto de cor, brilho e efeito com nome, aplicável em um toque.
--
-- Quem executa os agendamentos é o pg_cron do Supabase, chamando uma função
-- que insere em commands. O firmware não precisa saber de horário nenhum, e a
-- agenda continua valendo mesmo com o celular desligado.
-- ---------------------------------------------------------------------------

create table if not exists public.schedules (
  id          uuid primary key default gen_random_uuid(),
  device_id   uuid not null references public.devices(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  nome        text not null,
  acao        text not null check (acao in ('ligar', 'desligar')),
  -- Guardado em hora local de Brasília, que é como a pessoa pensa. A conversão
  -- para UTC acontece na hora de comparar.
  horario     time not null,
  -- Domingo = 0. Um agendamento sem dias nunca dispara.
  dias        int[] not null default '{0,1,2,3,4,5,6}',
  ativo       boolean not null default true,
  cor_hex     text,
  brilho      int check (brilho is null or brilho between 0 and 100),
  efeito      text references public.effects(slug),
  ultimo_disparo timestamptz,
  criado_em   timestamptz not null default now()
);

create index if not exists idx_schedules_device on public.schedules(device_id, ativo);

create table if not exists public.scenes (
  id         uuid primary key default gen_random_uuid(),
  device_id  uuid not null references public.devices(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  nome       text not null,
  icone      text not null default 'sparkles',
  ligado     boolean not null default true,
  cor_hex    text not null default '#FFB74D',
  brilho     int not null default 80 check (brilho between 0 and 100),
  efeito     text not null default 'solido' references public.effects(slug),
  ordem      int not null default 0,
  criado_em  timestamptz not null default now()
);

create index if not exists idx_scenes_device on public.scenes(device_id, ordem);

-- ------------------------------- RLS --------------------------------------

alter table public.schedules enable row level security;
alter table public.scenes    enable row level security;

drop policy if exists "agenda propria" on public.schedules;
create policy "agenda propria" on public.schedules
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "cenas proprias" on public.scenes;
create policy "cenas proprias" on public.scenes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- --------------------- execução dos agendamentos ---------------------------

alter table public.commands drop constraint if exists commands_origem_check;

create or replace function public.executar_agenda()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  agora timestamptz := now();
  hora_local time;
  dia_local int;
  n int := 0;
begin
  -- O horário guardado é de Brasília; comparar em UTC erraria por 3 horas.
  hora_local := (agora at time zone 'America/Sao_Paulo')::time;
  dia_local  := extract(dow from (agora at time zone 'America/Sao_Paulo'))::int;

  for r in
    select s.*
      from public.schedules s
     where s.ativo
       and dia_local = any(s.dias)
       -- Janela de um minuto: o cron roda a cada minuto, e sem a janela um
       -- atraso de segundos faria o agendamento ser pulado no dia.
       and s.horario <= hora_local
       and s.horario > (hora_local - interval '1 minute')
       -- E o disparo só vale uma vez por dia.
       and (s.ultimo_disparo is null
            or (s.ultimo_disparo at time zone 'America/Sao_Paulo')::date
                < (agora at time zone 'America/Sao_Paulo')::date)
  loop
    insert into public.commands (device_id, user_id, acao, origem, payload)
    values (
      r.device_id, r.user_id, r.acao, 'automacao',
      jsonb_strip_nulls(jsonb_build_object(
        'agendamento', r.nome,
        'cor', r.cor_hex,
        'brilho', r.brilho,
        'efeito', r.efeito
      ))
    );

    update public.devices
       set ligado  = (r.acao = 'ligar'),
           cor_hex = coalesce(r.cor_hex, cor_hex),
           brilho  = coalesce(r.brilho, brilho),
           efeito  = coalesce(r.efeito, efeito)
     where id = r.device_id;

    update public.schedules set ultimo_disparo = agora where id = r.id;

    insert into public.events (device_id, user_id, tipo, mensagem, metadados)
    values (r.device_id, r.user_id, 'automacao',
            format('Agendamento "%s" executou: %s.', r.nome, r.acao),
            jsonb_build_object('agendamento_id', r.id));

    n := n + 1;
  end loop;

  return n;
end;
$$;

grant execute on function public.executar_agenda() to authenticated, service_role;

-- ----------------------------- pg_cron -------------------------------------

create extension if not exists pg_cron with schema extensions;

do $$
begin
  perform cron.unschedule('executar-agenda-iot');
exception when others then
  null;  -- ainda não existia
end $$;

select cron.schedule(
  'executar-agenda-iot',
  '* * * * *',
  $$ select public.executar_agenda(); $$
);

-- --------------------------- realtime --------------------------------------

do $$
begin
  begin
    execute 'alter publication supabase_realtime add table public.schedules';
  exception when duplicate_object then null; end;
  begin
    execute 'alter publication supabase_realtime add table public.scenes';
  exception when duplicate_object then null; end;
end $$;
