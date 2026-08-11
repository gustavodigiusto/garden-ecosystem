-- =============================================================
-- 0003_scheduling.sql — disponibilidade, agendamentos, espera
-- ver Garden/docs/03-agenda.md
-- =============================================================

create schema if not exists scheduling;

-- -------------------------------------------------------------
-- Regras de disponibilidade (weekday: 0=domingo … 6=sábado)
--
-- Modalidade 'presencial' pressupõe que a sala da Livance já
-- esteja reservada para o bloco. A interface DEVE avisar disso
-- ao criar ou editar a regra — é o único ponto de falha humana
-- do desenho (03-agenda.md §2).
-- -------------------------------------------------------------
create table scheduling.availability_rule (
  id             uuid primary key default gen_random_uuid(),
  weekday        int  not null check (weekday between 0 and 6),
  start_time     time not null,
  end_time       time not null,
  modality       text not null check (modality in ('online','presencial')),
  slot_minutes   int  not null default 60 check (slot_minutes between 15 and 240),
  buffer_minutes int  not null default 0  check (buffer_minutes >= 0),
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  constraint rule_time_order check (end_time > start_time)
);

create index availability_rule_lookup_idx
  on scheduling.availability_rule (weekday, modality) where active;

-- -------------------------------------------------------------
-- Bloqueios: férias, congressos, folgas
-- -------------------------------------------------------------
create table scheduling.blackout (
  id         uuid primary key default gen_random_uuid(),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  reason     text,
  created_at timestamptz not null default now(),
  constraint blackout_range check (ends_at > starts_at)
);

-- expressão em lista de índice exige parênteses duplos
create index blackout_range_idx
  on scheduling.blackout using gist ((tstzrange(starts_at, ends_at)));

-- -------------------------------------------------------------
-- Agendamentos
-- -------------------------------------------------------------
create table scheduling.appointment (
  id             uuid primary key default gen_random_uuid(),
  person_id      uuid not null references core.person(id),
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  modality       text not null check (modality in ('online','presencial')),
  offer_id       text not null,          -- 'avaliacao','avulsa','acompanhamento'
  price_cents    int check (price_cents >= 0),
  payment_status text not null default 'nao_aplicavel'
                 check (payment_status in
                        ('nao_aplicavel','pendente','pago','reembolsado')),
  status         text not null default 'confirmado'
                 check (status in ('confirmado','realizado','cancelado','falta')),
  is_first_visit boolean not null default false,
  patient_note   text,
  cancelled_at   timestamptz,
  created_at     timestamptz not null default now(),
  constraint appointment_range check (ends_at > starts_at)
);

create index appointment_person_idx on scheduling.appointment (person_id, starts_at desc);
create index appointment_when_idx   on scheduling.appointment (starts_at)
  where status in ('confirmado','realizado');

-- -------------------------------------------------------------
-- A LINHA MAIS IMPORTANTE DESTE ARQUIVO
--
-- Impede reserva dupla no banco, não na aplicação. Verificar
-- disponibilidade e depois inserir é uma condição de corrida:
-- dois cliques no mesmo milissegundo passam pela verificação e
-- ambos inserem. Aqui o segundo é rejeitado pelo Postgres.
--
-- A aplicação DEVE tratar o erro 23P01 (exclusion_violation)
-- e responder "esse horário acabou de ser reservado".
-- -------------------------------------------------------------
alter table scheduling.appointment
  add constraint no_double_booking
  exclude using gist ((tstzrange(starts_at, ends_at)) with &&)
  where (status in ('confirmado','realizado'));

-- -------------------------------------------------------------
-- Lista de espera — o que aparece quando a agenda está cheia
-- -------------------------------------------------------------
create table scheduling.waitlist (
  id          uuid primary key default gen_random_uuid(),
  person_id   uuid not null references core.person(id) on delete cascade,
  offer_id    text not null,
  modality    text check (modality in ('online','presencial')),
  preference  text,
  created_at  timestamptz not null default now(),
  notified_at timestamptz,
  resolved    boolean not null default false
);

create index waitlist_open_idx
  on scheduling.waitlist (created_at) where not resolved;

-- -------------------------------------------------------------
-- Cálculo de horários livres
--
-- SECURITY DEFINER de propósito: o visitante anônimo precisa
-- saber QUAIS horários estão livres sem poder ler a tabela de
-- agendamentos — que contém dado de paciente. A função devolve
-- apenas instantes, jamais quem reservou.
--
-- Não considera o Google Calendar: essa camada é aplicada na
-- aplicação, que deve ESCONDER os horários caso a consulta à
-- API falhe (03-agenda.md §5).
-- -------------------------------------------------------------
create or replace function scheduling.free_slots(
  p_from      date,
  p_to        date,
  p_modality  text,
  p_min_notice_hours int default 24,
  p_max_horizon_days int default 60
) returns table (slot_start timestamptz, slot_end timestamptz)
  language sql
  stable
  security definer
  set search_path = scheduling, public, pg_temp
as $$
  with bounds as (
    select
      greatest(p_from, current_date)                         as d_from,
      least(p_to, current_date + p_max_horizon_days)          as d_to,
      now() + make_interval(hours => p_min_notice_hours)      as earliest
  ),
  days as (
    select generate_series(b.d_from, b.d_to, interval '1 day')::date as d
    from bounds b
  ),
  candidates as (
    select
      ((d.d + r.start_time) at time zone 'America/Sao_Paulo')
        + make_interval(mins => g.i * (r.slot_minutes + r.buffer_minutes)) as s,
      r.slot_minutes
    from days d
    join scheduling.availability_rule r
      on r.active
     and r.modality = p_modality
     and r.weekday  = extract(dow from d.d)::int
    cross join lateral generate_series(
      0,
      greatest(
        0,
        (extract(epoch from (r.end_time - r.start_time))::int
          / greatest(60 * (r.slot_minutes + r.buffer_minutes), 1)) - 1
      )
    ) as g(i)
  ),
  slots as (
    select c.s as slot_start,
           c.s + make_interval(mins => c.slot_minutes) as slot_end
    from candidates c
  )
  select s.slot_start, s.slot_end
  from slots s, bounds b
  where s.slot_start >= b.earliest
    and not exists (
      select 1 from scheduling.appointment a
      where a.status in ('confirmado','realizado')
        and tstzrange(a.starts_at, a.ends_at) && tstzrange(s.slot_start, s.slot_end)
    )
    and not exists (
      select 1 from scheduling.blackout bl
      where tstzrange(bl.starts_at, bl.ends_at) && tstzrange(s.slot_start, s.slot_end)
    )
  order by s.slot_start;
$$;

comment on function scheduling.free_slots is
  'Devolve apenas instantes livres. Nunca expõe quem reservou. '
  'A camada Google Calendar free/busy é aplicada na aplicação.';
