-- ---------------------------------------------------------------------------
-- Qual chip a fita usa.
--
-- Até aqui o projeto supunha WS2812B de 5V, que é a fita do guia original. A
-- que as lojas brasileiras vendem como "digital 6803" é outra coisa: WS2811 de
-- 12V, com os LEDs em grupos de três. Continua sendo um fio de dados só, então
-- o firmware é o mesmo — mas a fiação, a fonte e a contagem de pixels mudam, e
-- mostrar o diagrama errado para quem tem 12V é convidar a queimar a placa.
--
-- O chip fica no banco, e não só no firmware, porque é o painel que desenha a
-- ligação e monta a lista de materiais.
-- ---------------------------------------------------------------------------

alter table devices
  add column if not exists chip_fita text not null default 'ws2812b'
    check (chip_fita in ('ws2812b', 'ws2811'));

comment on column devices.chip_fita is
  'ws2812b: fita de 5V, um LED por pixel. ws2811: fita de 12V, três LEDs por pixel.';

-- A configuração remota já leva num_leds e o GPIO para a placa; o chip não vai
-- junto de propósito. A FastLED recebe o chip como parâmetro de template, então
-- ele é resolvido na compilação e mudar aqui não teria efeito nenhum na placa.
-- O painel usa este campo para desenhar e orientar, e o firmware traz o seu
-- próprio #define.
