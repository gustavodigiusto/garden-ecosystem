-- =============================================================
-- 0005_content.sql — materiais, trilhas educativas e O JARDIM
-- ver Garden/docs/08-jornada-educativa.md
--
-- REGRA QUE GOVERNA ESTE ARQUIVO:
--   O progresso nunca regride. A trilha espera pelo paciente.
--
-- Por isso NÃO existem, e não devem ser adicionadas, colunas
-- de streak, points ou level — e não existe tabela de estado
-- do jardim. A garantia mora na estrutura, não na disciplina
-- de quem escrever o código depois.
-- =============================================================

create schema if not exists content;

-- -------------------------------------------------------------
-- Materiais avulsos e handouts
-- -------------------------------------------------------------
create table content.material (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  title      text not null,
  body       text,
  file_path  text,
  visibility text not null default 'privado'
             check (visibility in ('publico','paciente','privado')),
  tags       text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table content.assignment (
  id          uuid primary key default gen_random_uuid(),
  person_id   uuid not null references core.person(id) on delete cascade,
  material_id uuid not null references content.material(id),
  assigned_at timestamptz not null default now(),
  viewed_at   timestamptz,
  unique (person_id, material_id)
);

-- -------------------------------------------------------------
-- Trilhas e módulos
-- -------------------------------------------------------------
create table content.track (
  id              uuid primary key default gen_random_uuid(),
  slug            text unique not null,
  title           text not null,
  summary         text,
  species         text,      -- espécie da planta no jardim (tema visual)
  suggested_weeks int check (suggested_weeks > 0),  -- sugestão, JAMAIS prazo
  published       boolean not null default false,
  created_at      timestamptz not null default now()
);

comment on column content.track.suggested_weeks is
  'Sugestão de ritmo, exibida como informação ("a maioria faz em X semanas"). '
  'NUNCA como prazo, cobrança ou indicador de atraso.';

create table content.module (
  id            uuid primary key default gen_random_uuid(),
  track_id      uuid not null references content.track(id) on delete cascade,
  position      int  not null check (position > 0),
  title         text not null,
  body          text,                                    -- conteúdo educativo
  practice      text,                                    -- o que fazer
  practice_days int check (practice_days > 0),
  milestone     text not null,                           -- o que aprendeu sobre si
  unique (track_id, position)
);

comment on column content.module.milestone is
  'Descreve o que a pessoa aprendeu sobre si mesma — não quantos dias registrou. '
  'Cada marco alcançado vira uma planta no jardim.';

-- -------------------------------------------------------------
-- Inscrição — atribuída POR VOCÊ na consulta, nunca escolhida
-- num catálogo nem sugerida automaticamente a partir de exame
-- (fronteira regulatória, 04-juridico §7)
-- -------------------------------------------------------------
create table content.enrollment (
  id           uuid primary key default gen_random_uuid(),
  person_id    uuid not null references core.person(id) on delete cascade,
  track_id     uuid not null references content.track(id),
  assigned_by  text not null default 'medico',
  assigned_at  timestamptz not null default now(),
  started_at   timestamptz,
  completed_at timestamptz,
  unique (person_id, track_id)
);

-- -------------------------------------------------------------
-- Progresso por módulo
-- -------------------------------------------------------------
create table content.module_progress (
  id                  uuid primary key default gen_random_uuid(),
  enrollment_id       uuid not null references content.enrollment(id) on delete cascade,
  module_id           uuid not null references content.module(id),
  opened_at           timestamptz,
  practice_started_at timestamptz,
  completed_at        timestamptz,
  reflection          text,
  unique (enrollment_id, module_id)
);

create index module_progress_done_idx
  on content.module_progress (enrollment_id) where completed_at is not null;

-- -------------------------------------------------------------
-- MARCO ALCANÇADO NUNCA É REVOGADO
--
-- Este gatilho é a tradução da regra do §1 em código. Sem ele,
-- um bug de aplicação poderia zerar o jardim de um paciente —
-- exatamente o que o produto promete que não acontece.
-- -------------------------------------------------------------
create or replace function content.milestones_never_revoke()
  returns trigger
  language plpgsql
as $$
begin
  if old.completed_at is not null and new.completed_at is null then
    raise exception
      'Marco alcancado nao pode ser revogado (modulo %). O progresso nunca '
      'regride: a trilha espera pelo paciente.', old.module_id
      using errcode = 'restrict_violation';
  end if;
  return new;
end;
$$;

create trigger module_progress_never_regresses
  before update on content.module_progress
  for each row execute function content.milestones_never_revoke();

-- -------------------------------------------------------------
-- Registro de prática
--
-- done = false é registro LEGÍTIMO, não falha. Saber que a
-- pessoa tentou e não conseguiu é informação clínica melhor
-- que silêncio, e abre a consulta com "o que atrapalhou?".
-- -------------------------------------------------------------
create table content.practice_log (
  id            uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references content.enrollment(id) on delete cascade,
  module_id     uuid not null references content.module(id),
  logged_on     date not null,
  done          boolean not null,
  note          text,
  created_at    timestamptz not null default now(),
  unique (enrollment_id, module_id, logged_on)
);

create index practice_log_enrollment_idx
  on content.practice_log (enrollment_id, logged_on desc);

-- =============================================================
-- O JARDIM
--
-- Estado DERIVADO, jamais armazenado. Não existe tabela
-- garden_state, e isso é deliberado: estado guardado pode ser
-- decrementado por um bug. Derivado de marcos — que o gatilho
-- acima impede de revogar — "o jardim não regride" deixa de ser
-- promessa e vira impossibilidade estrutural.
--
-- Nada aqui murcha, seca ou encolhe. Ausência do paciente é
-- representada por ausência de crescimento novo, nunca por
-- perda do que já existe. Um jardim que murcha é um streak
-- com folhas.
-- =============================================================
create view content.garden
  with (security_invoker = true)
as
select
  e.person_id,
  t.id            as track_id,
  t.slug          as track_slug,
  t.title         as canteiro,          -- trilha = canteiro
  t.species       as especie,
  m.id            as module_id,
  m.position      as ordem,
  m.milestone     as planta,            -- marco = planta
  mp.completed_at as plantada_em,
  -- porte: cresce com as práticas registradas; só aumenta
  (select count(*) from content.practice_log pl
    where pl.enrollment_id = e.id and pl.module_id = m.id and pl.done) as porte
from content.enrollment e
join content.track  t on t.id = e.track_id
join content.module m on m.track_id = t.id
join content.module_progress mp
     on mp.enrollment_id = e.id and mp.module_id = m.id
where mp.completed_at is not null;

comment on view content.garden is
  'Uma linha por planta (marco alcancado). O jardim so cresce. '
  'Jardim vazio nao existe: a interface mostra solo preparado com a primeira '
  'semente visivel, nunca um terreno vazio e desanimador.';

-- Estação do jardim: quantos canteiros já floresceram
create view content.garden_summary
  with (security_invoker = true)
as
select
  e.person_id,
  count(distinct e.track_id) filter (where e.completed_at is not null) as canteiros_floridos,
  count(distinct e.track_id)                                           as canteiros_totais,
  count(*) filter (where mp.completed_at is not null)                  as plantas,
  max(mp.completed_at)                                                 as ultimo_crescimento
from content.enrollment e
left join content.module_progress mp on mp.enrollment_id = e.id
group by e.person_id;

-- -------------------------------------------------------------
-- Linha do tempo do paciente no portal
--
-- O paciente NUNCA lê clinical.* diretamente. Lê esta view.
--
-- ATENÇÃO — esta view é DEFINIDORA de propósito (sem
-- security_invoker). Se fosse invocadora, o paciente precisaria
-- de privilégio direto sobre clinical.encounter para lê-la, que
-- é exatamente o que este desenho existe para evitar.
--
-- Como ela contorna a RLS das tabelas de origem, o filtro por
-- pessoa é OBRIGATÓRIO e está embutido abaixo. Nunca remover a
-- cláusula `person_id = core.current_person_id()`: sem ela, um
-- paciente lê o prontuário de todos os outros.
-- -------------------------------------------------------------
create view content.patient_timeline as
select
  enc.person_id,
  enc.occurred_at,
  'consulta'::text   as tipo,
  enc.shared_summary as texto
from clinical.encounter enc
where enc.person_id = core.current_person_id()
  and enc.shared_summary is not null
  and enc.signed_at is not null
union all
select
  lr.person_id,
  lr.collected_on::timestamptz,
  'exame'::text,
  lr.name || ': ' || coalesce(lr.value::text, lr.value_text, '—')
    || coalesce(' ' || lr.unit, '')
from clinical.lab_result lr
where lr.person_id = core.current_person_id();
