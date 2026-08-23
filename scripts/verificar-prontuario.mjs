// Confere o que a Fase 2 precisa para funcionar. Não escreve nada.
//
//   node scripts/verificar-prontuario.mjs
//
// A escrita não é testada aqui de propósito: clinical.encounter não
// pode ser apagado (guarda de 20 anos), então um teste de escrita
// deixaria lixo permanente no banco de produção. Quem verifica a
// escrita é o bloco de verificação da própria migração 0010, que roda
// dentro de uma subtransação e desfaz tudo.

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

let falhas = 0;
const ok = (t) => console.log(`  ok    ${t}`);
const falha = (t, d) => { falhas++; console.log(`  FALHA ${t}\n        ${d}`); };
const linha = () => console.log('─'.repeat(64));

console.log('\nFASE 2 — PRONTUÁRIO');
linha();

// 1. As tabelas do prontuário respondem
for (const t of ['encounter', 'encounter_amendment', 'lab_result', 'prescription', 'intake_form']) {
  const { count, error } = await db.schema('clinical')
    .from(t).select('*', { count: 'exact', head: true });
  if (error) falha(`clinical.${t}`, error.message);
  else ok(`clinical.${t} — ${count} linha(s)`);
}

// 2. A migração 0010 foi aplicada?
const { error: eAtor } = await db.schema('core').rpc('registrar_leitura', {
  p_resource: 'verificacao',
  p_resource_id: null,
  p_detail: { origem: 'verificar-prontuario.mjs' },
});
if (eAtor) {
  falha('migração 0010', `core.registrar_leitura não responde: ${eAtor.message}`);
  console.log('        Aplique supabase/migrations/0010_auditoria_prontuario.sql');
  console.log('        no SQL Editor. Sem ela, TODO insert em clinical.* falha.');
} else {
  ok('migração 0010 aplicada (core.registrar_leitura responde)');
}

// 3. A trilha de auditoria registra ator
const { data: auditoria } = await db.schema('core')
  .from('audit_log').select('at, action, resource, actor_id')
  .order('at', { ascending: false }).limit(5);

if (!auditoria?.length) {
  console.log('  —     nenhuma linha de auditoria ainda');
} else {
  ok(`auditoria: ${auditoria.length} evento(s) recentes`);
  for (const a of auditoria) {
    console.log(`        ${a.at.slice(0, 19)}  ${a.action.padEnd(6)} ${a.resource}` +
                `  ator=${a.actor_id ?? 'NULO'}`);
  }
}

// 4. A view da cadência responde
const { data: cadencia, error: eCadencia } = await db.schema('crm')
  .from('relationship_status').select('status');
if (eCadencia) falha('crm.relationship_status', eCadencia.message);
else {
  const contagem = {};
  for (const c of cadencia) contagem[c.status] = (contagem[c.status] ?? 0) + 1;
  ok(`cadência: ${Object.entries(contagem).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(', ')}`);
}

// 5. O bucket de exames existe e é privado
const { data: buckets, error: eBuckets } = await db.storage.listBuckets();
if (eBuckets) falha('storage', eBuckets.message);
else {
  const b = buckets.find((x) => x.name === 'exames');
  if (!b) falha('bucket "exames"', 'não existe — rode node scripts/criar-bucket-exames.mjs');
  else if (b.public) falha('bucket "exames"', 'está PÚBLICO — rode o script para fechar');
  else ok('bucket "exames" existe e é privado');
}

// 6. O médico tem login
const { count: medicos, error: eMedico } = await db.schema('core')
  .from('app_user').select('*', { count: 'exact', head: true }).eq('role', 'medico');
if (eMedico) falha('core.app_user', eMedico.message);
else if (!medicos) falha('login do médico', 'nenhum core.app_user com role=medico');
else ok(`login do médico: ${medicos} conta(s)`);

linha();
console.log(falhas ? `\n${falhas} verificação(ões) falharam.\n` : '\nTudo certo.\n');
process.exit(falhas ? 1 : 0);
