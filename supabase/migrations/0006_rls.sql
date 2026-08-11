-- =============================================================
-- 0006_rls.sql — permissões
--
-- ESTE É O ARQUIVO MAIS CRÍTICO DO BANCO.
-- Um erro aqui vaza prontuário. Revise linha a linha.
--
-- Duas camadas independentes, e as duas precisam passar:
--   GRANT  decide se o papel pode TOCAR a tabela
--   RLS    decide QUAIS LINHAS ele enxerga
-- Política sem RLS habilitada fica inerte e a tabela fica
-- aberta — por isso 0007 verifica isso automaticamente.
--
-- Dentro de uma política, a linha corrente é referenciada pelo
-- NOME DA TABELA SEM QUALIFICAÇÃO DE SCHEMA (`track.id`, não
-- `content.track.id`).
--
-- O papel `service_role` do Supabase ignora RLS. É ele que o
-- servidor usa para criar agendamento de visitante anônimo,
-- com validação feita na aplicação. Por isso NÃO existe
-- política de INSERT para `anon` em lugar nenhum.
-- =============================================================

-- -------------------------------------------------------------
-- Acesso aos schemas
-- -------------------------------------------------------------
grant usage on schema core, crm, scheduling, clinical, content to authenticated;
grant usage on schema scheduling, content to anon;

-- Anônimo só precisa calcular horários livres. A função é
-- SECURITY DEFINER e devolve apenas instantes, nunca pacientes.
grant execute on function scheduling.free_slots(date, date, text, int, int)
  to anon, authenticated;

-- =============================================================
-- RLS habilitada em TODAS as tabelas. Sem exceção.
-- =============================================================
alter table core.person                    enable row level security;
alter table core.app_user                  enable row level security;
alter table core.consent                   enable row level security;
alter table core.domain_events             enable row level security;
alter table core.audit_log                 enable row level security;
alter table crm.relationship               enable row level security;
alter table crm.interaction                enable row level security;
alter table scheduling.availability_rule   enable row level security;
alter table scheduling.blackout            enable row level security;
alter table scheduling.appointment         enable row level security;
alter table scheduling.waitlist            enable row level security;
alter table clinical.encounter             enable row level security;
alter table clinical.encounter_amendment   enable row level security;
alter table clinical.lab_result            enable row level security;
alter table clinical.prescription          enable row level security;
alter table clinical.intake_form           enable row level security;
alter table content.material               enable row level security;
alter table content.assignment             enable row level security;
alter table content.track                  enable row level security;
alter table content.module                 enable row level security;
alter table content.enrollment             enable row level security;
alter table content.module_progress        enable row level security;
alter table content.practice_log           enable row level security;

-- =============================================================
-- CORE
-- =============================================================
grant select, insert, update on core.person   to authenticated;
grant select                 on core.app_user to authenticated;
grant select, insert         on core.consent  to authenticated;
grant select on core.domain_events, core.audit_log to authenticated;

create policy medico_person_all on core.person
  for all to authenticated using (core.is_medico()) with check (core.is_medico());

create policy paciente_person_self on core.person
  for select to authenticated using (id = core.current_person_id());

create policy paciente_person_update_self on core.person
  for update to authenticated
  using (id = core.current_person_id())
  with check (id = core.current_person_id());

create policy app_user_self on core.app_user
  for select to authenticated using (user_id = auth.uid() or core.is_medico());

create policy medico_consent_read on core.consent
  for select to authenticated using (core.is_medico());

create policy paciente_consent_self on core.consent
  for select to authenticated using (person_id = core.current_person_id());

-- Revogar consentimento = inserir linha nova (a tabela é append-only)
create policy paciente_consent_insert on core.consent
  for insert to authenticated with check (person_id = core.current_person_id());

-- Eventos e auditoria: só o médico lê; escrita é do servidor
create policy medico_events_read on core.domain_events
  for select to authenticated using (core.is_medico());
create policy medico_audit_read on core.audit_log
  for select to authenticated using (core.is_medico());

-- =============================================================
-- CRM — dado de marketing. O paciente não acessa nada aqui.
-- =============================================================
grant select, insert, update, delete on crm.relationship, crm.interaction to authenticated;

create policy medico_relationship_all on crm.relationship
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy medico_interaction_all on crm.interaction
  for all to authenticated using (core.is_medico()) with check (core.is_medico());

-- =============================================================
-- SCHEDULING
-- =============================================================
grant select, insert, update, delete
  on scheduling.availability_rule, scheduling.blackout,
     scheduling.appointment, scheduling.waitlist
  to authenticated;

create policy medico_rules_all on scheduling.availability_rule
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy medico_blackout_all on scheduling.blackout
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy medico_appointment_all on scheduling.appointment
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy medico_waitlist_all on scheduling.waitlist
  for all to authenticated using (core.is_medico()) with check (core.is_medico());

-- O paciente vê e cancela os próprios agendamentos
create policy paciente_appointment_self on scheduling.appointment
  for select to authenticated using (person_id = core.current_person_id());

create policy paciente_appointment_cancel on scheduling.appointment
  for update to authenticated
  using (person_id = core.current_person_id() and status = 'confirmado')
  with check (person_id = core.current_person_id() and status = 'cancelado');

-- `blackout.reason` pode conter informação pessoal ("viagem em família"):
-- deliberadamente NÃO exposto a anônimo. free_slots já considera bloqueios.

-- =============================================================
-- CLINICAL — o paciente NUNCA lê estas tabelas diretamente.
--            Ele lê content.patient_timeline (view definidora).
--
-- Nenhuma política de paciente aqui, de propósito: RLS ligada
-- sem política aplicável = acesso negado. A verificação 3 do
-- 0007 falha se alguém adicionar uma.
-- =============================================================
grant select, insert, update
  on clinical.encounter, clinical.encounter_amendment,
     clinical.lab_result, clinical.prescription, clinical.intake_form
  to authenticated;

create policy medico_encounter_all on clinical.encounter
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy medico_amendment_all on clinical.encounter_amendment
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy medico_lab_all on clinical.lab_result
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy medico_prescription_all on clinical.prescription
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy medico_intake_all on clinical.intake_form
  for all to authenticated using (core.is_medico()) with check (core.is_medico());

-- =============================================================
-- CONTENT
-- =============================================================
grant select                 on content.material to anon, authenticated;
grant insert, update, delete on content.material to authenticated;
grant select, insert, update, delete
  on content.assignment, content.track, content.module,
     content.enrollment, content.module_progress, content.practice_log
  to authenticated;
grant select on content.track, content.module to anon;

create policy medico_material_all on content.material
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy publico_material_read on content.material
  for select to anon using (visibility = 'publico');
create policy paciente_material_read on content.material
  for select to authenticated
  using (visibility in ('publico','paciente') or core.is_medico());

create policy medico_assignment_all on content.assignment
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy paciente_assignment_self on content.assignment
  for select to authenticated using (person_id = core.current_person_id());
create policy paciente_assignment_mark_viewed on content.assignment
  for update to authenticated
  using (person_id = core.current_person_id())
  with check (person_id = core.current_person_id());

-- Trilhas e módulos: leitura para quem está inscrito, ou se publicada
create policy medico_track_all on content.track
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy track_read on content.track
  for select to authenticated
  using (
    core.is_medico()
    or exists (select 1 from content.enrollment e
               where e.track_id = track.id
                 and e.person_id = core.current_person_id())
  );
create policy track_read_anon on content.track
  for select to anon using (published);

create policy medico_module_all on content.module
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy module_read on content.module
  for select to authenticated
  using (
    core.is_medico()
    or exists (select 1 from content.enrollment e
               where e.track_id = module.track_id
                 and e.person_id = core.current_person_id())
  );

-- Inscrição: só o médico atribui. O paciente lê e marca início.
create policy medico_enrollment_all on content.enrollment
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy paciente_enrollment_self on content.enrollment
  for select to authenticated using (person_id = core.current_person_id());
create policy paciente_enrollment_start on content.enrollment
  for update to authenticated
  using (person_id = core.current_person_id())
  with check (person_id = core.current_person_id());

-- Progresso: o paciente avança sozinho. O gatilho
-- content.milestones_never_revoke impede regressão.
create policy medico_progress_all on content.module_progress
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy paciente_progress_self on content.module_progress
  for select to authenticated
  using (exists (select 1 from content.enrollment e
                 where e.id = module_progress.enrollment_id
                   and e.person_id = core.current_person_id()));
create policy paciente_progress_write on content.module_progress
  for insert to authenticated
  with check (exists (select 1 from content.enrollment e
                      where e.id = module_progress.enrollment_id
                        and e.person_id = core.current_person_id()));
create policy paciente_progress_update on content.module_progress
  for update to authenticated
  using (exists (select 1 from content.enrollment e
                 where e.id = module_progress.enrollment_id
                   and e.person_id = core.current_person_id()))
  with check (exists (select 1 from content.enrollment e
                      where e.id = module_progress.enrollment_id
                        and e.person_id = core.current_person_id()));

create policy medico_practice_all on content.practice_log
  for all to authenticated using (core.is_medico()) with check (core.is_medico());
create policy paciente_practice_self on content.practice_log
  for select to authenticated
  using (exists (select 1 from content.enrollment e
                 where e.id = practice_log.enrollment_id
                   and e.person_id = core.current_person_id()));
create policy paciente_practice_write on content.practice_log
  for insert to authenticated
  with check (exists (select 1 from content.enrollment e
                      where e.id = practice_log.enrollment_id
                        and e.person_id = core.current_person_id()));

-- Views do jardim e do portal
grant select on content.garden, content.garden_summary,
                content.patient_timeline, crm.relationship_status
  to authenticated;
