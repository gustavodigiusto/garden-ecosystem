-- =============================================================
-- 0007_verificacao.sql — trava de segurança
--
-- Falha a migração inteira se algo essencial estiver frouxo.
-- É barato de rodar e cobre a falha mais comum e mais cara:
-- criar política de RLS sem habilitar RLS na tabela — a
-- política fica inerte e a tabela, aberta, sem nenhum sinal.
-- =============================================================

do $$
declare
  v_faltando text;
begin
  -- 1. Toda tabela dos schemas do Garden precisa de RLS habilitada
  select string_agg(format('%s.%s', n.nspname, c.relname), ', ' order by n.nspname, c.relname)
    into v_faltando
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('core','crm','scheduling','clinical','content')
    and c.relkind = 'r'
    and not c.relrowsecurity;

  if v_faltando is not null then
    raise exception 'RLS DESABILITADA em: %', v_faltando;
  end if;

  -- 2. Toda tabela com RLS precisa de ao menos uma política.
  --    RLS sem política nega tudo — seguro, porém quase sempre
  --    é esquecimento, e quebra a aplicação em silêncio.
  select string_agg(format('%s.%s', n.nspname, c.relname), ', ' order by n.nspname, c.relname)
    into v_faltando
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('core','crm','scheduling','clinical','content')
    and c.relkind = 'r'
    and c.relrowsecurity
    and not exists (select 1 from pg_policy p where p.polrelid = c.oid);

  if v_faltando is not null then
    raise exception 'RLS habilitada mas SEM POLITICA em: %', v_faltando;
  end if;

  -- 3. Nenhuma tabela de clinical pode ter política para paciente.
  --    O acesso do paciente é exclusivamente pela view
  --    content.patient_timeline.
  select string_agg(format('%s (%s)', c.relname, p.polname), ', ')
    into v_faltando
  from pg_policy p
  join pg_class c on c.oid = p.polrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'clinical'
    and p.polname not like 'medico%';

  if v_faltando is not null then
    raise exception
      'Politica nao-medico em clinical: %. O paciente le apenas '
      'content.patient_timeline.', v_faltando;
  end if;

  -- 4. A regra do jardim: nada de streak, points ou level
  select string_agg(format('%s.%s.%s', n.nspname, c.relname, a.attname), ', ')
    into v_faltando
  from pg_attribute a
  join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'content'
    and c.relkind = 'r'
    and a.attnum > 0
    and not a.attisdropped
    and a.attname ~ '(streak|points|level|score)';

  if v_faltando is not null then
    raise exception
      'Coluna proibida em content: %. O progresso nunca regride — '
      'ver Garden/docs/08-jornada-educativa.md §1.', v_faltando;
  end if;

  -- 5. A trava contra reserva dupla precisa existir
  if not exists (
    select 1 from pg_constraint
    where conname = 'no_double_booking'
      and conrelid = 'scheduling.appointment'::regclass
  ) then
    raise exception 'Restricao no_double_booking ausente em scheduling.appointment.';
  end if;

  raise notice 'Verificacao de seguranca: OK.';
end $$;
