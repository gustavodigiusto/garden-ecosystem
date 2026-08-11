// Define as regras de disponibilidade da agenda.
//
//   node scripts/definir-agenda.mjs            mostra o que fará
//   node scripts/definir-agenda.mjs --gravar   substitui as regras
//
// Solução provisória até a tela /medico/agenda existir (Fase 1).
// Edite a constante REGRAS abaixo e rode de novo.
//
// ATENÇÃO — modalidade 'presencial': só crie regra para horários em
// que a sala da Livance JÁ ESTEJA RESERVADA. O Garden não conversa
// com o sistema deles; a sala é reservada por BLOCO, e o Garden
// distribui pacientes dentro do bloco (03-agenda.md §2).

import { readFileSync } from 'node:fs';

// 0=domingo 1=segunda 2=terça 3=quarta 4=quinta 5=sexta 6=sábado
const REGRAS = [
  { weekday: 1, start_time: '09:00', end_time: '12:00', modality: 'online', slot_minutes: 60, buffer_minutes: 0 },
  { weekday: 2, start_time: '09:00', end_time: '12:00', modality: 'online', slot_minutes: 60, buffer_minutes: 0 },
  { weekday: 3, start_time: '14:00', end_time: '18:00', modality: 'online', slot_minutes: 60, buffer_minutes: 0 },
  { weekday: 4, start_time: '09:00', end_time: '12:00', modality: 'online', slot_minutes: 60, buffer_minutes: 0 },
  // Presencial: confirme a reserva da sala na Livance antes de ativar.
  { weekday: 2, start_time: '14:00', end_time: '18:00', modality: 'presencial', slot_minutes: 60, buffer_minutes: 0 },
];

try {
  for (const l of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const GRAVAR = process.argv.includes('--gravar');
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

console.log(`\n${GRAVAR ? '### GRAVANDO ###' : '### PASSAGEM SECA ###'}`);
console.log('─'.repeat(56));
let vagas = 0;
for (const r of REGRAS) {
  const h = (t) => Number(t.split(':')[0]) * 60 + Number(t.split(':')[1]);
  const n = Math.floor((h(r.end_time) - h(r.start_time)) / (r.slot_minutes + r.buffer_minutes));
  vagas += n;
  console.log(
    `  ${DIAS[r.weekday].padEnd(8)} ${r.start_time}–${r.end_time}  ` +
    `${r.modality.padEnd(10)} ${n} vagas de ${r.slot_minutes}min`
  );
}
console.log('─'.repeat(56));
console.log(`Total: ${vagas} vagas por semana`);
const presencial = REGRAS.filter((r) => r.modality === 'presencial');
if (presencial.length) {
  console.log(`\n⚠ ${presencial.length} regra(s) presencial — confirme a reserva da sala na Livance.`);
}

if (!GRAVAR) {
  console.log('\nPara gravar:  node scripts/definir-agenda.mjs --gravar\n');
  process.exit(0);
}

const { createClient } = await import('@supabase/supabase-js');
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
).schema('scheduling');

// Desativa em vez de apagar: regra antiga some da venda mas o
// histórico de como a agenda era fica no banco.
const { error: eOff } = await db
  .from('availability_rule')
  .update({ active: false })
  .eq('active', true);
if (eOff) { console.error('erro ao desativar:', eOff.message); process.exit(1); }

const { data, error } = await db
  .from('availability_rule')
  .insert(REGRAS.map((r) => ({ ...r, active: true })))
  .select('id');
if (error) { console.error('erro ao inserir:', error.message); process.exit(1); }

console.log(`\n${data.length} regras ativas. Agenda no ar.\n`);
