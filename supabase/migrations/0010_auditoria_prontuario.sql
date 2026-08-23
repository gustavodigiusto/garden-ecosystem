-- =============================================================
-- 0010_auditoria_prontuario.sql — conserta a trilha de auditoria
--
-- Dois defeitos do 0004, encontrados ao construir a Fase 2:
--
-- 1. O gatilho gravava lower(tg_op) — 'insert' — mas
--    core.audit_log.action só aceita ('read','create','update',
--    'delete'). Resultado: TODO insert em clinical.* falhava com
--    violação de check na tabela de auditoria. O prontuário era
--    inescrevível e ninguém tinha percebido porque nada escrevia
--    nele ainda.
--
-- 2. O ator vinha de auth.uid(), que é NULL quando quem escreve é
--    o service_role — isto é, o servidor da aplicação, que é como
--    todo o Garden OS escreve. A trilha registrava a ação sem
--    dizer quem fez. Auditoria sem ator não é auditoria.
--
-- A correção do (2): a aplicação manda o cabeçalho `x-ator-id`
-- com o id do usuário logado. O PostgREST expõe os cabeçalhos do
-- pedido em current_setting('request.headers'), então o gatilho
-- resolve o ator sem que a aplicação precise inserir nada por
-- conta própria — um só caminho de escrita, impossível de
-- esquecer.
-- =============================================================

-- -------------------------------------------------------------
-- Quem está agindo: o usuário autenticado, ou o id que o servidor
-- declarou no cabeçalho. Nunca estoura — auditoria não pode ser o
-- motivo de uma escrita clínica falhar.
-- -------------------------------------------------------------
create or replace function core.ator_do_pedido()
  returns uuid
  language plpgsql
  stable
  security definer
  set search_path = core, auth, pg_temp
as $$
declare
  v_cabecalho text;
begin
  if auth.uid() is not null then
    return auth.uid();
  end if;

  v_cabecalho := nullif(
    current_setting('request.headers', true)::json ->> 'x-ator-id', '');

  return v_cabecalho::uuid;
exception
  when others then
    return null;   -- cabeçalho ausente, torto ou fora do PostgREST
end;
$$;

comment on function core.ator_do_pedido is
  'Ator da escrita corrente. O service_role não tem auth.uid(): quem o usa '
  'declara o ator em x-ator-id (ver serverDbComoAtor em src/lib/supabase.ts).';

-- -------------------------------------------------------------
-- Gatilho de auditoria, agora com o verbo que o check aceita
-- -------------------------------------------------------------
create or replace function clinical.audit_write()
  returns trigger
  language plpgsql
  security definer
  set search_path = core, clinical, auth, pg_temp
as $$
begin
  insert into core.audit_log (actor_id, action, resource, resource_id)
  values (core.ator_do_pedido(),
          case tg_op
            when 'INSERT' then 'create'
            when 'UPDATE' then 'update'
            when 'DELETE' then 'delete'
          end,
          tg_table_schema || '.' || tg_table_name,
          case when tg_op = 'DELETE' then old.id else new.id end);
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

-- -------------------------------------------------------------
-- Leitura de prontuário: o Postgres não dispara gatilho em
-- SELECT, então quem registra é a aplicação. A função existe para
-- que ela não precise de INSERT direto em core.audit_log.
-- -------------------------------------------------------------
create or replace function core.registrar_leitura(
  p_resource    text,
  p_resource_id uuid,
  p_detail      jsonb default '{}'::jsonb
) returns void
  language sql
  volatile
  security definer
  set search_path = core, pg_temp
as $$
  insert into core.audit_log (actor_id, action, resource, resource_id, detail)
  values (core.ator_do_pedido(), 'read', p_resource, p_resource_id, p_detail);
$$;

grant execute on function core.ator_do_pedido()                    to authenticated, service_role;
grant execute on function core.registrar_leitura(text, uuid, jsonb) to authenticated, service_role;

-- -------------------------------------------------------------
-- Verificação: o insert em clinical.encounter volta a passar.
-- Roda contra uma pessoa descartável e desfaz tudo no fim.
-- -------------------------------------------------------------
do $$
declare
  v_person uuid;
  v_enc    uuid;
  v_acao   text;
begin
  insert into core.person (full_name, stage)
  values ('__verificacao_0010__', 'lead')
  returning id into v_person;

  insert into clinical.encounter (person_id, occurred_at, modality, subjective)
  values (v_person, now(), 'online', 'verificacao')
  returning id into v_enc;

  select action into v_acao
  from core.audit_log
  where resource = 'clinical.encounter' and resource_id = v_enc
  order by at desc limit 1;

  if v_acao is distinct from 'create' then
    raise exception 'Auditoria de insert gravou "%" em vez de "create".', v_acao;
  end if;

  -- clinical.encounter não se apaga (gatilho do 0004): o rollback
  -- do bloco é feito por exceção controlada logo abaixo.
  raise notice 'Auditoria de prontuario: OK.';
  raise exception using errcode = 'restrict_violation',
        message = '__desfazer_verificacao_0010__';
exception
  when restrict_violation then
    if sqlerrm <> '__desfazer_verificacao_0010__' then
      raise;
    end if;
end $$;
