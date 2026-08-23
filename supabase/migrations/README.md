# Migrações — Garden OS

Aplicar **em ordem numérica**, de um banco vazio. Uma migração aplicada nunca é
editada: correção vira arquivo novo.

| Arquivo | O que cria |
|---|---|
| `0001_core.sql` | `core.person` (a espinha), `app_user`, consentimento LGPD, eventos, auditoria, funções de papel |
| `0002_crm.sql` | relacionamento e cadência de contato — sucede o Care-Tracker |
| `0003_scheduling.sql` | disponibilidade, bloqueios, agendamentos, lista de espera, `free_slots()` |
| `0004_clinical.sql` | prontuário em SOAP, adendos, exames, prescrições, formulário pré-consulta |
| `0005_content.sql` | materiais, trilhas educativas e **o jardim** |
| `0006_rls.sql` | permissões — **o arquivo mais crítico** |
| `0007_verificacao.sql` | trava que falha a migração se algo estiver frouxo |
| `0008_service_role.sql` | corrige omissão do `0006`: acesso do `service_role` |
| `0009_source_detail.sql` | corrige o índice único que quebrava o 2º paciente a agendar |
| `0010_auditoria_prontuario.sql` | corrige a auditoria do `0004` — **sem ela o prontuário não grava** |

> **Sobre o `0010`:** o gatilho do `0004` gravava `lower(tg_op)` (`'insert'`) em
> `core.audit_log.action`, que só aceita `('read','create','update','delete')`.
> Todo INSERT em `clinical.*` falhava com violação de check — e ninguém viu,
> porque nada escrevia no prontuário até a Fase 2. O mesmo gatilho gravava ator
> nulo: `auth.uid()` é nulo para o `service_role`, que é como o servidor escreve.
> Agora o ator vem do cabeçalho `x-ator-id` (`serverDbComoAtor` em
> `src/lib/supabase.ts`). A migração se autoverifica e desfaz o teste.

> **Sobre o `0008`:** o `0006` concedeu acesso a `anon` e `authenticated` e esqueceu
> do `service_role` — o papel usado por todo código de servidor. O sintoma é
> `permission denied for schema core` mesmo com a RLS correta. A causa: `BYPASSRLS`
> ignora *políticas* de RLS, mas **não ignora `GRANT`**. No schema `public` o
> Supabase concede tudo por padrão; em schema customizado, nada.

## Como aplicar

**Pelo painel do Supabase:** SQL Editor → cole o conteúdo de cada arquivo em ordem
→ Run. O `0007` deve terminar com `NOTICE: Verificacao de seguranca: OK.`

**Pela CLI:**
```bash
supabase link --project-ref <ref>
supabase db push
```

## Antes de aplicar

1. Projeto Supabase criado na região **South America (São Paulo)** — `sa-east-1`.
   Banco fora do Brasil transforma transferência internacional de dado sensível de
   saúde num capítulo a mais da sua política de privacidade.
2. Nenhum dado real ainda. Estas migrações pressupõem banco vazio.

## Depois de aplicar

1. **Expor os schemas à API.** Em *Settings → API → Exposed schemas*, adicione
   `core`, `crm`, `scheduling`, `clinical`, `content`. Sem isso o PostgREST não
   enxerga nada e tudo parece quebrado sem motivo aparente.
2. **Criar seu usuário médico.** Crie o login em *Authentication → Users*, e então:
   ```sql
   insert into core.app_user (user_id, role) values ('<uuid-do-usuario>', 'medico');
   ```
3. **Ativar backup diário** e testar um restore de verdade. Backup não testado não é
   backup — e aqui a guarda é de 20 anos.
4. **Criar o bucket privado de exames:** `node scripts/criar-bucket-exames.mjs`.
   É idempotente e fecha o bucket se alguém o abrir.
5. **Conferir a Fase 2:** `node scripts/verificar-prontuario.mjs` — tabelas do
   prontuário, migração `0010`, ator na auditoria, cadência, bucket e login.
6. **Rodar a suíte de verificação** abaixo.

## Verificação manual (10 minutos que valem o ano)

Depois de criar um usuário de teste com papel `paciente`:

```sql
-- 1. Paciente NÃO pode ler prontuário de ninguém
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"<uuid-do-paciente>"}', true);
select count(*) from clinical.encounter;      -- deve retornar 0 ou erro de permissão

-- 2. Marco alcançado não regride
update content.module_progress set completed_at = null
  where completed_at is not null;             -- deve falhar

-- 3. Encontro assinado é imutável
update clinical.encounter set assessment = 'alterado'
  where signed_at is not null;                -- deve falhar

-- 4. Registro clínico não se apaga
delete from clinical.encounter;               -- deve falhar

-- 5. Reserva dupla é impossível
--    (rodar as duas linhas na mesma transação)
insert into scheduling.appointment (person_id, starts_at, ends_at, modality, offer_id)
  values ('<person>', '2026-08-10 14:00-03', '2026-08-10 15:00-03', 'online', 'avaliacao');
insert into scheduling.appointment (person_id, starts_at, ends_at, modality, offer_id)
  values ('<person>', '2026-08-10 14:30-03', '2026-08-10 15:30-03', 'online', 'avulsa');
  -- a segunda deve falhar com 23P01 exclusion_violation
```

O teste 5 é o mais importante e o mais esquecido. A aplicação **deve** tratar o
código de erro `23P01` e responder *"esse horário acabou de ser reservado"*, em vez
de mostrar erro genérico.

## Decisões embutidas no esquema

Não são convenções — são regras dos documentos, materializadas em estrutura para
que não dependam de alguém lembrar delas depois:

| Regra | Onde vive |
|---|---|
| O progresso nunca regride | gatilho `content.milestones_never_revoke` |
| O jardim não regride | `content.garden` é view derivada; não existe tabela de estado |
| Sem streak, points ou level | verificação 4 do `0007` falha se alguém adicionar |
| Registro assinado é imutável | gatilho `clinical.block_signed_update` |
| Prontuário não se apaga | gatilho `clinical.block_signed_delete` |
| Reserva dupla é impossível | restrição `no_double_booking` (exclusão GiST) |
| Paciente não lê `clinical` | ausência de política + verificação 3 do `0007` |
| Status de cadência não se armazena | view `crm.relationship_status` |

## O que ainda não está aqui

- **Importador do Care-Tracker** — vem depois, quando o banco existir e você me
  disser onde está o backup
- **Tabelas de pagamento** — desenhadas em `00-whitepaper` §7, desligadas. O campo
  `payment_status` já existe em `appointment` para que ligar depois não exija
  reescrita
- **Assinatura / Garden Contínuo** — bloqueado até parecer sobre ANS
- **Múltiplos profissionais** — quando fizer sentido, entra `core.practitioner` e as
  regras de agenda ganham uma coluna
