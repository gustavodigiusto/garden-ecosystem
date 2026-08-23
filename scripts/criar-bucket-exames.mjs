// Cria o bucket PRIVADO onde ficam os PDFs e imagens de exame.
//
//   node scripts/criar-bucket-exames.mjs
//
// Rodar uma vez. É idempotente: se o bucket já existir, só confere
// que ele continua privado e sai.
//
// Por que privado importa aqui e não em outro lugar: um bucket
// público no Supabase serve o arquivo para qualquer pessoa que tenha
// (ou adivinhe) a URL, sem sessão. Resultado de exame é dado sensível
// de saúde — a aplicação emite link assinado de 5 minutos, e é isso.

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

const NOME = 'exames';

const { data: existentes, error: eLista } = await db.storage.listBuckets();
if (eLista) {
  console.error('Não deu para listar os buckets:', eLista.message);
  process.exit(1);
}

const jaExiste = existentes.find((b) => b.name === NOME);

if (jaExiste) {
  console.log(`Bucket "${NOME}" já existe.`);
  if (jaExiste.public) {
    console.error('  ATENÇÃO: ele está PÚBLICO. Fechando…');
    const { error } = await db.storage.updateBucket(NOME, { public: false });
    if (error) {
      console.error('  Falhou:', error.message);
      process.exit(1);
    }
    console.log('  Agora está privado.');
  } else {
    console.log('  Privado, como deve ser.');
  }
  process.exit(0);
}

const { error } = await db.storage.createBucket(NOME, {
  public: false,
  fileSizeLimit: 20 * 1024 * 1024,
  allowedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg', 'image/heic', 'image/webp'],
});

if (error) {
  console.error('Não deu para criar:', error.message);
  process.exit(1);
}

console.log(`Bucket "${NOME}" criado, privado, limite de 20 MB por arquivo.`);
console.log('Os arquivos ficam em <person_id>/<timestamp>-<nome>.');
