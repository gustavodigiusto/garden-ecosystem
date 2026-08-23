import { serverDbComoAtor } from "@/lib/supabase";

/**
 * Leitura do prontuário.
 *
 * Tudo aqui usa serverDbComoAtor(): o schema `clinical` só é tocado
 * por um cliente que declara quem está agindo, para que a trilha de
 * auditoria tenha ator de verdade (migração 0010).
 *
 * Nada nesta camada interpreta resultado de exame, calcula índice ou
 * classifica risco. O sistema guarda MEDIDA e TEXTO — a leitura
 * clínica é do médico (04-juridico-conformidade.md §7).
 */

export const BUCKET_EXAMES = "exames";

export type Pessoa = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  birth_date: string | null;
  cpf: string | null;
  stage: "lead" | "agendado" | "ativo" | "inativo" | "arquivado";
  source: string | null;
  created_at: string;
};

export type Adendo = { id: string; text: string; created_at: string };

export type Encontro = {
  id: string;
  person_id: string;
  appointment_id: string | null;
  occurred_at: string;
  modality: "online" | "presencial";
  duration_min: number | null;
  subjective: string | null;
  objective: string | null;
  assessment: string | null;
  plan: string | null;
  tags: string[];
  shared_summary: string | null;
  signed_at: string | null;
  created_at: string;
  adendos: Adendo[];
};

export type Exame = {
  id: string;
  collected_on: string;
  name: string;
  value: number | null;
  value_text: string | null;
  unit: string | null;
  ref_range: string | null;
  source_file: string | null;
};

export type Prescricao = {
  id: string;
  name: string;
  dose: string | null;
  frequency: string | null;
  started_on: string | null;
  ended_on: string | null;
  active: boolean;
};

export type Consulta = {
  id: string;
  starts_at: string;
  ends_at: string;
  modality: string;
  offer_id: string;
  status: string;
  is_first_visit: boolean;
  patient_note: string | null;
};

export type Anamnese = {
  id: string;
  submitted_at: string | null;
  answers: Record<string, string> | null;
};

export type Interacao = {
  id: string;
  type: string;
  occurred_at: string;
  notes: string | null;
};

export type Cadencia = {
  frequency_days: number | null;
  last_contact_at: string | null;
  paused: boolean;
  notes: string | null;
  next_contact_at: string | null;
  status: string | null;
};

export type Prontuario = {
  pessoa: Pessoa;
  encontros: Encontro[];
  exames: Exame[];
  prescricoes: Prescricao[];
  consultas: Consulta[];
  anamneses: Anamnese[];
  interacoes: Interacao[];
  cadencia: Cadencia | null;
};

/** Idade em anos completos. Nulo quando não há data de nascimento. */
export function idade(nascimento: string | null): number | null {
  if (!nascimento) return null;
  const n = new Date(nascimento);
  if (Number.isNaN(n.getTime())) return null;
  const hoje = new Date();
  let anos = hoje.getFullYear() - n.getFullYear();
  const mes = hoje.getMonth() - n.getMonth();
  if (mes < 0 || (mes === 0 && hoje.getDate() < n.getDate())) anos--;
  return anos;
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : ""))
    .toUpperCase();
}

/**
 * Carrega o prontuário inteiro e REGISTRA A LEITURA.
 *
 * O registro é feito antes de devolver: se a auditoria falhar, a
 * leitura ainda acontece — mas o erro aparece no log. Bloquear o
 * atendimento porque a auditoria caiu seria pior que o problema.
 */
export async function carregarProntuario(
  userId: string,
  personId: string
): Promise<Prontuario | null> {
  const db = serverDbComoAtor(userId);

  const { data: pessoa, error } = await db
    .schema("core")
    .from("person")
    .select("id, full_name, email, phone, birth_date, cpf, stage, source, created_at")
    .eq("id", personId)
    .maybeSingle();

  if (error) {
    console.error("[prontuario] pessoa:", error.message);
    return null;
  }
  if (!pessoa) return null;

  const clinical = db.schema("clinical");

  // Os encontros vêm primeiro: os adendos são buscados por id de
  // encontro, e não por pessoa — encounter_amendment não guarda
  // person_id, e varrer a tabela inteira para filtrar em memória
  // seria vazamento esperando acontecer.
  const { data: encontrosData } = await clinical
    .from("encounter")
    .select("*")
    .eq("person_id", personId)
    .order("occurred_at", { ascending: false });

  const listaEncontros = (encontrosData ?? []) as Encontro[];

  const [adendos, exames, prescricoes, consultas, anamneses, interacoes, cadencia] =
    await Promise.all([
      listaEncontros.length
        ? clinical
            .from("encounter_amendment")
            .select("*")
            .in("encounter_id", listaEncontros.map((e) => e.id))
            .order("created_at")
        : Promise.resolve({ data: [] as unknown[] }),
      clinical.from("lab_result").select("*").eq("person_id", personId).order("collected_on", { ascending: false }),
      clinical.from("prescription").select("*").eq("person_id", personId).order("started_on", { ascending: false }),
      db.schema("scheduling").from("appointment").select("*").eq("person_id", personId).order("starts_at", { ascending: false }),
      clinical.from("intake_form").select("id, submitted_at, answers").eq("person_id", personId).not("submitted_at", "is", null).order("submitted_at", { ascending: false }),
      db.schema("crm").from("interaction").select("id, type, occurred_at, notes").eq("person_id", personId).order("occurred_at", { ascending: false }).limit(50),
      db.schema("crm").from("relationship_status").select("*").eq("person_id", personId).maybeSingle(),
    ]);

  const porEncontro = new Map<string, Adendo[]>();
  for (const a of (adendos.data ?? []) as (Adendo & { encounter_id: string })[]) {
    porEncontro.set(a.encounter_id, [
      ...(porEncontro.get(a.encounter_id) ?? []),
      { id: a.id, text: a.text, created_at: a.created_at },
    ]);
  }

  const { error: eAuditoria } = await db.schema("core").rpc("registrar_leitura", {
    p_resource: "clinical.encounter",
    p_resource_id: personId,
    p_detail: { encontros: listaEncontros.length, via: "prontuario" },
  });
  if (eAuditoria) console.error("[prontuario] auditoria de leitura:", eAuditoria.message);

  return {
    pessoa: pessoa as Pessoa,
    encontros: listaEncontros.map((e) => ({ ...e, adendos: porEncontro.get(e.id) ?? [] })),
    exames: (exames.data ?? []) as Exame[],
    prescricoes: (prescricoes.data ?? []) as Prescricao[],
    consultas: (consultas.data ?? []) as Consulta[],
    anamneses: (anamneses.data ?? []) as Anamnese[],
    interacoes: (interacoes.data ?? []) as Interacao[],
    cadencia: (cadencia.data as Cadencia | null) ?? null,
  };
}
