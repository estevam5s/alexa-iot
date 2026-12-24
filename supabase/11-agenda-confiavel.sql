-- ---------------------------------------------------------------------------
-- Torna a entrega do agendamento confiável.
--
-- O que acontecia: o cron registrava o comando e chamava a API por pg_net com
-- timeout de 8 segundos. Quando a função da Vercel estava fria, o cold start
-- somado à conexão MQTT passava disso, o pg_net abortava e o comando se perdia
-- em silêncio. O banco ficava dizendo "apagada" e a fita seguia acesa até a
-- telemetria seguinte devolver o estado real.
--
-- Duas correções:
--   1. Timeout de 25 s, com folga para o cold start.
--   2. Rede de segurança por pull: o firmware pede os comandos não aplicados
--      junto com a telemetria. Se o push falhar, o pull resolve na próxima
--      volta em vez de o agendamento simplesmente não acontecer.
-- ---------------------------------------------------------------------------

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
    -- aplicado = false de propósito: só a entrega no dispositivo marca true.
    insert into public.commands (device_id, user_id, acao, origem, payload, aplicado)
    values (
      r.device_id, r.user_id, r.acao, 'automacao',
      jsonb_strip_nulls(jsonb_build_object(
        'agendamento', r.nome,
        'cor', r.cor_hex,
        'brilho', r.brilho,
        'efeito', r.efeito
      )),
      false
    );

    update public.devices
       set cor_hex = coalesce(r.cor_hex, cor_hex),
           brilho  = coalesce(r.brilho, brilho),
           efeito  = coalesce(r.efeito, efeito)
     where id = r.device_id;
    -- O campo "ligado" não é tocado aqui: ele reflete o que a placa reporta.
    -- Escrever a intenção nele faria o painel mostrar um estado que talvez
    -- nunca aconteça.

    update public.schedules set ultimo_disparo = agora where id = r.id;

    insert into public.events (device_id, user_id, tipo, mensagem, metadados)
    values (r.device_id, r.user_id, 'automacao',
            format('Agendamento "%s" disparou: %s.', r.nome, r.acao),
            jsonb_build_object('agendamento_id', r.id));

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
        timeout_milliseconds := 25000   -- cold start da Vercel cabe aqui
      );
    end if;

    n := n + 1;
  end loop;

  return n;
end;
$$;

grant execute on function public.executar_agenda() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Rede de segurança: o firmware busca o que não foi entregue.
--
-- Chamada junto com a telemetria. Devolve o comando pendente mais recente e
-- marca todos como aplicados, para não repetir na volta seguinte.
-- ---------------------------------------------------------------------------

create or replace function public.buscar_comando_pendente(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device uuid;
  v_cmd record;
  v_resposta jsonb;
begin
  select id into v_device from public.devices where device_token = p_token;
  if v_device is null then
    raise exception 'token invalido';
  end if;

  -- Só o último interessa: se dois agendamentos passaram sem entrega, o que
  -- vale é o mais recente, não a fila inteira.
  select * into v_cmd
    from public.commands
   where device_id = v_device
     and not aplicado
     and origem = 'automacao'
     -- Acima de dez minutos o comando perdeu o sentido: ninguém quer a luz
     -- acendendo sozinha porque um agendamento antigo ficou pendurado.
     and criado_em > now() - interval '10 minutes'
   order by criado_em desc
   limit 1;

  -- Independente de haver ou não, limpa a fila para não repetir.
  update public.commands
     set aplicado = true, aplicado_em = now()
   where device_id = v_device and not aplicado and origem = 'automacao';

  if v_cmd is null then
    return null;
  end if;

  v_resposta := jsonb_strip_nulls(jsonb_build_object(
    'ligado', v_cmd.acao = 'ligar',
    'cor', v_cmd.payload->>'cor',
    'brilho', (v_cmd.payload->>'brilho')::int,
    'efeito', v_cmd.payload->>'efeito'
  ));

  return v_resposta;
end;
$$;

grant execute on function public.buscar_comando_pendente(text) to anon, authenticated;
