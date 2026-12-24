-- ---------------------------------------------------------------------------
-- Administração de contas, e envio de projetos para elas.
--
-- O QUE FALTAVA
--
-- Não existia admin. Todo usuário autenticado tinha exatamente os mesmos
-- poderes, e a RLS de `devices` e `profiles` só sabia comparar `auth.uid()`.
-- Uma rota que cria contas e lista quem está cadastrado precisa disso primeiro:
-- sem a distinção, qualquer pessoa que se cadastrasse enxergaria a lista de
-- todo mundo, e isso é um vazamento, não um recurso.
--
-- POR QUE UMA COLUNA EM `profiles`, E NÃO UMA TABELA `admins`
--
-- Porque a checagem acontece dentro de política de RLS, e política que precisa
-- de JOIN paga o JOIN em toda linha lida. `profiles` já é consultado no layout
-- do painel; a coluna vem de graça junto.
--
-- ⚠️ A FUNÇÃO `ehAdmin` É `security definer` DE PROPÓSITO
--
-- Ela lê `profiles` de dentro de uma política que protege `profiles`. Sem
-- `security definer` isso é recursão infinita, e o Postgres devolve
-- "infinite recursion detected in policy for relation profiles" — um erro que
-- só aparece quando alguém abre a página, nunca quando a migração roda.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists admin boolean not null default false;

-- Quem já tem os aparelhos montados é quem administra. Nenhum outro e-mail
-- entra aqui: promover alguém é decisão de gente, feita à mão.
update public.profiles set admin = true
 where email = 'contato@estevamsouza.com.br';

/**
 * Diz se o usuário da sessão é administrador.
 *
 * `security definer` para não recorrer na política de `profiles`, e
 * `search_path` fixo porque `security definer` sem isso é a receita clássica
 * de escalada de privilégio: bastaria criar uma tabela `profiles` num schema
 * que viesse antes no caminho de busca.
 */
create or replace function public.eh_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select admin from public.profiles where id = auth.uid()), false);
$$;

grant execute on function public.eh_admin() to authenticated;

-- O admin enxerga todos os perfis; os demais continuam vendo só o próprio.
drop policy if exists "admin ve todos os perfis" on public.profiles;
create policy "admin ve todos os perfis" on public.profiles
  for select using (public.eh_admin());

-- ------------------------- envio de projetos -------------------------------

/**
 * Registra o que foi enviado para quem.
 *
 * Não é só histórico: é o que permite a tela dizer "esta conta já tem a fita"
 * e não oferecer de novo. Sem isso, dois cliques criariam dois aparelhos com o
 * mesmo nome na mesma conta.
 */
create table if not exists public.projetos_enviados (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  device_id   uuid references public.devices(id) on delete set null,
  projeto     text not null,
  enviado_por uuid references auth.users(id) on delete set null,
  criado_em   timestamptz not null default now(),
  unique (user_id, projeto)
);

create index if not exists idx_enviados_user on public.projetos_enviados(user_id);

alter table public.projetos_enviados enable row level security;

drop policy if exists "vejo o que recebi" on public.projetos_enviados;
create policy "vejo o que recebi" on public.projetos_enviados
  for select using (auth.uid() = user_id or public.eh_admin());

/**
 * Cria o dispositivo de um projeto na conta de alguém.
 *
 * Roda como `security definer` porque insere em `devices` com `user_id` de
 * OUTRA pessoa — a RLS de `devices` compara com `auth.uid()` e recusaria. A
 * checagem de admin acontece aqui dentro, na primeira linha, e é ela que
 * substitui a política.
 *
 * O `mqtt_base` recebe sufixo aleatório porque o tópico é o endereço do
 * aparelho no broker: fosse previsível, quem soubesse o nome do projeto
 * publicaria comandos na casa alheia.
 *
 * Devolve o id do device criado, ou null quando a conta já tinha aquele
 * projeto — repetir não é erro, é clique duplo, e derrubar a operação inteira
 * por causa disso seria pior.
 */
create or replace function public.enviar_projeto(
  p_user_id uuid,
  p_projeto text,
  p_nome    text,
  p_saida   text,
  p_carga   text,
  p_gpio    int,
  p_num_leds int default 60,
  p_chip    text default 'ws2812b'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device_id uuid;
  v_sufixo    text;
  v_slug      text;
begin
  if not public.eh_admin() then
    raise exception 'apenas administradores enviam projetos';
  end if;

  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'conta nao encontrada';
  end if;

  -- Já tem: sai em silêncio. O `unique` abaixo garantiria de qualquer forma,
  -- mas com uma exceção que interromperia o envio dos outros projetos do lote.
  if exists (
    select 1 from public.projetos_enviados
     where user_id = p_user_id and projeto = p_projeto
  ) then
    return null;
  end if;

  -- O `device_token` não entra no insert: a coluna já tem
  -- `encode(gen_random_bytes(24),'hex')` como default, e gerar aqui daria uma
  -- segunda fonte para a mesma decisão.
  v_sufixo := replace(gen_random_uuid()::text, '-', '');
  v_sufixo := substr(v_sufixo, 1, 12);
  v_slug   := p_projeto;

  insert into public.devices (
    user_id, nome, slug, placa, saida, carga, gpio_saida,
    num_leds, chip_fita, mqtt_base, mqtt_host, mqtt_porta, status
  ) values (
    p_user_id, p_nome, v_slug, 'ESP32 Freenove WROOM',
    -- `saida`, `carga` e `status` são enums. Sem o cast explícito o Postgres
    -- recusa o texto, e o erro fala de tipo em vez de falar do problema.
    p_saida::public.tipo_saida,
    p_carga::public.tipo_carga,
    p_gpio,
    p_num_leds, p_chip,
    'estagio/' || v_slug || '-' || v_sufixo,
    '213.199.54.69', 1883, 'offline'::public.status_dispositivo
  )
  returning id into v_device_id;

  insert into public.projetos_enviados (user_id, device_id, projeto, enviado_por)
  values (p_user_id, v_device_id, p_projeto, auth.uid());

  return v_device_id;
end;
$$;

grant execute on function public.enviar_projeto(uuid, text, text, text, text, int, int, text)
  to authenticated;

/**
 * Desfaz um envio.
 *
 * Apaga o dispositivo junto, porque um aparelho sem projeto associado é lixo
 * que a pessoa não sabe de onde veio. Se ela já gravou uma placa com esse
 * token, a placa passa a receber "token invalido" — que é o comportamento
 * certo, e a tela avisa antes.
 */
create or replace function public.desfazer_envio(p_user_id uuid, p_projeto text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device_id uuid;
begin
  if not public.eh_admin() then
    raise exception 'apenas administradores desfazem envios';
  end if;

  select device_id into v_device_id from public.projetos_enviados
   where user_id = p_user_id and projeto = p_projeto;

  delete from public.projetos_enviados
   where user_id = p_user_id and projeto = p_projeto;

  if v_device_id is not null then
    delete from public.devices where id = v_device_id;
  end if;

  return found;
end;
$$;

grant execute on function public.desfazer_envio(uuid, text) to authenticated;

/**
 * As contas, com quantos aparelhos e quais projetos cada uma tem.
 *
 * Uma função em vez de o painel montar três consultas: a contagem por conta
 * exige agregação, e fazer isso no cliente traria a tabela inteira de devices
 * para o navegador só para contar linhas.
 */
create or replace function public.listar_contas()
returns table (
  id        uuid,
  email     text,
  nome      text,
  admin     boolean,
  criado_em timestamptz,
  aparelhos bigint,
  projetos  text[]
)
language sql
security definer
stable
set search_path = public
as $$
  select p.id, p.email, p.nome, p.admin, p.criado_em,
         (select count(*) from public.devices d where d.user_id = p.id),
         coalesce(
           (select array_agg(e.projeto order by e.criado_em)
              from public.projetos_enviados e where e.user_id = p.id),
           '{}'::text[]
         )
    from public.profiles p
   where public.eh_admin()
   order by p.criado_em;
$$;

grant execute on function public.listar_contas() to authenticated;

-- --------------------------- a mesma checagem ------------------------------

do $$
declare n int;
begin
  select count(*) into n
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public'
     and p.proname in ('eh_admin', 'enviar_projeto', 'desfazer_envio', 'listar_contas');
  if n <> 4 then
    raise exception 'esperava 4 funcoes novas, encontrei %', n;
  end if;

  if not exists (select 1 from public.profiles where admin) then
    raise exception 'nenhum administrador definido: a rota /contas ficaria inacessivel';
  end if;
end $$;
