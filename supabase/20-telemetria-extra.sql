-- ---------------------------------------------------------------------------
-- Telemetria dos aparelhos que não são fita.
--
-- O PROBLEMA
--
-- `registrar_telemetria` foi desenhada para a fita: os parâmetros dela são
-- ligado, cor, brilho e efeito. Todo sketch de `firmware/integracoes/` implementa
-- `camposDeTelemetria()` e manda o que mede — temperatura, presença, posição da
-- cortina, potência — como parâmetros nomeados a mais no mesmo POST.
--
-- O PostgREST resolve função por conjunto de parâmetros. Um nome a mais e ele
-- não acha nada:
--
--   PGRST202: Could not find the function public.registrar_telemetria(
--     p_heap_livre, p_ip, p_ligado, p_modo, p_rssi, p_temperatura_alvo,
--     p_token, p_uptime_ms, p_velocidade)
--
-- Ou seja: os catorze sketches de integração compilavam, conectavam, e a
-- telemetria deles era recusada com 404 no primeiro envio. Ninguém tinha visto
-- porque nenhum deles jamais rodou em placa — o do ar-condicionado foi o
-- primeiro, em 21/08/2026, e denunciou o resto.
--
-- POR QUE NÃO ACRESCENTAR PARÂMETROS NA FUNÇÃO QUE JÁ EXISTE
--
-- Porque já custou caro uma vez. A `08-corrige-sobrecarga.sql` existe porque
-- uma migração criou uma segunda `buscar_config` com assinatura diferente: o
-- Postgres aceitou as duas, o PostgREST não soube qual chamar e a telemetria
-- parou sem erro visível. Cada aparelho novo traria campos novos, e cada campo
-- novo seria mais uma assinatura. Não escala e repete o erro.
--
-- A SAÍDA
--
-- Uma função nova, de nome próprio, com assinatura FIXA: o que varia entra num
-- único `jsonb`. Aparelho novo não muda a assinatura de nada.
--
-- `registrar_telemetria` fica exatamente como está. A fita e a cafeteira
-- continuam chamando ela, sem uma linha alterada e sem regravação.
-- ---------------------------------------------------------------------------

-- O que cada aparelho mede é dele. Coluna jsonb em vez de uma coluna por
-- grandeza: senão a tabela ganharia p_temperatura, p_posicao, p_potencia,
-- p_molhado e mais uma dúzia, quase todas nulas em quase todas as linhas.
alter table public.telemetry
  add column if not exists extras jsonb;

-- Índice GIN para conseguir filtrar por campo depois — `extras @> '{"p_molhado":true}'`
-- é o tipo de consulta que a rota de análise vai querer.
create index if not exists idx_telemetry_extras on public.telemetry using gin (extras);

create or replace function public.registrar_telemetria_extra(
  p_token      text,
  p_ligado     boolean default null,
  p_rssi       int     default null,
  p_heap_livre int     default null,
  p_uptime_ms  bigint  default null,
  p_ip         text    default null,
  p_extra      jsonb   default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device_id uuid;
  v_ligado    boolean;
begin
  select id into v_device_id from public.devices where device_token = p_token;
  -- Mesma mensagem da função da fita, com as mesmas palavras: o firmware e o
  -- painel comparam esse texto.
  if v_device_id is null then
    raise exception 'token invalido';
  end if;

  -- Os sketches devolvem tudo por `camposDeTelemetria()`, inclusive o ligado, e
  -- ele chega dentro do jsonb. Aceitar as duas formas evita catorze edições de
  -- firmware e não deixa `devices.ligado` envelhecer em silêncio, que é o tipo
  -- de mentira que o painel já contou antes.
  v_ligado := coalesce(p_ligado, (p_extra->>'p_ligado')::boolean);

  insert into public.telemetry (device_id, ligado, rssi, heap_livre, uptime_ms, ip, extras)
  values (v_device_id, v_ligado, p_rssi, p_heap_livre, p_uptime_ms, p_ip,
          coalesce(p_extra, '{}'::jsonb));

  update public.devices
     set ligado         = coalesce(v_ligado, ligado),
         ip_local       = coalesce(p_ip, ip_local),
         status         = 'online',
         ultimo_contato = now()
   where id = v_device_id;

  return v_device_id;
end;
$$;

grant execute on function public.registrar_telemetria_extra(text, boolean, int, int, bigint, text, jsonb)
  to anon, authenticated;

-- --------------------------- a mesma checagem ------------------------------
-- A 08 aprendeu a conferir em vez de confiar. Repetir aqui é barato e pega a
-- sobrecarga no dia em que ela for criada, não meses depois.

do $$
declare n int;
begin
  select count(*) into n
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and p.proname = 'registrar_telemetria';
  if n <> 1 then
    raise exception 'esperava exatamente uma registrar_telemetria, encontrei %', n;
  end if;

  select count(*) into n
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and p.proname = 'registrar_telemetria_extra';
  if n <> 1 then
    raise exception 'esperava exatamente uma registrar_telemetria_extra, encontrei %', n;
  end if;
end $$;
