// Copia a escada de oferta do garden-business para dentro do ecosystem.
//
//   node scripts/sync-ofertas.mjs
//
// POR QUE existe: a fonte da verdade dos preços é
// `Garden/apps/business/data/state.json` — você edita lá, no painel de
// negócio. Mas a Vercel só publica a pasta do ecosystem, então ele não
// consegue ler um arquivo de um app irmão em produção.
//
// A solução é uma cópia explícita: roda-se este script quando o preço
// muda, e o commit registra a mudança. Uma etapa consciente é melhor
// que um preço divergente entre o painel e o site.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const ORIGEM = resolve('../business/data/state.json');
const DESTINO = resolve('data/ofertas.json');

const state = JSON.parse(readFileSync(ORIGEM, 'utf8'));

const ativos = state.offer.ladder.filter((o) => o.status === 'ativo');

// Ordem de exibição nos cartões: entrada, principal, avulso.
// O principal fica no meio porque é o que se quer vender.
const ordem = ['o2', 'o3', 'o4'];
const ofertas = ordem
  .map((id) => ativos.find((o) => o.id === id))
  .filter(Boolean)
  .map((o) => ({
    // 'checkup' desde 11/08/2026 (era 'avulsa'; trocado antes de
    // existir qualquer agendamento real com o id antigo)
    id: { o2: 'avaliacao', o3: 'acompanhamento', o4: 'checkup' }[o.id],
    tier: o.tier,
    nome: o.name,
    preco: o.price,
    duracaoMin: 60,
    destaque: o.id === 'o3',
    inclui: o.deliverables ?? [],
    naoInclui: o.notIncluded ?? [],
  }));

const saida = {
  geradoEm: new Date().toISOString(),
  origem: 'garden-business/data/state.json',
  medico: {
    nome: state.business.owner,
    crm: state.business.crm,
    promessa: state.business.promise,
  },
  // Enquanto não houver parecer do CRM-SP sobre divulgação de preço,
  // isto pode virar false e os cartões escondem o valor sem redeploy
  // de código — ver Garden/docs/04-juridico-conformidade.md §4.
  exibirPreco: true,
  ofertas,
};

mkdirSync(dirname(DESTINO), { recursive: true });
writeFileSync(DESTINO, JSON.stringify(saida, null, 2) + '\n', 'utf8');

console.log(`ofertas sincronizadas: ${ofertas.length}`);
for (const o of ofertas) {
  console.log(`  ${o.id.padEnd(16)} R$ ${o.preco}  ${o.destaque ? '(destaque)' : ''}`);
}
console.log(`\n-> ${DESTINO}`);
