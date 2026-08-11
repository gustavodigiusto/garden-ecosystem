-- ========================================================
-- 0008_service_role.sql - corrige omissao do 0006
--
-- O 0006 concedeu acesso aos schemas para `anon` e
-- `authenticated` e ESQUECEU do `service_role`, que e o papel
-- usado por todo codigo de servidor (importador, Route
-- Handler, webhook). Sintoma: "permission denied for schema
-- core" mesmo com a RLS correta.
--
-- A causa vale ficar registrada:
--   `service_role` tem BYPASSRLS, que ignora as POLITICAS de
--   RLS. BYPASSRLS nao ignora GRANT. Sao camadas separadas.
--   No schema `public` o Supabase concede tudo por padrao;
--   em schema customizado, nada.
--
-- Linhas curtas de proposito: este arquivo e colado em
-- editores que quebram linha e corrompem identificadores.
-- ========================================================

grant usage on schema core        to service_role;
grant usage on schema crm         to service_role;
grant usage on schema scheduling  to service_role;
grant usage on schema clinical    to service_role;
grant usage on schema content     to service_role;

grant all on all tables in schema core       to service_role;
grant all on all tables in schema crm        to service_role;
grant all on all tables in schema scheduling to service_role;
grant all on all tables in schema clinical   to service_role;
grant all on all tables in schema content    to service_role;

grant all on all sequences in schema core       to service_role;
grant all on all sequences in schema crm        to service_role;
grant all on all sequences in schema scheduling to service_role;
grant all on all sequences in schema clinical   to service_role;
grant all on all sequences in schema content    to service_role;

grant all on all functions in schema core       to service_role;
grant all on all functions in schema crm        to service_role;
grant all on all functions in schema scheduling to service_role;
grant all on all functions in schema clinical   to service_role;
grant all on all functions in schema content    to service_role;

-- Tabelas criadas por migracoes futuras herdam o acesso,
-- para que este esquecimento nao se repita.
alter default privileges in schema core
  grant all on tables to service_role;
alter default privileges in schema crm
  grant all on tables to service_role;
alter default privileges in schema scheduling
  grant all on tables to service_role;
alter default privileges in schema clinical
  grant all on tables to service_role;
alter default privileges in schema content
  grant all on tables to service_role;

alter default privileges in schema core
  grant all on sequences to service_role;
alter default privileges in schema crm
  grant all on sequences to service_role;
alter default privileges in schema scheduling
  grant all on sequences to service_role;
alter default privileges in schema clinical
  grant all on sequences to service_role;
alter default privileges in schema content
  grant all on sequences to service_role;

-- --------------------------------------------------------
-- Verificacao
-- --------------------------------------------------------
do $$
declare
  v_faltando text;
begin
  select string_agg(n.nspname, ', ' order by n.nspname)
    into v_faltando
  from pg_namespace n
  where n.nspname in
        ('core','crm','scheduling','clinical','content')
    and not has_schema_privilege(
          'service_role', n.nspname, 'usage');

  if v_faltando is not null then
    raise exception
      'service_role ainda sem USAGE em: %', v_faltando;
  end if;

  select string_agg(
           format('%s.%s', n.nspname, c.relname), ', ')
    into v_faltando
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in
        ('core','crm','scheduling','clinical','content')
    and c.relkind = 'r'
    and not has_table_privilege('service_role', c.oid, 'insert');

  if v_faltando is not null then
    raise exception
      'service_role sem INSERT em: %', v_faltando;
  end if;

  raise notice 'service_role: acesso concedido. OK.';
end $$;
