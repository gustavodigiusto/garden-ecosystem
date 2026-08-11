// Importa o backup do Care-Tracker para o Garden OS.
//
//   node scripts/importar-caretracker.mjs <backup.json>            passagem seca
//   node scripts/importar-caretracker.mjs <backup.json> --gravar   grava de verdade
//
// Sem --gravar nada é escrito. A passagem seca imprime exatamente o que
// pretende fazer, para você conferir antes de autorizar.
//
// IDEMPOTENTE: cada pessoa é marcada com source_detail = 'caretracker:<id>'.
// Rodar duas vezes não duplica — a segunda execução pula quem já entrou.
// Isso também torna seguro reexecutar depois de uma falha no meio.
//
// DECISÕES CONFIRMADAS EM 01/08/2026:
//   A) e-mail e telefone de preenchimento viram NULL, não texto lixo
//   B) todos entram como stage 'ativo'; reclassificação é decisão clínica sua
//
// ATENÇÃO: seed-wanderlize-001 é PACIENTE REAL. O registro de exemplo foi
// reaproveitado e tem histórico clínico. NÃO filtrar por prefixo 'seed-'.

// O cliente do Supabase é carregado sob demanda, lá embaixo: a passagem
// seca precisa rodar sem nenhuma dependência instalada.
import { readFileSync } from 'node:fs';

// ---------------------------------------------------------------
// Ambiente
// ---------------------------------------------------------------
function carregarEnv(caminho = '.env.local') {
  try {
    for (const linha of readFileSync(caminho, 'utf8').split('\n')) {
      const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* sem .env.local: usa o ambiente do processo */ }
}
carregarEnv();

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const arquivo = process.argv[2];
const GRAVAR = process.argv.includes('--gravar');

if (!arquivo) {
  console.error('uso: node scripts/importar-caretracker.mjs <backup.json> [--gravar]');
  process.exit(1);
}
if (GRAVAR && (!URL || !KEY)) {
  console.error(
    'Faltam NEXT_PUBLIC_SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY.\n' +
    'Coloque em .env.local. A chave service_role ignora a RLS — nunca a exponha no navegador.'
  );
  process.exit(1);
}

// ---------------------------------------------------------------
// Normalização (decisão A)
// ---------------------------------------------------------------
const emailValido = (e) =>
  !!e &&
  /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e) &&
  !/@(example|email|teste|test)\./i.test(e);

const telefoneValido = (t) => {
  if (!t) return false;
  const d = t.replace(/\D/g, '');
  return d.length >= 10 && !/^(\d)\1+$/.test(d);
};

const limpo = (s) => {
  const v = (s ?? '').trim();
  return v.length ? v : null;
};

// ---------------------------------------------------------------
// Leitura e preparo
// ---------------------------------------------------------------
const dump = JSON.parse(readFileSync(arquivo, 'utf8'));
const pacientes = dump.patients ?? [];
const interacoes = dump.interactions ?? [];

const pessoas = pacientes.map((p) => ({
  origem: p.id,
  full_name: p.name.trim(),
  email: emailValido(p.email) ? p.email.trim().toLowerCase() : null,
  phone: telefoneValido(p.phone) ? p.phone.trim() : null,
  stage: 'ativo',                                   // decisão B
  source: 'caretracker',
  source_detail: `caretracker:${p.id}`,
  created_at: p.startDate,
  frequency_days: p.frequencyDays ?? null,
}));

// Defesa extra: se sobrar e-mail repetido entre os válidos, mantém o
// primeiro e anula os demais — o índice único rejeitaria a importação.
const vistos = new Set();
const anulados = [];
for (const p of pessoas) {
  if (!p.email) continue;
  if (vistos.has(p.email)) { anulados.push(`${p.full_name} (${p.email})`); p.email = null; }
  else vistos.add(p.email);
}

const porOrigem = new Map(pessoas.map((p) => [p.origem, p]));
const orfas = interacoes.filter((i) => !porOrigem.has(i.patientId));

// ---------------------------------------------------------------
// Relatório
// ---------------------------------------------------------------
const linha = () => console.log('─'.repeat(64));

console.log(`\n${GRAVAR ? '### GRAVANDO NO BANCO ###' : '### PASSAGEM SECA — nada será escrito ###'}`);
console.log(`Arquivo: ${arquivo.split(/[\\/]/).pop()}`);
linha();
console.log(`Pessoas a importar: ${pessoas.length}`);
console.log(`Interações:         ${interacoes.length - orfas.length}`);
console.log(`  com e-mail:   ${pessoas.filter((p) => p.email).length}`);
console.log(`  com telefone: ${pessoas.filter((p) => p.phone).length}`);
console.log(`  sem cadência: ${pessoas.filter((p) => !p.frequency_days).length}`);
if (orfas.length) console.log(`  ⚠ interações órfãs ignoradas: ${orfas.length}`);
if (anulados.length) console.log(`  ⚠ e-mails repetidos anulados: ${anulados.join(', ')}`);

linha();
for (const p of pessoas) {
  const n = interacoes.filter((i) => i.patientId === p.origem).length;
  console.log(
    `  ${p.full_name.padEnd(26)} ${String(p.frequency_days ?? '—').padStart(3)}d  ` +
    `${String(n).padStart(3)} int  ` +
    `${p.email ? 'e-mail' : '      '} ${p.phone ? 'tel' : '   '}`
  );
}
linha();

if (!GRAVAR) {
  console.log('Confira acima. Para gravar de verdade:\n');
  console.log(`  node scripts/importar-caretracker.mjs "${arquivo}" --gravar\n`);
  process.exit(0);
}

// ---------------------------------------------------------------
// Gravação
//
// Uma pessoa por vez, com suas interações, para que uma falha no meio
// deixe estado consistente e a reexecução retome de onde parou.
// A REST do Supabase não dá transação entre chamadas — a idempotência
// por source_detail é o que substitui o rollback.
// ---------------------------------------------------------------
let createClient;
try {
  ({ createClient } = await import('@supabase/supabase-js'));
} catch {
  console.error('\nFalta a dependência. Rode:\n\n  npm install @supabase/supabase-js\n');
  process.exit(1);
}

const db = createClient(URL, KEY, { auth: { persistSession: false } });
const core = db.schema('core');
const crm = db.schema('crm');

let criadas = 0, puladas = 0, totalInter = 0;
const falhas = [];

for (const p of pessoas) {
  try {
    const { data: existente, error: eSel } = await core
      .from('person').select('id').eq('source_detail', p.source_detail).maybeSingle();
    if (eSel) throw eSel;

    if (existente) {
      puladas++;
      console.log(`  = ${p.full_name.padEnd(26)} já importada`);
      continue;
    }

    const { data: pessoa, error: eIns } = await core
      .from('person')
      .insert({
        full_name: p.full_name,
        email: p.email,
        phone: p.phone,
        stage: p.stage,
        source: p.source,
        source_detail: p.source_detail,
        created_at: p.created_at,
      })
      .select('id')
      .single();
    if (eIns) throw eIns;

    // Cadência. last_contact_at fica nulo de propósito: o gatilho
    // crm.sync_last_contact preenche a partir das interações abaixo,
    // sempre com a data mais recente.
    const { error: eRel } = await crm.from('relationship').insert({
      person_id: pessoa.id,
      frequency_days: p.frequency_days,
    });
    if (eRel) throw eRel;

    const minhas = interacoes
      .filter((i) => i.patientId === p.origem)
      .map((i) => ({
        person_id: pessoa.id,
        type: i.type,
        occurred_at: i.date,
        notes: limpo(i.notes),
      }));

    if (minhas.length) {
      const { error: eInt } = await crm.from('interaction').insert(minhas);
      if (eInt) throw eInt;
    }

    await core.from('domain_events').insert({
      event_type: 'pessoa.importada',
      person_id: pessoa.id,
      actor: 'importador',
      payload: {
        origem: 'care-tracker',
        id_original: p.origem,
        interacoes: minhas.length,
        exportado_em: dump.exportedAt,
      },
    });

    criadas++;
    totalInter += minhas.length;
    console.log(`  + ${p.full_name.padEnd(26)} ${String(minhas.length).padStart(3)} interações`);
  } catch (err) {
    falhas.push({ nome: p.full_name, erro: err.message ?? String(err) });
    console.log(`  ! ${p.full_name.padEnd(26)} FALHOU: ${err.message ?? err}`);
  }
}

linha();
console.log(`Criadas: ${criadas}   Puladas: ${puladas}   Interações: ${totalInter}`);
if (falhas.length) {
  console.log(`\nFALHAS (${falhas.length}) — reexecute o comando; quem entrou será pulado:`);
  for (const f of falhas) console.log(`  ${f.nome}: ${f.erro}`);
  process.exit(1);
}
console.log('\nImportação concluída. Confira com:');
console.log('  select stage, count(*) from core.person group by stage;');
console.log('  select status, count(*) from crm.relationship_status group by status;\n');
