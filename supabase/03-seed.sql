-- ---------------------------------------------------------------------------
-- Dados iniciais: o dispositivo real do projeto e a pinagem do ESP32.
-- Idempotente: pode rodar quantas vezes quiser.
-- ---------------------------------------------------------------------------

do $$
declare
  v_user   uuid;
  v_device uuid;
begin
  select id into v_user from auth.users where email = 'contato@estevamsouza.com.br';
  if v_user is null then
    raise notice 'usuario ainda nao existe, seed ignorado';
    return;
  end if;

  -- ------------------------- dispositivo -----------------------------------

  insert into public.devices (user_id, nome, slug, descricao, placa, mqtt_base, sinric_device_id)
  values (
    v_user,
    'Fita de LED',
    'fita-led',
    'Fita de LED 12V monocromática acionada por módulo relé de 1 canal.',
    'ESP32 Freenove WROOM',
    'estagio/fita-led-' || substr(encode(gen_random_bytes(8), 'hex'), 1, 12),
    '6a7b3e8a09efd1746c3c20d6'
  )
  on conflict (user_id, slug) do update
    set descricao = excluded.descricao,
        sinric_device_id = excluded.sinric_device_id
  returning id into v_device;

  if v_device is null then
    select id into v_device from public.devices where user_id = v_user and slug = 'fita-led';
  end if;

  -- ------------------------- pinagem ---------------------------------------

  delete from public.device_pins where device_id = v_device;

  insert into public.device_pins
    (device_id, rotulo, gpio, funcao, componente, pino_componente, cor_fio, tipo, obrigatorio, observacao, ordem)
  values
    (v_device, 'GPIO26', 26,
     'Saída digital que aciona o relé',
     'Módulo relé 1 canal 5V', 'IN', 'amarelo', 'sinal', true,
     'Escolhido por não ser strapping pin nem pino de flash. Alternativas seguras: 25, 27, 32 e 33.', 1),

    (v_device, '5V (VIN)', null,
     'Alimenta a bobina e o optoacoplador do relé',
     'Módulo relé 1 canal 5V', 'VCC', 'vermelho', 'alimentacao', true,
     'Não use o pino de 3.3V: a bobina puxa cerca de 70 mA e o regulador da placa não dá conta.', 2),

    (v_device, 'GND', null,
     'Referência comum entre ESP32, relé e fonte 12V',
     'Módulo relé 1 canal 5V', 'GND', 'preto', 'terra', true,
     'Sem o terra comum com a fonte de 12V o relé pode acionar sozinho ou não acionar.', 3),

    (v_device, 'GPIO2', 2,
     'LED azul embutido, indica o estado da conexão',
     'LED da própria placa', null, null, 'sinal', false,
     'Piscando: conectando ao Wi-Fi. Aceso fixo: conectado.', 4),

    (v_device, 'COM (relé)', null,
     'Entrada de 12V no contato do relé',
     'Fonte 12V', 'positivo', 'vermelho', 'potencia', true,
     'Lado de potência, isolado do ESP32 pelo próprio relé.', 5),

    (v_device, 'NO (relé)', null,
     'Saída chaveada que alimenta a fita',
     'Fita de LED', 'positivo', 'vermelho', 'potencia', true,
     'Use o contato NO, nunca o NC: assim a fita fica apagada se o ESP32 estiver desligado.', 6),

    (v_device, 'Fonte 12V (−)', null,
     'Retorno da fita e terra comum do circuito',
     'Fita de LED e GND do ESP32', 'negativo', 'preto', 'terra', true,
     'O negativo vai direto da fonte para a fita e também para o GND do ESP32.', 7);

  -- ------------------------- evento inicial --------------------------------

  insert into public.events (device_id, user_id, tipo, mensagem, metadados)
  values (v_device, v_user, 'sistema', 'Dispositivo cadastrado e pinagem registrada.',
          jsonb_build_object('origem', 'seed'));

  raise notice 'seed aplicado no dispositivo %', v_device;
end $$;
