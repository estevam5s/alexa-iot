-- ---------------------------------------------------------------------------
-- A pinagem depende do tipo de saída. Guardar as duas e filtrar na hora de
-- exibir evita que a página de ligação mostre a fiação de um hardware que não
-- é o que está na bancada.
-- ---------------------------------------------------------------------------

alter table public.device_pins
  add column if not exists saida public.tipo_saida not null default 'ws2812';

-- O que já estava lá é da fita endereçável.
update public.device_pins set saida = 'ws2812' where saida is null;

-- ------------------------- pinagem do relé --------------------------------

do $$
declare
  v_device uuid;
begin
  select d.id into v_device
    from public.devices d
    join auth.users u on u.id = d.user_id
   where u.email = 'contato@estevamsouza.com.br' and d.slug = 'fita-led';

  if v_device is null then
    raise notice 'dispositivo nao encontrado';
    return;
  end if;

  delete from public.device_pins where device_id = v_device and saida = 'rele';

  insert into public.device_pins
    (device_id, saida, rotulo, gpio, funcao, componente, pino_componente, cor_fio, tipo, obrigatorio, observacao, ordem)
  values
    (v_device, 'rele', 'GPIO26', 26,
     'Saída digital que aciona o relé',
     'Módulo relé, canal 1', 'IN1', 'amarelo', 'sinal', true,
     'Em módulo de 2 canais use IN1. O firmware comanda um canal só.', 1),

    (v_device, 'rele', '5V (VIN)', null,
     'Alimenta a bobina e o optoacoplador',
     'Módulo relé', 'VCC', 'vermelho', 'alimentacao', true,
     'Nunca no pino de 3.3V: a bobina puxa cerca de 70 mA e o regulador da placa não dá conta.', 2),

    (v_device, 'rele', 'GND', null,
     'Referência comum entre ESP32, relé e fonte',
     'Módulo relé', 'GND', 'preto', 'terra', true,
     'Sem o terra comum com a fonte de 12V o relé pode acionar sozinho ou não acionar.', 3),

    (v_device, 'rele', 'Jumper JD-VCC', null,
     'Liga a alimentação da bobina ao VCC do módulo',
     'Módulo relé', 'JD-VCC e VCC', null, 'alimentacao', true,
     'Vem de fábrica no lugar. Se alguém tirou, a bobina fica sem energia e o relé nunca fecha, mesmo com o sinal chegando no IN1.', 4),

    (v_device, 'rele', 'COM (relé)', null,
     'Entrada de 12V no contato',
     'Fonte 12V', 'positivo', 'vermelho', 'potencia', true,
     'Lado de potência, isolado do ESP32 pelo próprio relé.', 5),

    (v_device, 'rele', 'NO (relé)', null,
     'Saída chaveada que alimenta a fita',
     'Fita de LED', 'positivo', 'vermelho', 'potencia', true,
     'Use o contato NO, nunca o NC: assim a fita fica apagada se o ESP32 estiver desligado.', 6),

    (v_device, 'rele', 'Fonte 12V (−)', null,
     'Retorno da fita e terra comum',
     'Fita de LED e GND do ESP32', 'negativo', 'preto', 'terra', true,
     'O negativo vai direto da fonte para a fita e também para o GND do ESP32.', 7),

    (v_device, 'rele', 'GPIO2', 2,
     'LED azul embutido, indica o estado da conexão',
     'LED da própria placa', null, null, 'sinal', false,
     'Piscando: conectando ao Wi-Fi. Aceso fixo: conectado.', 8);
end $$;
