-- =============================================================
-- 0001_core.sql — identidade, consentimento, eventos e auditoria
-- Garden OS · ver Garden/docs/02-modelo-de-dados.md
-- =============================================================

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create schema if not exists core;

-- -------------------------------------------------------------
-- A espinha: uma pessoa, um id, do primeiro clique ao prontuário
-- -------------------------------------------------------------
create table core.person (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null check (length(btrim(full_name)) > 0),
  email         text,
  phone         text,
  birth_date    date,
  cpf           text,                       -- só quando houver prontuário
  stage         text not null default 'lead'
                check (stage in ('lead','agendado','ativo','inativo','arquivado')),
  source        text,                       -- 'instagram','indicacao','organico'
  source_detail text,                       -- utm, ou 'caretracker:<id>' na importação
  referred_by   uuid references core.person(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index person_email_uniq
  on core.person (lower(email)) where email is not null;
create unique index person_source_detail_uniq
  on core.person (source_detail) where source_detail is not null;
create index person_stage_idx on core.person (stage);
create index person_referred_by_idx on core.person (referred_by);

comment on column core.person.stage is
  'Estágio de relacionamento (marketing). NÃO governa retenção de prontuário: '
  'registro clínico é guardado por 20 anos independentemente do estágio.';

-- -------------------------------------------------------------
-- Ligação entre o login do Supabase e o papel na aplicação
-- -------------------------------------------------------------
create table core.app_user (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null check (role in ('medico','paciente')),
  person_id  uuid references core.person(id),   -- nulo para o médico
  created_at timestamptz not null default now(),
  constraint paciente_precisa_de_person
    check (role <> 'paciente' or person_id is not null)
);

create index app_user_person_idx on core.app_user (person_id);

-- -------------------------------------------------------------
-- Consentimento LGPD: um registro por finalidade, revogável
-- -------------------------------------------------------------
create table core.consent (
  id           uuid primary key default gen_random_uuid(),
  person_id    uuid not null references core.person(id) on delete cascade,
  purpose      text not null
               check (purpose in ('dados_saude','comunicacao_marketing','termos_de_uso')),
  granted      boolean not null,
  granted_at   timestamptz not null default now(),
  ip_address   inet,
  text_version text not null
);

create index consent_person_purpose_idx on core.consent (person_id, purpose, granted_at desc);

comment on table core.consent is
  'Append-only: revogar é inserir uma linha com granted=false, nunca atualizar a '
  'anterior. O histórico de consentimento é a prova de conformidade.';

-- -------------------------------------------------------------
-- Eventos de domínio: append-only
-- -------------------------------------------------------------
create table core.domain_events (
  id          bigserial primary key,
  occurred_at timestamptz not null default now(),
  event_type  text not null,
  person_id   uuid references core.person(id),
  actor       text not null default 'sistema',
  payload     jsonb not null default '{}'::jsonb
);

create index domain_events_type_idx   on core.domain_events (event_type, occurred_at desc);
create index domain_events_person_idx on core.domain_events (person_id, occurred_at desc);

-- -------------------------------------------------------------
-- Trilha de auditoria (leitura e escrita de prontuário)
-- -------------------------------------------------------------
create table core.audit_log (
  id          bigserial primary key,
  at          timestamptz not null default now(),
  actor_id    uuid,
  action      text not null check (action in ('read','create','update','delete')),
  resource    text not null,
  resource_id uuid,
  detail      jsonb
);

create index audit_log_resource_idx on core.audit_log (resource, resource_id, at desc);
create index audit_log_actor_idx    on core.audit_log (actor_id, at desc);

-- -------------------------------------------------------------
-- Funções auxiliares
--   SECURITY DEFINER de propósito: são chamadas de dentro das
--   políticas de RLS e não podem depender de RLS para funcionar,
--   sob pena de recursão infinita.
-- -------------------------------------------------------------
create or replace function core.app_role()
  returns text
  language sql
  stable
  security definer
  set search_path = core, auth, pg_temp
as $$
  select u.role from core.app_user u where u.user_id = auth.uid();
$$;

create or replace function core.is_medico()
  returns boolean
  language sql
  stable
  security definer
  set search_path = core, auth, pg_temp
as $$
  select exists (
    select 1 from core.app_user u
    where u.user_id = auth.uid() and u.role = 'medico'
  );
$$;

create or replace function core.current_person_id()
  returns uuid
  language sql
  stable
  security definer
  set search_path = core, auth, pg_temp
as $$
  select u.person_id from core.app_user u where u.user_id = auth.uid();
$$;

-- -------------------------------------------------------------
-- updated_at automático
-- -------------------------------------------------------------
create or replace function core.touch_updated_at()
  returns trigger
  language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger person_touch
  before update on core.person
  for each row execute function core.touch_updated_at();

-- -------------------------------------------------------------
-- Publicação de evento de domínio
-- -------------------------------------------------------------
create or replace function core.publish_event(
  p_event_type text,
  p_person_id  uuid default null,
  p_actor      text default 'sistema',
  p_payload    jsonb default '{}'::jsonb
) returns bigint
  language sql
  volatile
  security definer
  set search_path = core, pg_temp
as $$
  insert into core.domain_events (event_type, person_id, actor, payload)
  values (p_event_type, p_person_id, p_actor, p_payload)
  returning id;
$$;
