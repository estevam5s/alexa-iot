-- ---------------------------------------------------------------------------
-- 18. Bot do Telegram.
--
-- O problema central não é falar com o Telegram: é saber QUEM está falando. Um
-- chat_id não prova nada — qualquer pessoa manda mensagem para o bot, e o bot
-- não tem como distinguir o dono da casa de um estranho que achou o @username.
--
-- Então o vínculo nasce do lado autenticado. O painel, onde a sessão já é
-- confiável, gera um código curto e de vida curta. A pessoa manda esse código
-- ao bot. O código é o que atravessa a ponte, e ele só existe porque alguém
-- logado pediu.
--
-- O caminho inverso — o bot perguntar e-mail e senha — seria mais simples e
-- entregaria a senha da casa a uma conversa que fica gravada no aparelho, nos
-- servidores do Telegram e em qualquer backup do celular.
--
-- Aplicar depois da 17.
-- ---------------------------------------------------------------------------

create table if not exists public.telegram_contas (
  chat_id      bigint primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  nome         text,
  username     text,
  vinculado_em timestamptz not null default now(),
  ultimo_uso   timestamptz,
  -- Desligar sem desvincular: útil para calar o bot numa viagem sem perder o
  -- vínculo e ter que refazer o código depois.
  ativo        boolean not null default true
);

create index if not exists idx_telegram_contas_user on public.telegram_contas(user_id);

create table if not exists public.telegram_codigos (
  codigo    text primary key,
  user_id   uuid not null references auth.users(id) on delete cascade,
  expira_em timestamptz not null,
  usado_em  timestamptz,
  criado_em timestamptz not null default now()
);

alter table public.telegram_contas  enable row level security;
alter table public.telegram_codigos enable row level security;

-- O usuário enxerga e apaga o próprio vínculo pelo painel. Quem escreve é o
-- webhook, que roda com service_role e passa por fora da RLS.
drop policy if exists "telegram: ver o meu" on public.telegram_contas;
create policy "telegram: ver o meu" on public.telegram_contas
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "telegram: desvincular o meu" on public.telegram_contas;
create policy "telegram: desvincular o meu" on public.telegram_contas
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "telegram: ver meus codigos" on public.telegram_codigos;
create policy "telegram: ver meus codigos" on public.telegram_codigos
  for select to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Gerar o código, do lado de quem já provou quem é.
-- ---------------------------------------------------------------------------

create or replace function public.gerar_codigo_telegram()
returns table (codigo text, expira_em timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_codigo text;
begin
  if auth.uid() is null then
    raise exception 'sessao invalida';
  end if;

  -- Um código pendente por vez: dois códigos vivos só aumentam a janela em que
  -- um deles pode ser interceptado, e não resolvem problema nenhum.
  delete from public.telegram_codigos
   where user_id = auth.uid() and usado_em is null;

  -- Oito caracteres de base32 sem as letras que confundem com número. São
  -- ~10^12 combinações, e como ele vive 10 minutos e some ao ser usado, isso é
  -- folgado contra tentativa e erro.
  v_codigo := upper(
    translate(
      encode(extensions.gen_random_bytes(5), 'base32'),
      'OIL01=', 'XYZ39'
    )
  );
  v_codigo := substr(v_codigo, 1, 8);

  insert into public.telegram_codigos (codigo, user_id, expira_em)
  values (v_codigo, auth.uid(), now() + interval '10 minutes');

  return query select v_codigo, now() + interval '10 minutes';
end;
$$;

grant execute on function public.gerar_codigo_telegram() to authenticated;

-- ---------------------------------------------------------------------------
-- Consumir o código, do lado do bot.
--
-- Roda como definer porque quem chama é o webhook: naquele momento não há
-- sessão de usuário nenhuma, só um chat_id que ainda não é de ninguém.
-- ---------------------------------------------------------------------------

create or replace function public.vincular_telegram(
  p_codigo   text,
  p_chat_id  bigint,
  p_nome     text default null,
  p_username text default null
)
returns table (user_id uuid, email text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
begin
  select c.user_id into v_user
    from public.telegram_codigos c
   where c.codigo = upper(trim(p_codigo))
     and c.usado_em is null
     and c.expira_em > now();

  if v_user is null then
    -- Mensagem única para código errado, expirado e já usado: distinguir os
    -- três ajudaria mais quem está tentando adivinhar do que quem errou.
    raise exception 'codigo invalido ou expirado';
  end if;

  update public.telegram_codigos set usado_em = now()
   where codigo = upper(trim(p_codigo));

  insert into public.telegram_contas (chat_id, user_id, nome, username, ultimo_uso)
  values (p_chat_id, v_user, p_nome, p_username, now())
  on conflict (chat_id) do update
     set user_id    = excluded.user_id,
         nome       = excluded.nome,
         username   = excluded.username,
         ativo      = true,
         ultimo_uso = now();

  return query
    select v_user, (select u.email::text from auth.users u where u.id = v_user);
end;
$$;

grant execute on function public.vincular_telegram(text, bigint, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- Quem é este chat?
--
-- Chamada em toda mensagem. Devolve nada quando o chat não está vinculado, e é
-- isso que faz o bot recusar sem precisar saber por quê.
-- ---------------------------------------------------------------------------

create or replace function public.dono_do_chat(p_chat_id bigint)
returns table (user_id uuid, email text, nome text)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.telegram_contas set ultimo_uso = now()
   where chat_id = p_chat_id and ativo;

  return query
    select t.user_id, u.email::text, coalesce(p.nome, t.nome)
      from public.telegram_contas t
      join auth.users u on u.id = t.user_id
      left join public.profiles p on p.id = t.user_id
     where t.chat_id = p_chat_id and t.ativo;
end;
$$;

grant execute on function public.dono_do_chat(bigint) to service_role;

-- ---------------------------------------------------------------------------
-- Limpeza dos códigos, junto das outras tarefas da migração 17.
-- ---------------------------------------------------------------------------

create or replace function public.cron_podar_codigos_telegram()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  inicio timestamptz := clock_timestamp();
  n int;
begin
  delete from public.telegram_codigos
   where expira_em < now() - interval '1 day';
  get diagnostics n = row_count;
  perform public.registrar_cron('podar-codigos-telegram', n, inicio);
  return n;
end;
$$;

grant execute on function public.cron_podar_codigos_telegram() to service_role;

do $$
begin
  perform cron.unschedule('iot-podar-codigos-telegram');
exception when others then
  null;
end $$;

-- toda hora, aos 47 minutos
select cron.schedule('iot-podar-codigos-telegram', '47 * * * *',
  $$ select public.cron_podar_codigos_telegram(); $$);
