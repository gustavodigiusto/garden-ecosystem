-- =============================================================
-- 0004_clinical.sql — prontuário
--
-- Guarda de 20 anos (CFM 1.821/2007). Registro assinado é
-- IMUTÁVEL: correção vira adendo, nunca UPDATE.
-- Nada aqui é legível pelo paciente diretamente — só pela view
-- do portal, definida em 0005.
-- =============================================================

create schema if not exists clinical;

-- -------------------------------------------------------------
-- Encontro clínico em SOAP
-- -------------------------------------------------------------
create table clinical.encounter (
  id             uuid primary key default gen_random_uuid(),
  person_id      uuid not null references core.person(id),
  appointment_id uuid references scheduling.appointment(id),
  occurred_at    timestamptz not null,
  modality       text not null check (modality in ('online','presencial')),
  duration_min   int check (duration_min > 0),
  subjective     text,
  objective      text,
  assessment     text,
  plan           text,
  tags           text[] not null default '{}',
  shared_summary text,          -- o que o paciente pode ver; nulo = nada
  signed_at      timestamptz,   -- assinado = imutável
  created_at     timestamptz not null default now()
);

create index encounter_person_idx on clinical.encounter (person_id, occurred_at desc);

comment on column clinical.encounter.shared_summary is
  'Texto escrito por você para o paciente ler no portal. O paciente NUNCA lê '
  'subjective/objective/assessment/plan — raciocínio clínico não é material de portal.';

-- -------------------------------------------------------------
-- Imutabilidade do registro assinado
-- -------------------------------------------------------------
create or replace function clinical.block_signed_update()
  returns trigger
  language plpgsql
as $$
begin
  if old.signed_at is not null then
    -- permitido apenas acrescentar/ajustar o resumo compartilhado
    if row(new.person_id, new.appointment_id, new.occurred_at, new.modality,
           new.duration_min, new.subjective, new.objective, new.assessment,
           new.plan, new.signed_at)
       is distinct from
       row(old.person_id, old.appointment_id, old.occurred_at, old.modality,
           old.duration_min, old.subjective, old.objective, old.assessment,
           old.plan, old.signed_at)
    then
      raise exception
        'Encontro % ja assinado em %. Correcao deve ser feita por adendo '
        '(clinical.encounter_amendment), nunca por UPDATE.',
        old.id, old.signed_at
        using errcode = 'restrict_violation';
    end if;
  end if;
  return new;
end;
$$;

create trigger encounter_immutable_after_signing
  before update on clinical.encounter
  for each row execute function clinical.block_signed_update();

create or replace function clinical.block_signed_delete()
  returns trigger
  language plpgsql
as $$
begin
  raise exception 'Registro clinico nao pode ser excluido (guarda de 20 anos).'
    using errcode = 'restrict_violation';
end;
$$;

create trigger encounter_no_delete
  before delete on clinical.encounter
  for each row execute function clinical.block_signed_delete();

-- -------------------------------------------------------------
-- Adendo: a única forma de corrigir um registro assinado
-- -------------------------------------------------------------
create table clinical.encounter_amendment (
  id           uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references clinical.encounter(id),
  text         text not null check (length(btrim(text)) > 0),
  created_at   timestamptz not null default now()
);

create index amendment_encounter_idx
  on clinical.encounter_amendment (encounter_id, created_at);

-- -------------------------------------------------------------
-- Exames
--
-- Guardamos MEDIDA. Não guardamos interpretação automática,
-- score nem classificação gerada por software — essa fronteira
-- é o que mantém o sistema fora da categoria de dispositivo
-- médico (04-juridico-conformidade.md §7).
-- -------------------------------------------------------------
create table clinical.lab_result (
  id           uuid primary key default gen_random_uuid(),
  person_id    uuid not null references core.person(id),
  collected_on date not null,
  name         text not null,
  value        numeric,
  value_text   text,
  unit         text,
  ref_range    text,
  source_file  text,                    -- caminho no Storage privado
  created_at   timestamptz not null default now()
);

create index lab_result_person_idx on clinical.lab_result (person_id, collected_on desc);
create index lab_result_name_idx   on clinical.lab_result (person_id, name, collected_on desc);

create table clinical.prescription (
  id         uuid primary key default gen_random_uuid(),
  person_id  uuid not null references core.person(id),
  name       text not null,
  dose       text,
  frequency  text,
  started_on date,
  ended_on   date,
  active     boolean generated always as (ended_on is null) stored,
  created_at timestamptz not null default now()
);

create index prescription_person_idx on clinical.prescription (person_id) where ended_on is null;

-- -------------------------------------------------------------
-- Formulário pré-consulta (enviado por e-mail na 1ª visita)
-- -------------------------------------------------------------
create table clinical.intake_form (
  id             uuid primary key default gen_random_uuid(),
  person_id      uuid not null references core.person(id) on delete cascade,
  appointment_id uuid references scheduling.appointment(id),
  token          text unique not null,
  answers        jsonb,
  submitted_at   timestamptz,
  expires_at     timestamptz not null,
  created_at     timestamptz not null default now()
);

create index intake_token_idx on clinical.intake_form (token) where submitted_at is null;

-- -------------------------------------------------------------
-- Auditoria de escrita. Leitura é registrada pela aplicação:
-- o Postgres não dispara trigger em SELECT.
-- -------------------------------------------------------------
create or replace function clinical.audit_write()
  returns trigger
  language plpgsql
  security definer
  set search_path = core, clinical, auth, pg_temp
as $$
begin
  insert into core.audit_log (actor_id, action, resource, resource_id)
  values (auth.uid(),
          lower(tg_op),
          tg_table_schema || '.' || tg_table_name,
          case when tg_op = 'DELETE' then old.id else new.id end);
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger encounter_audit      after insert or update on clinical.encounter
  for each row execute function clinical.audit_write();
create trigger lab_result_audit     after insert or update on clinical.lab_result
  for each row execute function clinical.audit_write();
create trigger prescription_audit   after insert or update on clinical.prescription
  for each row execute function clinical.audit_write();
create trigger amendment_audit      after insert on clinical.encounter_amendment
  for each row execute function clinical.audit_write();
