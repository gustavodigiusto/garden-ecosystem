// Lê o banco e confere o estado. Não escreve nada.
//
//   node scripts/verificar-base.mjs

import { readFileSync } from 'node:fs';

try {
  for (const l of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const { createClient } = await import('@supabase/supabase-js');
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const core = db.schema('core');
const crm = db.schema('crm');
const linha = () => console.log('─'.repeat(60));

const conta = async (schema, tabela) => {
  const { count, error } = await db.schema(schema)
    .from(tabela).select('*', { count: 'exact', head: true });
  return error ? `erro: ${error.message}` : count;
};

console.log('\nESTADO DA BASE');
linha();
for (const [s, t] of [
  ['core', 'person'], ['core', 'consent'], ['core', 'domain_events'],
  ['crm', 'relationship'], ['crm', 'interaction'],
  ['scheduling', 'appointment'], ['clinical', 'encounter'],
  ['content', 'track'],
]) {
  console.log(`  ${(s + '.' + t).padEnd(24)} ${await conta(s, t)}`);
}

// Distribuição por estágio
const { data: pessoas } = await core.from('person').select('stage, email, phone');
const porEstagio = {};
for (const p of pessoas ?? []) porEstagio[p.stage] = (porEstagio[p.stage] ?? 0) + 1;
linha();
console.log('ESTÁGIO:', JSON.stringify(porEstagio));
console.log(`  com e-mail:   ${(pessoas ?? []).filter((p) => p.email).length}`);
console.log(`  com telefone: ${(pessoas ?? []).filter((p) => p.phone).length}`);

// A cadência: o gatilho preencheu last_contact_at?
const { data: rel, error: eRel } = await crm
  .from('relationship_status')
  .select('full_name, status, next_contact_at, last_contact_at');

linha();
if (eRel) {
  console.log('crm.relationship_status ->', eRel.message);
} else {
  const semContato = rel.filter((r) => !r.last_contact_at);
  console.log(`CADÊNCIA (gatilho preencheu last_contact_at em ${rel.length - semContato.length}/${rel.length})`);
  const cont = {};
  for (const r of rel) cont[r.status] = (cont[r.status] ?? 0) + 1;
  console.log('  ' + JSON.stringify(cont));
  const ordem = { ATRASADO: 0, ATENCAO: 1, EM_DIA: 2, SEM_CONTATO: 3, PAUSADO: 4 };
  linha();
  for (const r of rel.sort((a, b) => (ordem[a.status] ?? 9) - (ordem[b.status] ?? 9)
      || Date.parse(a.next_contact_at ?? 0) - Date.parse(b.next_contact_at ?? 0))) {
    const marca = r.status === 'ATRASADO' ? '!' : r.status === 'ATENCAO' ? '·' : ' ';
    console.log(`  ${marca} ${r.full_name.padEnd(26)} ${r.status.padEnd(11)} próximo ${(r.next_contact_at ?? '—').slice(0, 10)}`);
  }
}

// Eventos de domínio
const { data: ev } = await core.from('domain_events').select('event_type');
const porTipo = {};
for (const e of ev ?? []) porTipo[e.event_type] = (porTipo[e.event_type] ?? 0) + 1;
linha();
console.log('EVENTOS:', JSON.stringify(porTipo));
console.log();
