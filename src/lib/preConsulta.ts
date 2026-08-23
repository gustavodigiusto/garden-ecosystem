/**
 * As perguntas da anamnese pré-consulta.
 *
 * Vivem aqui, e não dentro do formulário, porque o prontuário precisa
 * das MESMAS perguntas para exibir as respostas — `answers` guarda só
 * `{ id: resposta }`, sem o enunciado. Duas listas seriam duas
 * verdades, e a do médico envelheceria primeiro.
 *
 * Perguntas abertas de propósito: o objetivo é ouvir a pessoa, não
 * calcular nada. Nenhuma resposta gera score, alerta ou interpretação
 * automática (04-juridico-conformidade.md §7).
 */

export type Pergunta = {
  id: string;
  texto: string;
  ajuda?: string;
  tipo: "texto" | "longo" | "escala" | "opcoes";
  opcoes?: string[];
};

export const SECOES: { titulo: string; perguntas: Pergunta[] }[] = [
  {
    titulo: "O que te trouxe aqui",
    perguntas: [
      {
        id: "motivo",
        texto: "O que fez você marcar esta consulta?",
        ajuda: "Pode escrever do seu jeito, sem termos técnicos.",
        tipo: "longo",
      },
      {
        id: "mudar",
        texto: "Se uma única coisa melhorasse na sua saúde, qual seria?",
        tipo: "longo",
      },
    ],
  },
  {
    titulo: "Sono",
    perguntas: [
      { id: "sono_hora", texto: "Que horas costuma dormir e acordar?", tipo: "texto" },
      {
        id: "sono_qualidade",
        texto: "Como você acorda na maioria dos dias?",
        tipo: "opcoes",
        opcoes: ["Descansado", "Mais ou menos", "Cansado", "Muito cansado"],
      },
      {
        id: "sono_obs",
        texto: "Acorda durante a noite? Usa algo para dormir?",
        tipo: "longo",
      },
    ],
  },
  {
    titulo: "Rotina e movimento",
    perguntas: [
      {
        id: "atividade",
        texto: "Você se exercita? Com que frequência?",
        tipo: "texto",
      },
      {
        id: "energia",
        texto: "Como está sua energia ao longo do dia?",
        ajuda: "0 = arrastada o tempo todo · 10 = constante e boa",
        tipo: "escala",
      },
      {
        id: "estresse",
        texto: "Como está seu nível de estresse hoje?",
        ajuda: "0 = tranquilo · 10 = no limite",
        tipo: "escala",
      },
    ],
  },
  {
    titulo: "Alimentação",
    perguntas: [
      {
        id: "alimentacao",
        texto: "Descreva um dia comum de alimentação.",
        ajuda: "Do café da manhã ao jantar, incluindo o que belisca no meio.",
        tipo: "longo",
      },
      { id: "agua", texto: "Quanta água você bebe por dia, mais ou menos?", tipo: "texto" },
    ],
  },
  {
    titulo: "Histórico",
    perguntas: [
      {
        id: "condicoes",
        texto: "Tem alguma condição de saúde diagnosticada?",
        tipo: "longo",
      },
      {
        id: "medicamentos",
        texto: "Usa medicamentos ou suplementos? Quais e em que dose?",
        tipo: "longo",
      },
      { id: "alergias", texto: "Tem alergia a algum medicamento?", tipo: "texto" },
      {
        id: "familia",
        texto: "Alguma doença importante na família?",
        ajuda: "Pais, irmãos e avós — principalmente coração, diabetes e câncer.",
        tipo: "longo",
      },
      {
        id: "exames",
        texto: "Fez exames nos últimos 12 meses?",
        ajuda: "Se tiver os resultados, pode levar para a consulta.",
        tipo: "longo",
      },
    ],
  },
];

/** Enunciado de uma pergunta pelo id gravado em `answers`. */
export function textoDaPergunta(id: string): string {
  for (const s of SECOES) {
    const p = s.perguntas.find((q) => q.id === id);
    if (p) return p.texto;
  }
  return id;
}
