-- ---------------------------------------------------------------------------
-- 19. Conserta a geração do código do Telegram.
--
-- A 18 usava encode(..., 'base32'), e o Postgres não tem base32: o encode()
-- aceita base64, hex e escape, e nada mais. A função levantava
-- "unrecognized encoding" e o painel devolvia 400 na cara de quem clicava.
--
-- Foi erro de escrever sem exercitar: a migração aplicou sem reclamar, porque o
-- erro só existe em execução, dentro do corpo da função. As tabelas nasceram
-- certas e só o gerador estava quebrado.
--
-- Aqui o código é montado byte a byte a partir de gen_random_bytes, sem depender
-- de codificação nenhuma. O alfabeto exclui O, I, L, 0 e 1 — quem lê o código na
-- tela e digita no celular confunde esses cinco, e um código de uso único que
-- falha por leitura errada gasta a paciência da pessoa à toa.
--
-- Mantém a assinatura e as colunas de retorno da 18, como manda o §4 do
-- AGENTS.md: o painel já chama esta função e compara os nomes.
-- ---------------------------------------------------------------------------

create or replace function public.gerar_codigo_telegram()
returns table (codigo text, expira_em timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  -- 31 caracteres, sem os cinco que se confundem entre si.
  v_alfabeto constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes    bytea;
  v_codigo   text := '';
  v_expira   timestamptz := now() + interval '10 minutes';
  i          int;
begin
  if auth.uid() is null then
    raise exception 'sessao invalida';
  end if;

  -- Um código pendente por vez: dois códigos vivos só aumentam a janela em que
  -- um deles pode ser interceptado, e não resolvem problema nenhum.
  delete from public.telegram_codigos
   where user_id = auth.uid() and usado_em is null;

  v_bytes := extensions.gen_random_bytes(8);

  -- O módulo 31 sobre 256 tem viés leve: os oito primeiros caracteres do
  -- alfabeto saem um pouco mais que os outros. Para um código de uso único que
  -- vive dez minutos isso não muda nada — o que protege aqui é a vida curta e o
  -- consumo único, não a entropia perfeita.
  for i in 0..7 loop
    v_codigo := v_codigo || substr(v_alfabeto, 1 + (get_byte(v_bytes, i) % 31), 1);
  end loop;

  insert into public.telegram_codigos (codigo, user_id, expira_em)
  values (v_codigo, auth.uid(), v_expira);

  return query select v_codigo, v_expira;
end;
$$;

grant execute on function public.gerar_codigo_telegram() to authenticated;
