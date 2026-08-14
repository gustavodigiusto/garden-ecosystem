// Testa a integração Google Calendar de ponta a ponta. Só lê.
//
//   node scripts/google-testar.mjs

import { readFileSync } from 'node:fs';

for (const l of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '');
}

const { GOOGLE_CALENDAR_CLIENT_ID: ID, GOOGLE_CALENDAR_CLIENT_SECRET: SECRET,
        GOOGLE_CALENDAR_REFRESH_TOKEN: REFRESH } = process.env;
if (!ID || !SECRET || !REFRESH) {
  console.error('Faltam variáveis GOOGLE_CALENDAR_* no .env.local.');
  process.exit(1);
}

// 1. refresh token → access token
const t = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    client_id: ID, client_secret: SECRET,
    refresh_token: REFRESH, grant_type: 'refresh_token',
  }),
}).then(r => r.json());

if (!t.access_token) {
  console.error('Refresh token recusado:', JSON.stringify(t));
  console.error('\nSe o erro for invalid_grant, o token expirou — causa comum: app em modo "Testing" no Google Cloud (tokens morrem em 7 dias). Publique o app e rode google-autorizar.mjs de novo.');
  process.exit(1);
}
console.log('1. access token: ok');

// 2. free/busy dos próximos 7 dias
const ids = (process.env.GOOGLE_CALENDAR_IDS ?? 'primary').split(',').map(s => s.trim());
const agora = new Date();
const fim = new Date(Date.now() + 7 * 864e5);
const fb = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
  method: 'POST',
  headers: { Authorization: `Bearer ${t.access_token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ timeMin: agora.toISOString(), timeMax: fim.toISOString(),
                         items: ids.map(id => ({ id })) }),
}).then(r => r.json());

for (const id of ids) {
  const cal = fb.calendars?.[id];
  if (!cal || cal.errors?.length) {
    console.error(`2. calendário "${id}": INACESSÍVEL`, JSON.stringify(cal?.errors ?? fb));
    process.exit(1);
  }
  console.log(`2. calendário "${id}": ${cal.busy.length} período(s) ocupado(s) nos próximos 7 dias`);
  for (const b of cal.busy.slice(0, 5)) {
    const f = (x) => new Date(x).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    console.log(`     ${f(b.start)} → ${f(b.end)}`);
  }
}
console.log('\nIntegração funcionando. Esses períodos deixarão de aparecer como vagas no site.');
