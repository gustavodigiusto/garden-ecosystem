-- =============================================================
-- verificar-ciclo-prontuario.sql — NÃO é migração, não altera nada
--
-- Exerce o ciclo do prontuário de ponta a ponta contra o banco
-- real: registrar → assinar → tentar editar → adendo → tentar
-- apagar. Cole no SQL Editor e rode. É idempotente porque não
-- deixa nada para trás: tudo acontece dentro de um bloco com
-- EXCEPTION, que é uma subtransação, e o bloco termina com uma
-- exceção controlada que desfaz até a pessoa descartável.
--
-- Por que em SQL e não num script Node: clinical.encounter não
-- pode ser apagado (guarda de 20 anos, gatilho encounter_no_delete).
-- Um teste feito pela API deixaria um encontro falso permanente no
-- prontuário de produção. Aqui nada sobrevive ao rollback.
--
-- A lição do 0004, aplicada: uma restrição que nunca foi exercida
-- não é uma restrição verificada. Os gatilhos de imutabilidade
-- foram escritos em julho e ninguém nunca os fez disparar.
--
-- Esperado no painel de mensagens: sete linhas "ok" e
-- "CICLO DO PRONTUARIO: OK."
-- =============================================================

do $$
declare
  v_person uuid;
  v_enc    uuid;
  v_amend  uuid;
  v_acao   text;
  v_falhou boolean;
begin
  ------------------------------------------------------------------
  insert into core.person (full_name, stage)
  values ('__verificacao_ciclo__', 'lead')
  returning id into v_person;
  raise notice '1/7 pessoa descartavel criada';

  ------------------------------------------------------------------
  -- Registrar: o INSERT que falhava antes da 0010
  ------------------------------------------------------------------
  insert into clinical.encounter
    (person_id, occurred_at, modality, subjective, objective, assessment, plan)
  values
    (v_person, now(), 'presencial', 'S de teste', 'O de teste',
     'A de teste', 'P de teste')
  returning id into v_enc;

  select action into v_acao from core.audit_log
   where resource = 'clinical.encounter' and resource_id = v_enc
   order by at desc limit 1;
  if v_acao is distinct from 'create' then
    raise exception '2/7 auditoria gravou "%" em vez de "create" no insert', v_acao;
  end if;
  raise notice '2/7 registrar: ok (auditoria = create)';

  ------------------------------------------------------------------
  -- Editar ANTES de assinar: tem que passar. Rascunho é rascunho.
  ------------------------------------------------------------------
  update clinical.encounter set assessment = 'A corrigido antes de assinar'
   where id = v_enc;
  raise notice '3/7 editar antes de assinar: ok';

  ------------------------------------------------------------------
  update clinical.encounter set signed_at = now() where id = v_enc;
  raise notice '4/7 assinar: ok';

  ------------------------------------------------------------------
  -- Editar DEPOIS de assinar: tem que falhar. Este é o teste que
  -- importa — se passar, o prontuário é adulteravel e o sistema
  -- não serve para uso clínico.
  ------------------------------------------------------------------
  v_falhou := false;
  begin
    update clinical.encounter set assessment = 'adulterado' where id = v_enc;
  exception
    when restrict_violation then v_falhou := true;
  end;
  if not v_falhou then
    raise exception
      '5/7 FURO GRAVE: registro assinado aceitou UPDATE. '
      'O gatilho encounter_immutable_after_signing nao esta valendo.';
  end if;
  raise notice '5/7 editar apos assinar: bloqueado, como deve ser';

  ------------------------------------------------------------------
  -- Adendo: a única forma legítima de corrigir o que foi assinado
  ------------------------------------------------------------------
  insert into clinical.encounter_amendment (encounter_id, text)
  values (v_enc, 'Adendo de verificacao.')
  returning id into v_amend;

  select action into v_acao from core.audit_log
   where resource = 'clinical.encounter_amendment' and resource_id = v_amend
   order by at desc limit 1;
  if v_acao is distinct from 'create' then
    raise exception '6/7 auditoria do adendo gravou "%" em vez de "create"', v_acao;
  end if;
  raise notice '6/7 adendo: ok (auditoria = create)';

  ------------------------------------------------------------------
  -- Apagar: tem que falhar. Guarda de 20 anos, CFM 1.821/2007.
  ------------------------------------------------------------------
  v_falhou := false;
  begin
    delete from clinical.encounter where id = v_enc;
  exception
    when restrict_violation then v_falhou := true;
  end;
  if not v_falhou then
    raise exception '7/7 FURO GRAVE: registro clinico aceitou DELETE.';
  end if;
  raise notice '7/7 apagar: bloqueado, como deve ser';

  ------------------------------------------------------------------
  raise notice 'CICLO DO PRONTUARIO: OK. Nada foi gravado.';
  raise exception using errcode = 'restrict_violation',
        message = '__desfazer_verificacao_ciclo__';
exception
  when restrict_violation then
    if sqlerrm <> '__desfazer_verificacao_ciclo__' then
      raise;
    end if;
end $$;
