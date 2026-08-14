// Autorização única do Google Calendar (obtém o refresh token).
//
//   node scripts/google-autorizar.mjs
//
// Pré-requisitos no .env.local:
//   GOOGLE_CALENDAR_CLIENT_ID=...
//   GOOGLE_CALENDAR_CLIENT_SECRET=...
//
// O que ele faz:
//   1. sobe um servidor local em http://127.0.0.1:8765
//   2. imprime a URL de autorização — abra no navegador, entre com a
//      SUA conta Google (a dona da agenda) e aceite
//   3. recebe o código de volta, troca por tokens e imprime o
//      GOOGLE_CALENDAR_REFRESH_TOKEN para você colar no .env.local
//      e na Vercel
//
// Escopo pedido: calendar.readonly — o Garden só LÊ, nunca escreve.
//
// IMPORTANTE: a tela de consentimento do Google Cloud precisa estar
// com o app PUBLICADO ("In production"), não em "Testing" — em modo
// teste o refresh token EXPIRA EM 7 DIAS e a integração morre em
// silêncio. Ver Garden/docs/12-google-calendar.md, passo 3.

import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

for (const l of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, '');
}

const CLIENT_ID = process.env.GOOGLE_CALENDAR_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error(
    '\nFaltam GOOGLE_CALENDAR_CLIENT_ID e/ou GOOGLE_CALENDAR_CLIENT_SECRET no .env.local.\n' +
    'Crie as credenciais primeiro — passo a passo em Garden/docs/12-google-calendar.md.\n'
  );
  process.exit(1);
}

const PORTA = 8765;
const REDIRECT = `http://127.0.0.1:${PORTA}`;

const url =
  'https://accounts.google.com/o/oauth2/v2/auth?' +
  new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/calendar.readonly',
    access_type: 'offline',   // sem isto não vem refresh token
    prompt: 'consent',        // força novo refresh token mesmo se já autorizou antes
  });

const servidor = createServer(async (req, res) => {
  const u = new URL(req.url, REDIRECT);
  const code = u.searchParams.get('code');
  const erro = u.searchParams.get('error');

  if (erro) {
    res.end('Autorização negada. Pode fechar esta aba.');
    console.error(`\nAutorização negada: ${erro}`);
    process.exit(1);
  }
  if (!code) { res.end(''); return; }

  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: REDIRECT,
      grant_type: 'authorization_code',
    }),
  });
  const j = await r.json().catch(() => ({}));

  if (!r.ok || !j.refresh_token) {
    res.end('Algo falhou na troca do código. Veja o terminal.');
    console.error('\nFalha na troca do código:', JSON.stringify(j, null, 2));
    if (j.access_token && !j.refresh_token) {
      console.error(
        '\nVeio access token mas NÃO veio refresh token. Causa comum: uma\n' +
        'autorização anterior ainda ativa. Revogue o acesso do app em\n' +
        'https://myaccount.google.com/permissions e rode de novo.'
      );
    }
    process.exit(1);
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end('<h2>Autorizado ✓</h2>Pode fechar esta aba e voltar ao terminal.');

  console.log('\n─'.repeat(1));
  console.log('AUTORIZADO. Adicione ao .env.local E às variáveis da Vercel:\n');
  console.log(`GOOGLE_CALENDAR_REFRESH_TOKEN=${j.refresh_token}\n`);
  console.log('Depois teste com:  node scripts/google-testar.mjs\n');
  setTimeout(() => process.exit(0), 200);
});

servidor.listen(PORTA, '127.0.0.1', () => {
  console.log('\n1. Abra esta URL no navegador (conta dona da agenda):\n');
  console.log(url);
  console.log('\n2. Se aparecer "app não verificado": Avançado → Acessar (é o seu próprio app).');
  console.log('3. Aceite a leitura da agenda e volte aqui.\n');
  console.log(`Aguardando em ${REDIRECT} …`);
});
