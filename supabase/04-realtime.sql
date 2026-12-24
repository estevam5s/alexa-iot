-- ---------------------------------------------------------------------------
-- Realtime: o dashboard recebe mudanças sem ficar consultando o banco.
--
-- O MQTT cuida do tempo real do controle (latência abaixo de 1 s). O Realtime
-- do Supabase cobre o resto: telemetria gravada, eventos novos e mudança de
-- status quando o comando veio pela Alexa, fora do caminho do MQTT.
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['devices', 'telemetry', 'events', 'commands'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
      raise notice 'realtime habilitado em %', t;
    exception
      when duplicate_object then
        raise notice 'realtime ja estava habilitado em %', t;
    end;
  end loop;
end $$;

-- Realtime respeita RLS, então cada usuário só recebe eventos dos próprios
-- dispositivos. As policies de select já cobrem isso.

alter table public.devices   replica identity full;
alter table public.telemetry replica identity full;
alter table public.events    replica identity full;
alter table public.commands  replica identity full;
