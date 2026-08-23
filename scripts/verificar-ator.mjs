// Prova que o cabeçalho `x-ator-id` chega até o Postgres.
//
//   node scripts/verificar-ator.mjs
//
// Metade da migração 0010 conserta o verbo da auditoria; a outra
// metade resolve o ATOR, porque o service_role não tem auth.uid().
// O verificar-prontuario.mjs usa um cliente sem cabeçalho, então lá
// o ator sai NULO por construção — o que não prova nada nos dois
// sentidos. Aqui o cliente declara o ator, como serverDbComoAtor faz
// em src/lib/supabase.ts.
//
// Resíduo: uma linha 'read' em core.audit_log, que é log append-only
// e existe justamente para acumular. Nenhuma escrita clínica.

import { readFileSync } from 'node:fs';

try {
  for (const l of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const { createClient } = await import('@supabase/supabase-js');

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY;

// O ator é o médico — o mesmo id que a aplicação passaria.
const base = createClient(URL, SECRET, { auth: { persistSession: false } });
const { data: medico, error: eMedico } = await base
  .schema('core').from('app_user').select('user_id').eq('role', 'medico').limit(1).single();

if (eMedico || !medico) {
  console.log(`\nFALHA: nenhum core.app_user com role=medico (${eMedico?.message ?? 'vazio'})\n`);
  process.exit(1);
}

const comAtor = createClient(URL, SECRET, {
  auth: { persistSession: false },
  global: { headers: { 'x-ator-id': medico.user_id } },
});

const marca = `ator-${Date.now()}`;
const { error } = await comAtor.schema('core').rpc('registrar_leitura', {
  p_resource: 'verificacao',
  p_resource_id: null,
  p_detail: { origem: 'verificar-ator.mjs', marca },
});

if (error) {
  console.log(`\nFALHA: registrar_leitura não respondeu: ${error.message}\n`);
  process.exit(1);
}

const { data: linha } = await base.schema('core')
  .from('audit_log').select('at, action, resource, actor_id, detail')
  .order('at', { ascending: false }).limit(10);

const nossa = linha?.find((l) => l.detail?.marca === marca);

console.log('\nATOR NA AUDITORIA');
console.log('─'.repeat(64));
console.log(`  esperado: ${medico.user_id}`);
console.log(`  gravado:  ${nossa?.actor_id ?? 'NULO'}`);
console.log('─'.repeat(64));

if (nossa?.actor_id === medico.user_id) {
  console.log('\nOK — o x-ator-id atravessa PostgREST e chega no gatilho.\n');
  process.exit(0);
}

console.log(
  '\nFALHA — a auditoria não sabe quem agiu.\n' +
  'Auditoria sem ator não é auditoria: em prontuário, "alguém leu este\n' +
  'registro" sem dizer quem não satisfaz nem o CFM nem a LGPD.\n' +
  'Suspeitos: o PostgREST não está expondo request.headers, ou\n' +
  'core.ator_do_pedido() engoliu a exceção e devolveu null.\n'
);
process.exit(1);
