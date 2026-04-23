export interface Consultation {
  date: string; type: string; duration: string;
  subjective: string; objective: string; assessment: string; plan: string;
  tags: string[];
}

export interface LabResult {
  name: string; value: string; unit: string; ref: string;
  status: "optimal" | "good" | "attention" | "critical";
  trend: "up" | "down" | "stable"; prevValue: string;
}

export interface PatientRecord {
  id: string; initials: string; name: string; age: number; sex: string;
  dob: string; phone: string; email: string; memberSince: string;
  score: number; scoreHistory: number[]; status: string; color: string;
  conditions: string[]; allergies: string[];
  vitals: { weight: string; height: string; bmi: string; bp: string; hr: string; temp: string };
  consultations: Consultation[];
  labResults: LabResult[];
  prescriptions: { name: string; dose: string; frequency: string; status: string; since: string }[];
  wearable: {
    device: string; lastSync: string;
    sleep: { score: number; hours: string; rem: string; deep: string; latency: string };
    hrv: { avg: number; trend: string }; readiness: number; steps: string;
  } | null;
}

export const patientsDB: Record<string, PatientRecord> = {
  p001: {
    id: "p001", initials: "MA", name: "Mariana Alves", age: 38, sex: "Feminino",
    dob: "14/06/1988", phone: "(11) 98765-4321", email: "mariana.alves@email.com",
    memberSince: "Nov 2025", score: 91, scoreHistory: [72, 78, 83, 86, 89, 91],
    status: "ativo", color: "#5A9B93",
    conditions: ["Otimização Hormonal", "Hipotireoidismo subclínico"],
    allergies: ["Dipirona"],
    vitals: { weight: "62 kg", height: "1.65 m", bmi: "22.8", bp: "118/76", hr: "64 bpm", temp: "36.4°C" },
    consultations: [
      {
        date: "10 Abr 2026", type: "Presencial", duration: "45 min",
        subjective: "Paciente relata melhora significativa na energia matinal após ajuste do levotiroxina. Ainda apresenta dificuldade para adormecer — latência > 30min. Nega queixas gastrointestinais. Adesão ao protocolo de exercícios 4x/semana.",
        objective: "PA 118/76, FC 64, IMC 22.8. Tireoide sem nódulos palpáveis. Pele com boa elasticidade. Reflexos preservados.",
        assessment: "TSH normalizado (2.1 mUI/L). Perfil lipídico otimizado. Latência de sono persistente — considerar ajuste de higiene do sono + suplementação de magnésio treonato.",
        plan: "1. Manter Levotiroxina 50mcg/dia\n2. Iniciar Magnésio L-Treonato 2g antes de dormir\n3. Protocolo de restrição de luz azul pós-21h\n4. Retorno em 35 dias com novo painel hormonal",
        tags: ["Tireoide", "Sono", "Hormonal"],
      },
      {
        date: "04 Mar 2026", type: "Online", duration: "30 min",
        subjective: "Primeira consulta de acompanhamento. Relata fadiga vespertina e ganho de 2kg nos últimos 2 meses. Sono fragmentado — acorda 2-3x por noite.",
        objective: "Exames: TSH 5.8 mUI/L (↑), T4L 0.9 ng/dL (limítrofe), Cortisol matinal 18 μg/dL, HOMA-IR 1.8.",
        assessment: "Hipotireoidismo subclínico confirmado. HOMA-IR dentro da faixa, porém limítrofe. Cortisol elevado compatível com estresse crônico.",
        plan: "1. Iniciar Levotiroxina 50mcg em jejum\n2. Vitamina D 5000 UI/dia\n3. Reduzir cafeína para 1 café até 12h\n4. Retorno em 35 dias",
        tags: ["Tireoide", "Metabolismo"],
      },
      {
        date: "28 Jan 2026", type: "Presencial", duration: "60 min",
        subjective: "Consulta inicial — Onboarding concluído. Paciente busca otimização hormonal e performance cognitiva. Histórico familiar: mãe com hipotireoidismo.",
        objective: "Exame físico sem alterações significativas. Peso 60kg, PA 120/78.",
        assessment: "Perfil clínico sugestivo de investigação tireoidiana. Solicitar painel completo.",
        plan: "1. Solicitar: TSH, T4L, T3, Anti-TPO, Cortisol, HOMA-IR, Vitamina D, B12, Ferritina, Hemograma\n2. Formulário de sono e cronobiologia\n3. Retorno com exames em 30 dias",
        tags: ["Onboarding", "Check-up"],
      },
    ],
    labResults: [
      { name: "TSH", value: "2.1", unit: "mUI/L", ref: "0.4–4.0", status: "optimal", trend: "down", prevValue: "5.8" },
      { name: "T4 Livre", value: "1.2", unit: "ng/dL", ref: "0.8–1.8", status: "optimal", trend: "up", prevValue: "0.9" },
      { name: "Vitamina D", value: "48", unit: "ng/mL", ref: "30–60", status: "optimal", trend: "up", prevValue: "22" },
      { name: "Ferritina", value: "65", unit: "ng/mL", ref: "20–200", status: "good", trend: "stable", prevValue: "58" },
      { name: "HOMA-IR", value: "1.8", unit: "", ref: "<2.5", status: "attention", trend: "stable", prevValue: "1.9" },
      { name: "Cortisol", value: "14", unit: "μg/dL", ref: "5–25", status: "good", trend: "down", prevValue: "18" },
      { name: "B12", value: "580", unit: "pg/mL", ref: "200–900", status: "good", trend: "up", prevValue: "340" },
      { name: "Hemoglobina", value: "13.2", unit: "g/dL", ref: "12–16", status: "good", trend: "stable", prevValue: "13.0" },
    ],
    prescriptions: [
      { name: "Levotiroxina", dose: "50 mcg", frequency: "1x/dia em jejum", status: "ativa", since: "04 Mar 2026" },
      { name: "Magnésio L-Treonato", dose: "2g", frequency: "1x à noite", status: "ativa", since: "10 Abr 2026" },
      { name: "Vitamina D3", dose: "5000 UI", frequency: "1x/dia com gordura", status: "ativa", since: "04 Mar 2026" },
    ],
    wearable: {
      device: "Oura Ring Gen 3",
      lastSync: "Hoje, 07:32",
      sleep: { score: 82, hours: "7h12", rem: "1h48", deep: "1h24", latency: "28 min" },
      hrv: { avg: 42, trend: "up" },
      readiness: 84,
      steps: "8.240",
    },
  },
};

export const defaultPatient: PatientRecord = {
  id: "p002", initials: "CR", name: "Carlos Roque", age: 52, sex: "Masculino",
  dob: "03/11/1973", phone: "(11) 91234-5678", email: "carlos.r@email.com",
  memberSince: "Jan 2026", score: 64, scoreHistory: [52, 55, 58, 60, 62, 64],
  status: "atenção", color: "#FF8B45",
  conditions: ["Resistência Insulínica", "Esteatose Hepática Grau I"],
  allergies: [],
  vitals: { weight: "92 kg", height: "1.78 m", bmi: "29.0", bp: "134/86", hr: "78 bpm", temp: "36.5°C" },
  consultations: [
    {
      date: "29 Mar 2026", type: "Presencial", duration: "50 min",
      subjective: "Paciente relata fome excessiva pós-prandial e sonolência após almoço. Tentou reduzir carboidratos mas sem consistência. Nega exercícios regulares.",
      objective: "PA 134/86, FC 78, IMC 29.0. Circunferência abdominal 102cm. Acantose nigricans em axila.",
      assessment: "HOMA-IR 4.2 confirmando resistência insulínica. Esteatose grau I em USG. Risco cardiovascular moderado.",
      plan: "1. Protocolo alimentar low-carb com janela 16:8\n2. Caminhada pós-prandial 15min obrigatória\n3. Berberina 500mg 2x/dia\n4. Ômega-3 DHA 2g/dia\n5. Retorno em 45 dias com glicemia de jejum e HbA1c",
      tags: ["Metabolismo", "Resistência Insulínica"],
    },
  ],
  labResults: [
    { name: "HOMA-IR", value: "4.2", unit: "", ref: "<2.5", status: "critical", trend: "up", prevValue: "3.6" },
    { name: "Glicemia Jejum", value: "108", unit: "mg/dL", ref: "70–99", status: "attention", trend: "up", prevValue: "102" },
    { name: "HbA1c", value: "5.9", unit: "%", ref: "<5.7", status: "attention", trend: "up", prevValue: "5.6" },
    { name: "Triglicerídeos", value: "210", unit: "mg/dL", ref: "<150", status: "critical", trend: "up", prevValue: "188" },
    { name: "HDL", value: "38", unit: "mg/dL", ref: ">40", status: "attention", trend: "down", prevValue: "42" },
    { name: "TGP (ALT)", value: "52", unit: "U/L", ref: "<41", status: "attention", trend: "up", prevValue: "44" },
  ],
  prescriptions: [
    { name: "Berberina", dose: "500 mg", frequency: "2x/dia antes das refeições", status: "ativa", since: "29 Mar 2026" },
    { name: "Ômega-3 DHA", dose: "2g", frequency: "1x/dia com almoço", status: "ativa", since: "29 Mar 2026" },
  ],
  wearable: null,
};
