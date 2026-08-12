-- ---------------------------------------------------------------------------
-- Troca do relé com fita monocromática por fita endereçável WS2812B.
--
-- O relé só liga e desliga. A WS2812B tem um controlador por LED, então passa
-- a fazer sentido guardar cor, brilho e efeito.
-- ---------------------------------------------------------------------------

alter table public.devices
  add column if not exists cor_hex   text    not null default '#FFB74D',
  add column if not exists brilho    int     not null default 80,
  add column if not exists efeito    text    not null default 'solido',
  add column if not exists num_leds  int     not null default 60;

alter table public.devices
  drop constraint if exists brilho_valido;
alter table public.devices
  add constraint brilho_valido check (brilho between 0 and 100);

alter table public.devices
  drop constraint if exists cor_valida;
alter table public.devices
  add constraint cor_valida check (cor_hex ~* '^#[0-9a-f]{6}$');

comment on column public.devices.brilho is 'Percentual de 0 a 100, convertido para 0-255 no firmware.';
comment on column public.devices.efeito is 'Identificador do efeito ativo. A lista vive em public.effects.';

-- ------------------------- catálogo de efeitos ----------------------------

create table if not exists public.effects (
  slug       text primary key,
  nome       text not null,
  descricao  text not null,
  usa_cor    boolean not null default true,
  ordem      int not null default 0
);

alter table public.effects enable row level security;

drop policy if exists "efeitos: todos leem" on public.effects;
create policy "efeitos: todos leem" on public.effects
  for select using (auth.uid() is not null);

insert into public.effects (slug, nome, descricao, usa_cor, ordem) values
  ('solido',    'Sólido',      'A fita inteira na cor escolhida.', true, 1),
  ('respirar',  'Respiração',  'A cor escolhida sobe e desce de brilho devagar.', true, 2),
  ('arco-iris', 'Arco-íris',   'Todo o espectro percorrendo a fita.', false, 3),
  ('onda',      'Onda',        'Um pulso da cor escolhida corre de ponta a ponta.', true, 4),
  ('cintilar',  'Cintilar',    'LEDs acendem e apagam em pontos aleatórios.', true, 5),
  ('fogo',      'Fogo',        'Tons quentes tremulando, imitando chama.', false, 6)
on conflict (slug) do update
  set nome = excluded.nome,
      descricao = excluded.descricao,
      usa_cor = excluded.usa_cor,
      ordem = excluded.ordem;

alter table public.devices
  drop constraint if exists efeito_conhecido;
alter table public.devices
  add constraint efeito_conhecido foreign key (efeito) references public.effects(slug);

-- ------------------------- comandos com cor -------------------------------

alter table public.commands drop constraint if exists commands_acao_check;
alter table public.commands
  add constraint commands_acao_check
  check (acao in ('ligar', 'desligar', 'alternar', 'cor', 'brilho', 'efeito'));

-- --------------------- telemetria com estado visual -----------------------

create or replace function public.registrar_telemetria(
  p_token      text,
  p_ligado     boolean default null,
  p_rssi       int     default null,
  p_heap_livre int     default null,
  p_uptime_ms  bigint  default null,
  p_ip         text    default null,
  p_cor_hex    text    default null,
  p_brilho     int     default null,
  p_efeito     text    default null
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
         cor_hex        = coalesce(p_cor_hex, cor_hex),
         brilho         = coalesce(p_brilho, brilho),
         efeito         = coalesce(p_efeito, efeito),
         status         = 'online',
         ultimo_contato = now()
   where id = v_device_id;

  return v_device_id;
end;
$$;

grant execute on function public.registrar_telemetria(text, boolean, int, int, bigint, text, text, int, text)
  to anon, authenticated;

-- ------------------------- pinagem da WS2812B -----------------------------

do $$
declare
  v_device uuid;
begin
  select d.id into v_device
    from public.devices d
    join auth.users u on u.id = d.user_id
   where u.email = 'contato@estevamsouza.com.br' and d.slug = 'fita-led';

  if v_device is null then
    raise notice 'dispositivo nao encontrado, pinagem nao atualizada';
    return;
  end if;

  update public.devices
     set descricao = 'Fita de LED endereçável WS2812B, 5V, com cor e efeitos por LED.',
         num_leds = 60
   where id = v_device;

  delete from public.device_pins where device_id = v_device;

  insert into public.device_pins
    (device_id, rotulo, gpio, funcao, componente, pino_componente, cor_fio, tipo, obrigatorio, observacao, ordem)
  values
    (v_device, 'GPIO13', 13,
     'Linha de dados que comanda todos os LEDs',
     'Fita WS2812B', 'DIN', 'verde', 'sinal', true,
     'Coloque um resistor de 330 ohm em série, junto da fita. Ele segura a reflexão do sinal, que é o motivo mais comum de o primeiro LED piscar cor errada.', 1),

    (v_device, 'GND', null,
     'Terra comum entre o ESP32 e a fonte',
     'Fita WS2812B e fonte 5V', 'GND', 'preto', 'terra', true,
     'Obrigatório mesmo com a fita usando fonte própria: sem terra comum o sinal de dados não tem referência e a fita acende cores aleatórias.', 2),

    (v_device, 'Fonte 5V (+)', null,
     'Alimentação da fita, direto da fonte',
     'Fita WS2812B', '5V', 'vermelho', 'alimentacao', true,
     'Não alimente a fita pelo pino 5V do ESP32. 60 LEDs no branco puxam cerca de 3,6 A e a placa não entrega isso.', 3),

    (v_device, 'Fonte 5V (−)', null,
     'Retorno da fita',
     'Fita WS2812B', 'GND', 'preto', 'terra', true,
     'Vai para o GND da fita e também para o GND do ESP32.', 4),

    (v_device, 'Capacitor 1000µF', null,
     'Amortece o pico de corrente ao ligar',
     'Entre 5V e GND da fonte', null, null, 'alimentacao', false,
     'Opcional mas recomendado. Respeite a polaridade: a perna curta é o negativo.', 5),

    (v_device, 'GPIO2', 2,
     'LED azul embutido, indica o estado da conexão',
     'LED da própria placa', null, null, 'sinal', false,
     'Piscando: conectando ao Wi-Fi. Aceso fixo: conectado.', 6);

  insert into public.events (device_id, user_id, tipo, mensagem, metadados)
  select v_device, d.user_id, 'sistema',
         'Projeto migrado para fita WS2812B endereçável. Pinagem atualizada.',
         jsonb_build_object('origem', 'migracao-rgb')
    from public.devices d where d.id = v_device;
end $$;
