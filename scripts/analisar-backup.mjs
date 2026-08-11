// Analisa o backup do Care-Tracker antes de importar.
// Só lê e relata — não escreve nada, em lugar nenhum.
//
//   node scripts/analisar-backup.mjs <caminho-do-backup.json>

import { readFileSync } from 'node:fs';

const caminho = process.argv[2];
if (!caminho) {
  console.error('uso: node scripts/analisar-backup.mjs <backup.json>');
  process.exit(1);
}

const dump = JSON.parse(readFileSync(caminho, 'utf8'));
const { patients = [], interactions = [] } = dump;

// E-mails e telefones de preenchimento, digitados só para passar do formulário.
// Precisam virar NULL: o índice único de e-mail rejeita repetição.
const emailPlaceholder = (e) =>
  !e ||
  !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e) ||     // sem domínio válido
  /@(example|email|teste|test)\./i.test(e);        // domínios reservados/fictícios

const telefonePlaceholder = (t) => {
  if (!t) return true;
  const d = t.replace(/\D/g, '');
  if (d.length < 10) return true;                  // curto demais para BR
  if (/^(\d)\1+$/.test(d)) return true;            // 1111111111
  return false;
};

const linha = (c = '─') => console.log(c.repeat(64));

console.log(`\nBackup: ${caminho.split(/[\\/]/).pop()}`);
console.log(`Exportado em: ${dump.exportedAt}`);
console.log(`Origem: ${dump.origin}`);
linha();
console.log(`Pacientes: ${patients.length}   Interações: ${interactions.length}`);

// ---------------------------------------------------------------
// 1. E-mails repetidos — bloqueiam a importação se não tratados
// ---------------------------------------------------------------
const porEmail = new Map();
for (const p of patients) {
  if (!p.email) continue;
  const k = p.email.toLowerCase();
  porEmail.set(k, [...(porEmail.get(k) ?? []), p.name]);
}
const repetidos = [...porEmail.entries()].filter(([, v]) => v.length > 1);

linha();
console.log('E-MAILS REPETIDOS (violariam o índice único)');
if (repetidos.length === 0) console.log('  nenhum');
for (const [email, nomes] of repetidos) {
  console.log(`  ${email.padEnd(22)} ${nomes.length}x  ${nomes.join(', ')}`);
}

// ---------------------------------------------------------------
// 2. Qualidade do contato
// ---------------------------------------------------------------
const semEmail = patients.filter((p) => emailPlaceholder(p.email));
const semTel = patients.filter((p) => telefonePlaceholder(p.phone));

linha();
console.log('QUALIDADE DE CONTATO');
console.log(`  e-mail utilizável:   ${patients.length - semEmail.length}/${patients.length}`);
console.log(`  telefone utilizável: ${patients.length - semTel.length}/${patients.length}`);
console.log('\n  com e-mail real:');
for (const p of patients.filter((p) => !emailPlaceholder(p.email)))
  console.log(`    ${p.name.padEnd(26)} ${p.email}`);
console.log('\n  com telefone real:');
for (const p of patients.filter((p) => !telefonePlaceholder(p.phone)))
  console.log(`    ${p.name.padEnd(26)} ${p.phone}`);

// ---------------------------------------------------------------
// 3. Registros com id de semente — checar se viraram gente real
// ---------------------------------------------------------------
linha();
console.log('REGISTROS COM ID DE SEMENTE');
const sementes = patients.filter((p) => String(p.id).startsWith('seed-'));
if (sementes.length === 0) console.log('  nenhum');
for (const s of sementes) {
  const inter = interactions.filter((i) => i.patientId === s.id);
  const comNota = inter.filter((i) => i.notes && i.notes.trim().length > 0);
  console.log(`  ${s.id}  ${s.name}`);
  console.log(`    interações: ${inter.length}  (com anotação: ${comNota.length})`);
  console.log(`    última: ${inter.map((i) => i.date).sort().at(-1) ?? '—'}`);
  if (comNota.length > 0)
    console.log(`    amostra: "${comNota[0].notes.slice(0, 70).replace(/\n/g, ' ')}..."`);
}

// ---------------------------------------------------------------
// 4. Integridade referencial
// ---------------------------------------------------------------
const ids = new Set(patients.map((p) => p.id));
const orfas = interactions.filter((i) => !ids.has(i.patientId));
linha();
console.log('INTEGRIDADE');
console.log(`  interações órfãs (sem paciente): ${orfas.length}`);
const semData = interactions.filter((i) => !i.date || isNaN(Date.parse(i.date)));
console.log(`  interações com data inválida:    ${semData.length}`);
const tipos = [...new Set(interactions.map((i) => i.type))];
console.log(`  tipos encontrados: ${tipos.join(', ')}`);
const tiposValidos = ['CONSULTA', 'WHATSAPP', 'EXAME', 'LIGACAO', 'EMAIL'];
const tiposRuins = tipos.filter((t) => !tiposValidos.includes(t));
console.log(`  tipos fora do check do banco: ${tiposRuins.length ? tiposRuins.join(', ') : 'nenhum'}`);

// ---------------------------------------------------------------
// 5. Prévia da cadência — o que a agenda de follow-up vai mostrar
// ---------------------------------------------------------------
const hoje = new Date();
const dia = 86400000;
const prev = patients.map((p) => {
  const inter = interactions
    .filter((i) => i.patientId === p.id)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const ultimo = inter[0] ? new Date(inter[0].date) : new Date(p.startDate);
  const proximo = new Date(ultimo.getTime() + p.frequencyDays * dia);
  const atraso = Math.floor((hoje - proximo) / dia);
  const status =
    atraso > 0 ? 'ATRASADO' : atraso > -2 ? 'ATENCAO' : 'EM_DIA';
  return { nome: p.name, n: inter.length, ultimo, proximo, atraso, status };
});

linha();
console.log('PRÉVIA DA CADÊNCIA (o que você verá na tela de pacientes)');
const ordem = { ATRASADO: 0, ATENCAO: 1, EM_DIA: 2 };
for (const r of prev.sort((a, b) => ordem[a.status] - ordem[b.status] || b.atraso - a.atraso)) {
  const marca = r.status === 'ATRASADO' ? '!' : r.status === 'ATENCAO' ? '·' : ' ';
  console.log(
    `  ${marca} ${r.nome.padEnd(26)} ${String(r.n).padStart(3)} int  ` +
      `último ${r.ultimo.toISOString().slice(0, 10)}  ` +
      (r.atraso > 0 ? `${r.atraso}d de atraso` : `em dia`)
  );
}
const cont = prev.reduce((a, r) => ((a[r.status] = (a[r.status] ?? 0) + 1), a), {});
linha();
console.log(`Resumo: ${cont.ATRASADO ?? 0} atrasados · ${cont.ATENCAO ?? 0} atenção · ${cont.EM_DIA ?? 0} em dia`);
console.log();
