-- ---------------------------------------------------------------------------
-- 17. Foto de perfil e a manutenção automática do banco.
--
-- Duas coisas que crescem sozinhas e ninguém lembra de podar: as fotos que o
-- usuário sobe, e as linhas que a placa escreve. Uma telemetria por minuto por
-- aparelho dá 43 mil linhas por mês; em um ano o gráfico de sinal do painel
-- passa a varrer meio milhão de linhas para desenhar as últimas 120.
--
-- Aplicar em ordem, depois da 16.
-- ---------------------------------------------------------------------------

-- ========================== foto de perfil =================================
--
-- O bucket é público na leitura de propósito: avatar aparece no canto da tela a
-- cada carregamento, e assinar URL a cada vez custaria uma ida ao servidor para
-- esconder uma imagem que o próprio dono escolheu exibir. A escrita é que é
-- fechada, e por dono.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatares',
  'avatares',
  true,
  2097152,  -- 2 MB: foto de perfil que passa disso é foto não redimensionada
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
   set public             = excluded.public,
       file_size_limit    = excluded.file_size_limit,
       allowed_mime_types = excluded.allowed_mime_types;

-- O caminho de cada arquivo começa com o uuid do dono: "<uid>/avatar.jpg". É
-- isso que a policy compara, e é o que impede alguém de gravar por cima da foto
-- de outro. Sem a pasta por dono, um bucket com escrita autenticada é um bucket
-- com escrita de qualquer um.

drop policy if exists "avatar: ler" on storage.objects;
create policy "avatar: ler" on storage.objects
  for select using (bucket_id = 'avatares');

drop policy if exists "avatar: enviar o proprio" on storage.objects;
create policy "avatar: enviar o proprio" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatar: trocar o proprio" on storage.objects;
create policy "avatar: trocar o proprio" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatar: apagar o proprio" on storage.objects;
create policy "avatar: apagar o proprio" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ======================= registro das tarefas ==============================
--
-- Cron que roda sem deixar rastro é cron que ninguém sabe se rodou. Quando a
-- telemetria some e o suspeito é a limpeza, esta tabela é a diferença entre
-- investigar e adivinhar.

create table if not exists public.cron_execucoes (
  id         bigserial primary key,
  tarefa     text not null,
  afetados   int  not null default 0,
  duracao_ms int  not null default 0,
  detalhe    text,
  erro       text,
  criado_em  timestamptz not null default now()
);

create index if not exists idx_cron_execucoes_tarefa
  on public.cron_execucoes(tarefa, criado_em desc);

alter table public.cron_execucoes enable row level security;

-- Só leitura, e só para quem está autenticado: é diagnóstico do sistema, não
-- dado de ninguém. Quem escreve são as funções, que rodam como definer.
drop policy if exists "cron: ler" on public.cron_execucoes;
create policy "cron: ler" on public.cron_execucoes
  for select to authenticated using (true);

-- Resumo diário: o que o painel desenha sem varrer a telemetria crua.
create table if not exists public.metricas_diarias (
  dia            date not null,
  device_id      uuid not null references public.devices(id) on delete cascade,
  leituras       int  not null default 0,
  rssi_medio     numeric(6,2),
  rssi_pior      int,
  heap_minimo    int,
  minutos_ligado int  not null default 0,
  comandos       int  not null default 0,
  primary key (dia, device_id)
);

alter table public.metricas_diarias enable row level security;

drop policy if exists "metricas: ler as minhas" on public.metricas_diarias;
create policy "metricas: ler as minhas" on public.metricas_diarias
  for select to authenticated using (public.e_meu_dispositivo(device_id));

-- ========================= funções de manutenção ===========================

/**
 * Anota que uma tarefa rodou. Chamada pelas outras, nunca sozinha.
 */
create or replace function public.registrar_cron(
  p_tarefa text, p_afetados int, p_inicio timestamptz, p_detalhe text default null
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.cron_execucoes (tarefa, afetados, duracao_ms, detalhe)
  values (
    p_tarefa,
    p_afetados,
    greatest(0, extract(milliseconds from (clock_timestamp() - p_inicio))::int),
    p_detalhe
  );
$$;

/** 1. Marca offline quem parou de reportar. */
create or replace function public.cron_marcar_offline()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  inicio timestamptz := clock_timestamp();
  n int;
begin
  update public.devices
     set status = 'offline'
   where status <> 'offline'
     and (ultimo_contato is null or ultimo_contato < now() - interval '3 minutes');
  get diagnostics n = row_count;
  perform public.registrar_cron('marcar-offline', n, inicio);
  return n;
end;
$$;

/** 2. Poda a telemetria crua. O resumo diário guarda a memória longa. */
create or replace function public.cron_podar_telemetria(p_dias int default 30)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  inicio timestamptz := clock_timestamp();
  n int;
begin
  delete from public.telemetry where criado_em < now() - (p_dias || ' days')::interval;
  get diagnostics n = row_count;
  perform public.registrar_cron('podar-telemetria', n, inicio,
                                'mantendo ' || p_dias || ' dias');
  return n;
end;
$$;

/** 3. Poda eventos e comandos já entregues. */
create or replace function public.cron_podar_historico(p_dias int default 90)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  inicio timestamptz := clock_timestamp();
  n int;
  m int;
begin
  delete from public.events where criado_em < now() - (p_dias || ' days')::interval;
  get diagnostics n = row_count;

  -- Comando pendente não se apaga por idade: ele ainda pode ser entregue, e
  -- sumir com ele em silêncio é o tipo de coisa que ninguém liga a nada depois.
  delete from public.commands
   where aplicado and criado_em < now() - (p_dias || ' days')::interval;
  get diagnostics m = row_count;

  perform public.registrar_cron('podar-historico', n + m, inicio,
                                n || ' eventos, ' || m || ' comandos');
  return n + m;
end;
$$;

/** 4. Fecha o dia anterior no resumo. */
create or replace function public.cron_resumir_dia(p_dia date default null)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  inicio timestamptz := clock_timestamp();
  alvo date := coalesce(p_dia, (now() at time zone 'America/Sao_Paulo')::date - 1);
  n int;
begin
  insert into public.metricas_diarias
    (dia, device_id, leituras, rssi_medio, rssi_pior, heap_minimo, minutos_ligado, comandos)
  select
    alvo,
    t.device_id,
    count(*),
    round(avg(t.rssi)::numeric, 2),
    min(t.rssi),
    min(t.heap_livre),
    -- Cada leitura vale o minuto em que foi tirada: a cadência é de um minuto,
    -- então contar as ligadas dá o tempo aceso sem guardar estado nenhum.
    count(*) filter (where t.ligado),
    coalesce((
      select count(*) from public.commands c
       where c.device_id = t.device_id
         and (c.criado_em at time zone 'America/Sao_Paulo')::date = alvo
    ), 0)
  from public.telemetry t
  where (t.criado_em at time zone 'America/Sao_Paulo')::date = alvo
  group by t.device_id
  on conflict (dia, device_id) do update
     set leituras       = excluded.leituras,
         rssi_medio     = excluded.rssi_medio,
         rssi_pior      = excluded.rssi_pior,
         heap_minimo    = excluded.heap_minimo,
         minutos_ligado = excluded.minutos_ligado,
         comandos       = excluded.comandos;

  get diagnostics n = row_count;
  perform public.registrar_cron('resumir-dia', n, inicio, alvo::text);
  return n;
end;
$$;

/** 5. Avisa quando um aparelho some por tempo demais. */
create or replace function public.cron_alertar_sumico(p_horas int default 6)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  inicio timestamptz := clock_timestamp();
  r record;
  n int := 0;
begin
  for r in
    select d.id, d.nome, d.user_id, d.ultimo_contato
      from public.devices d
     where d.ultimo_contato is not null
       and d.ultimo_contato < now() - (p_horas || ' hours')::interval
       -- Um alerta por sumiço, não um por hora de sumiço.
       and not exists (
         select 1 from public.events e
          where e.device_id = d.id
            and e.tipo = 'erro'
            and e.mensagem like 'Sem contato%'
            and e.criado_em > d.ultimo_contato
       )
  loop
    insert into public.events (device_id, user_id, tipo, mensagem)
    values (r.id, r.user_id, 'erro',
            'Sem contato há mais de ' || p_horas || ' horas.');
    n := n + 1;
  end loop;

  perform public.registrar_cron('alertar-sumico', n, inicio);
  return n;
end;
$$;

/** 6. Poda o próprio registro, senão ele vira o que veio podar. */
create or replace function public.cron_podar_registro(p_dias int default 60)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  inicio timestamptz := clock_timestamp();
  n int;
begin
  delete from public.cron_execucoes where criado_em < now() - (p_dias || ' days')::interval;
  get diagnostics n = row_count;
  perform public.registrar_cron('podar-registro', n, inicio);
  return n;
end;
$$;

grant execute on function public.cron_marcar_offline()      to service_role;
grant execute on function public.cron_podar_telemetria(int) to service_role;
grant execute on function public.cron_podar_historico(int)  to service_role;
grant execute on function public.cron_resumir_dia(date)     to service_role;
grant execute on function public.cron_alertar_sumico(int)   to service_role;
grant execute on function public.cron_podar_registro(int)   to service_role;

-- ============================== pg_cron ====================================
--
-- Os horários são UTC, que é como o pg_cron conta. Brasília é UTC-3, então
-- "3:20 UTC" é meia-noite e vinte daqui — de propósito: poda pesada roda quando
-- ninguém está olhando o painel.
--
-- Os minutos são diferentes entre si para as tarefas não caírem no mesmo
-- segundo e disputarem a mesma conexão.

create extension if not exists pg_cron with schema extensions;

do $$
declare
  t text;
begin
  foreach t in array array[
    'iot-marcar-offline', 'iot-podar-telemetria', 'iot-podar-historico',
    'iot-resumir-dia', 'iot-alertar-sumico', 'iot-podar-registro'
  ] loop
    begin
      perform cron.unschedule(t);
    exception when others then
      null;  -- ainda não existia
    end;
  end loop;
end $$;

-- a cada 5 minutos
select cron.schedule('iot-marcar-offline', '*/5 * * * *',
  $$ select public.cron_marcar_offline(); $$);

-- de hora em hora, aos 17 minutos
select cron.schedule('iot-alertar-sumico', '17 * * * *',
  $$ select public.cron_alertar_sumico(6); $$);

-- todo dia, 00:10 de Brasília
select cron.schedule('iot-resumir-dia', '10 3 * * *',
  $$ select public.cron_resumir_dia(); $$);

-- todo dia, 00:20 de Brasília — depois do resumo, que é quem preserva a memória
select cron.schedule('iot-podar-telemetria', '20 3 * * *',
  $$ select public.cron_podar_telemetria(30); $$);

-- domingo, 00:40 de Brasília
select cron.schedule('iot-podar-historico', '40 3 * * 0',
  $$ select public.cron_podar_historico(90); $$);

-- dia 1 de cada mês, 01:00 de Brasília
select cron.schedule('iot-podar-registro', '0 4 1 * *',
  $$ select public.cron_podar_registro(60); $$);

-- Para conferir depois de aplicar:
--   select jobname, schedule, active from cron.job order by jobname;
--   select * from public.cron_execucoes order by criado_em desc limit 20;
