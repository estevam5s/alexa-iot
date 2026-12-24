-- ---------------------------------------------------------------------------
-- Entrega do agendamento até o ESP32.
--
-- O cron insere em commands e atualiza devices, mas isso não faz a fita mudar:
-- quem manda no dispositivo é o MQTT. Falta o Postgres avisar a API, que é
-- quem tem a credencial do broker.
--
-- pg_net faz a chamada HTTP de forma assíncrona: ele enfileira e um worker
-- entrega, sem travar a transação do cron.
-- ---------------------------------------------------------------------------

create extension if not exists pg_net with schema extensions;

-- Configuração da chamada. Fica numa tabela em vez de hardcoded para a URL
-- poder mudar sem reescrever a função.
create table if not exists public.config_automacao (
  id           int primary key default 1 check (id = 1),
  api_url      text not null,
  api_segredo  text not null,
  atualizado_em timestamptz not null default now()
);

alter table public.config_automacao enable row level security;
-- Ninguém acessa pela API pública: só funções security definer e o painel do
-- Supabase. Sem policy, a RLS bloqueia todo mundo, que é o que queremos.

create or replace function public.executar_agenda()
returns int
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r record;
  agora timestamptz := now();
  hora_local time;
  dia_local int;
  n int := 0;
  cfg record;
  corpo jsonb;
begin
  hora_local := (agora at time zone 'America/Sao_Paulo')::time;
  dia_local  := extract(dow from (agora at time zone 'America/Sao_Paulo'))::int;

  select * into cfg from public.config_automacao where id = 1;

  for r in
    select s.*
      from public.schedules s
     where s.ativo
       and dia_local = any(s.dias)
       and s.horario <= hora_local
       and s.horario > (hora_local - interval '1 minute')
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

    -- Avisa a API para publicar no broker. Sem isto o banco fica coerente e a
    -- fita não muda, que é o pior dos mundos.
    if cfg.api_url is not null then
      corpo := jsonb_strip_nulls(jsonb_build_object(
        'segredo', cfg.api_segredo,
        'dispositivo_id', r.device_id,
        'acao', r.acao,
        'cor', r.cor_hex,
        'brilho', r.brilho,
        'efeito', r.efeito
      ));

      perform net.http_post(
        url := cfg.api_url || '/api/automacao',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := corpo,
        timeout_milliseconds := 8000
      );
    end if;

    n := n + 1;
  end loop;

  return n;
end;
$$;

grant execute on function public.executar_agenda() to authenticated, service_role;
