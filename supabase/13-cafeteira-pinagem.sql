-- ---------------------------------------------------------------------------
-- Pinagem e classificação de carga da cafeteira.
--
-- A diferença que importa: fita de LED é 12V, cafeteira é a rede elétrica. O
-- lado de controle é idêntico, o de potência não. Misturar os dois na mesma
-- página de montagem seria convidar alguém a tratar 127V com o cuidado de 12V.
-- ---------------------------------------------------------------------------

do $$ begin
  create type public.tipo_carga as enum ('baixa_tensao', 'rede_eletrica');
exception when duplicate_object then null; end $$;

alter table public.devices
  add column if not exists carga public.tipo_carga not null default 'baixa_tensao';

comment on column public.devices.carga is
  'baixa_tensao: 5V ou 12V, seguro de manusear. rede_eletrica: 127V ou 220V, exige cuidado.';

update public.devices set carga = 'rede_eletrica' where slug = 'cafeteira';
update public.devices set carga = 'baixa_tensao'  where slug = 'fita-led';

-- --------------------------- pinagem da cafeteira --------------------------

do $$
declare
  v_device uuid;
begin
  select d.id into v_device
    from public.devices d
    join auth.users u on u.id = d.user_id
   where u.email = 'contato@estevamsouza.com.br' and d.slug = 'cafeteira';

  if v_device is null then
    raise notice 'cafeteira nao encontrada';
    return;
  end if;

  delete from public.device_pins where device_id = v_device;

  insert into public.device_pins
    (device_id, saida, rotulo, gpio, funcao, componente, pino_componente, cor_fio, tipo, obrigatorio, observacao, ordem)
  values
    (v_device, 'rele', 'GPIO26', 26,
     'Saída digital que aciona o relé',
     'Módulo relé 1 canal 5V', 'IN', 'amarelo', 'sinal', true,
     'Mesmo pino do outro projeto. Se o seu módulo tem dois canais, use o IN1.', 1),

    (v_device, 'rele', '5V (VIN)', null,
     'Alimenta a bobina e o optoacoplador',
     'Módulo relé', 'VCC', 'vermelho', 'alimentacao', true,
     'Nunca no 3.3V: a bobina puxa cerca de 70 mA e o regulador da placa não dá conta.', 2),

    (v_device, 'rele', 'GND', null,
     'Referência comum do lado de controle',
     'Módulo relé', 'GND', 'preto', 'terra', true,
     'Este é o fio que costuma faltar. Sem ele o LED do módulo acende mas o relé nunca comuta.', 3),

    (v_device, 'rele', 'COM (relé)', null,
     'Entrada da fase da tomada',
     'Rede elétrica', 'fase', 'preto ou vermelho', 'potencia', true,
     'AQUI PASSA 127V OU 220V. Este lado é isolado do ESP32 pelo relé, mas encostar nele com a tomada ligada dá choque.', 4),

    (v_device, 'rele', 'NO (relé)', null,
     'Saída chaveada que alimenta a cafeteira',
     'Cafeteira', 'fase', 'preto ou vermelho', 'potencia', true,
     'Use NO, nunca NC: com NO a cafeteira fica desligada se o ESP32 estiver fora do ar.', 5),

    (v_device, 'rele', 'Neutro', null,
     'Vai direto da tomada para a cafeteira',
     'Cafeteira', 'neutro', 'azul ou branco', 'potencia', true,
     'O neutro não passa pelo relé: só a fase é interrompida. Chavear o neutro deixa o aparelho energizado mesmo desligado.', 6),

    (v_device, 'rele', 'Terra', null,
     'Aterramento da carcaça, quando houver',
     'Cafeteira', 'terra', 'verde e amarelo', 'terra', false,
     'Se a cafeteira tem pino de terra, ele passa direto da tomada. Nunca interrompa o terra.', 7),

    (v_device, 'rele', 'GPIO2', 2,
     'LED azul embutido, indica o estado da conexão',
     'LED da própria placa', null, null, 'sinal', false,
     'Piscando: conectando ao Wi-Fi. Aceso fixo: conectado.', 8);

  insert into public.events (device_id, user_id, tipo, mensagem)
  select v_device, d.user_id, 'sistema', 'Pinagem da cafeteira registrada.'
    from public.devices d where d.id = v_device;
end $$;
