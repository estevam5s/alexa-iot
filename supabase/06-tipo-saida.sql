-- ---------------------------------------------------------------------------
-- O painel precisa saber com que tipo de saída está falando.
--
-- Com relé só existe ligar e desligar. Mostrar seletor de cor nesse caso seria
-- prometer o que o hardware não faz, então o app esconde os controles quando o
-- tipo é 'rele'.
-- ---------------------------------------------------------------------------

do $$ begin
  create type public.tipo_saida as enum ('rele', 'ws2812');
exception when duplicate_object then null; end $$;

alter table public.devices
  add column if not exists saida public.tipo_saida not null default 'rele';

comment on column public.devices.saida is
  'rele: liga e desliga apenas. ws2812: fita endereçável, com cor, brilho e efeitos.';

-- O dispositivo atual continua no relé até a fita WS2812B chegar e o firmware
-- luz-rgb ser gravado.
update public.devices set saida = 'rele' where saida is null;
