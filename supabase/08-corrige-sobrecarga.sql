-- ---------------------------------------------------------------------------
-- Remove a versão antiga de registrar_telemetria.
--
-- Ao acrescentar cor, brilho e efeito, o "create or replace" não substituiu a
-- função: mudar a lista de parâmetros cria uma sobrecarga. Com duas funções de
-- mesmo nome, o PostgREST não sabe qual chamar e responde 300 Multiple Choices.
-- O firmware registrava "HTTP 300" e a telemetria parava de ser gravada.
--
-- A versão nova cobre a antiga: os três parâmetros a mais têm default null, e
-- o PostgREST chama por nome.
-- ---------------------------------------------------------------------------

drop function if exists public.registrar_telemetria(text, boolean, int, int, bigint, text);

do $$
declare
  n int;
begin
  select count(*) into n
    from pg_proc p
    join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and p.proname = 'registrar_telemetria';

  if n <> 1 then
    raise exception 'esperava exatamente uma registrar_telemetria, encontrei %', n;
  end if;
end $$;
