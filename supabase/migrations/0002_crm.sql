-- =============================================================
-- 0002_crm.sql — relacionamento e cadência de contato
-- Sucede o Care-Tracker (localStorage). Dado de marketing:
-- NUNCA misturar com o schema clinical.
-- =============================================================

create schema if not exists crm;

create table crm.relationship (
  person_id       uuid primary key references core.person(id) on delete cascade,
  frequency_days  int check (frequency_days > 0),   -- nulo = sem cadência
  last_contact_at timestamptz,
  paused          boolean not null default false,
  notes           text,
  updated_at      timestamptz not null default now()
);

create trigger relationship_touch
  before update on crm.relationship
  for each row execute function core.touch_updated_at();

create table crm.interaction (
  id          uuid primary key default gen_random_uuid(),
  person_id   uuid not null references core.person(id) on delete cascade,
  type        text not null
              check (type in ('CONSULTA','WHATSAPP','EXAME','LIGACAO','EMAIL')),
  occurred_at timestamptz not null,
  notes       text,
  created_at  timestamptz not null default now()
);

create index interaction_person_date_idx
  on crm.interaction (person_id, occurred_at desc);

-- -------------------------------------------------------------
-- next_contact_at e status são DERIVADOS, nunca armazenados.
--
-- Não usamos coluna gerada porque `timestamptz + interval` é
-- STABLE, não IMMUTABLE (depende de TimeZone), e o Postgres
-- recusa expressões não-imutáveis em GENERATED ... STORED.
-- Além disso, estado derivado do relógio que fosse armazenado
-- passaria a mentir assim que o tempo andasse.
-- -------------------------------------------------------------
create view crm.relationship_status
  with (security_invoker = true)
as
select
  r.person_id,
  p.full_name,
  p.stage,
  r.frequency_days,
  r.last_contact_at,
  r.paused,
  case
    when r.frequency_days is null then null
    else r.last_contact_at + make_interval(days => r.frequency_days)
  end as next_contact_at,
  case
    when r.paused or r.frequency_days is null then 'PAUSADO'
    when r.last_contact_at is null            then 'SEM_CONTATO'
    when r.last_contact_at + make_interval(days => r.frequency_days) < now()
         then 'ATRASADO'
    when r.last_contact_at + make_interval(days => r.frequency_days)
         < now() + interval '2 days' then 'ATENCAO'
    else 'EM_DIA'
  end as status
from crm.relationship r
join core.person p on p.id = r.person_id;

comment on view crm.relationship_status is
  'Porta da lógica do Care-Tracker (usePatients.ts:144-167) para o banco. '
  'O status nunca é gravado — é recalculado a cada leitura.';

-- -------------------------------------------------------------
-- Toda interação registrada atualiza a última data de contato.
-- Só avança: registrar uma interação antiga não retrocede o
-- relógio da cadência.
-- -------------------------------------------------------------
create or replace function crm.sync_last_contact()
  returns trigger
  language plpgsql
  security definer
  set search_path = crm, core, pg_temp
as $$
begin
  insert into crm.relationship (person_id, last_contact_at)
  values (new.person_id, new.occurred_at)
  -- em ON CONFLICT, a linha existente é referenciada pelo nome da
  -- tabela sem qualificação de schema
  on conflict (person_id) do update
    set last_contact_at = greatest(
          coalesce(relationship.last_contact_at, excluded.last_contact_at),
          excluded.last_contact_at);
  return new;
end;
$$;

create trigger interaction_syncs_last_contact
  after insert on crm.interaction
  for each row execute function crm.sync_last_contact();
