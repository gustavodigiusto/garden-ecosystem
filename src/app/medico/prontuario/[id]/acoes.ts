"use server";

import { revalidatePath } from "next/cache";
import { exigirMedico } from "@/lib/auth";
import { serverDbComoAtor } from "@/lib/supabase";
import { BUCKET_EXAMES } from "@/lib/prontuario";

/**
 * Escrita no prontuário.
 *
 * Três regras que o banco impõe e a interface precisa respeitar em
 * vez de contornar (0004_clinical.sql):
 *
 *   1. Encontro assinado é imutável. Corrigir = adendo.
 *   2. Registro clínico não se apaga. Não existe ação de excluir.
 *   3. shared_summary é a ÚNICA coluna editável depois da
 *      assinatura — é texto para o paciente, não raciocínio clínico.
 *
 * Toda ação começa por exigirMedico(): Server Action é endpoint HTTP,
 * a página estar protegida não protege a ação.
 */

type Resultado = { ok: true } | { ok: false; erro: string };
type ResultadoCom<T> = ({ ok: true } & T) | { ok: false; erro: string };

const vazio = (s: string | null | undefined) => !s || s.trim().length === 0;

/** Mensagem do Supabase, que é objeto simples e não Error. */
function mensagem(e: { message?: string; details?: string } | null): string {
  return e?.message || e?.details || "Erro desconhecido no banco.";
}

export type CamposEncontro = {
  occurred_at: string;
  modality: "online" | "presencial";
  duration_min: number | null;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  tags: string[];
  shared_summary: string;
  appointment_id: string | null;
};

/** Cria o encontro como RASCUNHO. Assinar é um segundo gesto, deliberado. */
export async function criarEncontro(
  personId: string,
  campos: CamposEncontro
): Promise<ResultadoCom<{ id: string }>> {
  const s = await exigirMedico();

  if (vazio(campos.subjective) && vazio(campos.assessment) && vazio(campos.plan))
    return { ok: false, erro: "Um registro precisa de pelo menos subjetivo, avaliação ou plano." };
  if (!campos.occurred_at) return { ok: false, erro: "Informe quando o encontro aconteceu." };

  const { data, error } = await serverDbComoAtor(s.userId)
    .schema("clinical")
    .from("encounter")
    .insert({
      person_id: personId,
      appointment_id: campos.appointment_id,
      occurred_at: campos.occurred_at,
      modality: campos.modality,
      duration_min: campos.duration_min,
      subjective: campos.subjective.trim() || null,
      objective: campos.objective.trim() || null,
      assessment: campos.assessment.trim() || null,
      plan: campos.plan.trim() || null,
      tags: campos.tags,
      shared_summary: campos.shared_summary.trim() || null,
    })
    .select("id")
    .single();

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true, id: data.id };
}

/** Só funciona enquanto o encontro é rascunho — o gatilho do banco garante. */
export async function atualizarEncontro(
  personId: string,
  encounterId: string,
  campos: CamposEncontro
): Promise<Resultado> {
  const s = await exigirMedico();

  const { error } = await serverDbComoAtor(s.userId)
    .schema("clinical")
    .from("encounter")
    .update({
      occurred_at: campos.occurred_at,
      modality: campos.modality,
      duration_min: campos.duration_min,
      subjective: campos.subjective.trim() || null,
      objective: campos.objective.trim() || null,
      assessment: campos.assessment.trim() || null,
      plan: campos.plan.trim() || null,
      tags: campos.tags,
      shared_summary: campos.shared_summary.trim() || null,
      appointment_id: campos.appointment_id,
    })
    .eq("id", encounterId)
    .is("signed_at", null);

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true };
}

/**
 * Assina. A partir daqui o registro é imutável e a linha do tempo do
 * paciente passa a enxergar o resumo compartilhado (content.patient_timeline
 * exige signed_at não nulo).
 */
export async function assinarEncontro(
  personId: string,
  encounterId: string
): Promise<Resultado> {
  const s = await exigirMedico();
  const db = serverDbComoAtor(s.userId);

  const { data: atual, error: eBusca } = await db
    .schema("clinical")
    .from("encounter")
    .select("signed_at, subjective, assessment, plan")
    .eq("id", encounterId)
    .maybeSingle();

  if (eBusca) return { ok: false, erro: mensagem(eBusca) };
  if (!atual) return { ok: false, erro: "Registro não encontrado." };
  if (atual.signed_at) return { ok: false, erro: "Este registro já está assinado." };
  if (vazio(atual.subjective) && vazio(atual.assessment) && vazio(atual.plan))
    return { ok: false, erro: "Não dá para assinar um registro vazio." };

  const { error } = await db
    .schema("clinical")
    .from("encounter")
    .update({ signed_at: new Date().toISOString() })
    .eq("id", encounterId)
    .is("signed_at", null);

  if (error) return { ok: false, erro: mensagem(error) };

  await db.schema("core").from("domain_events").insert({
    event_type: "prontuario.encontro_assinado",
    person_id: personId,
    actor: "medico",
    payload: { encounter_id: encounterId },
  });

  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true };
}

/** A única forma de corrigir um registro assinado. */
export async function adicionarAdendo(
  personId: string,
  encounterId: string,
  texto: string
): Promise<Resultado> {
  const s = await exigirMedico();
  if (vazio(texto)) return { ok: false, erro: "Escreva o adendo." };

  const { error } = await serverDbComoAtor(s.userId)
    .schema("clinical")
    .from("encounter_amendment")
    .insert({ encounter_id: encounterId, text: texto.trim() });

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true };
}

/**
 * Resumo para o paciente. Editável mesmo depois da assinatura — é o
 * que o gatilho do 0004 abre de exceção, de propósito: escrever para
 * o paciente não é alterar o registro clínico.
 */
export async function salvarResumoCompartilhado(
  personId: string,
  encounterId: string,
  texto: string
): Promise<Resultado> {
  const s = await exigirMedico();

  const { error } = await serverDbComoAtor(s.userId)
    .schema("clinical")
    .from("encounter")
    .update({ shared_summary: texto.trim() || null })
    .eq("id", encounterId);

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true };
}

// -------------------------------------------------------------
// Exames — guardamos medida, nunca interpretação automática
// -------------------------------------------------------------

export async function adicionarExame(
  personId: string,
  campos: {
    collected_on: string;
    name: string;
    value: string;
    unit: string;
    ref_range: string;
  }
): Promise<Resultado> {
  const s = await exigirMedico();
  if (vazio(campos.name)) return { ok: false, erro: "Informe o nome do exame." };
  if (!campos.collected_on) return { ok: false, erro: "Informe a data da coleta." };

  // Número quando é número, texto quando não é ("não reagente").
  const bruto = campos.value.trim().replace(",", ".");
  const numero = bruto !== "" && Number.isFinite(Number(bruto)) ? Number(bruto) : null;

  const { error } = await serverDbComoAtor(s.userId)
    .schema("clinical")
    .from("lab_result")
    .insert({
      person_id: personId,
      collected_on: campos.collected_on,
      name: campos.name.trim(),
      value: numero,
      value_text: numero === null && bruto !== "" ? bruto : null,
      unit: campos.unit.trim() || null,
      ref_range: campos.ref_range.trim() || null,
    });

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true };
}

/**
 * Upload do PDF/imagem do exame para o Storage PRIVADO.
 *
 * O arquivo nunca fica público: a visualização passa por
 * urlDoExame(), que emite um link assinado de curta duração.
 */
export async function anexarArquivoDeExame(
  personId: string,
  formData: FormData
): Promise<Resultado> {
  const s = await exigirMedico();
  const arquivo = formData.get("arquivo");
  const examId = String(formData.get("exameId") ?? "");

  if (!(arquivo instanceof File) || arquivo.size === 0)
    return { ok: false, erro: "Escolha um arquivo." };
  if (arquivo.size > 20 * 1024 * 1024)
    return { ok: false, erro: "Arquivo maior que 20 MB." };

  const db = serverDbComoAtor(s.userId);
  const limpo = arquivo.name.replace(/[^\w.\-]+/g, "_").slice(-80);
  const caminho = `${personId}/${Date.now()}-${limpo}`;

  const { error: eUpload } = await db.storage
    .from(BUCKET_EXAMES)
    .upload(caminho, arquivo, { contentType: arquivo.type || undefined, upsert: false });

  if (eUpload) return { ok: false, erro: eUpload.message };

  const { error } = await db
    .schema("clinical")
    .from("lab_result")
    .update({ source_file: caminho })
    .eq("id", examId);

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true };
}

/** Link assinado, válido por 5 minutos. Cada emissão vira linha na auditoria. */
export async function urlDoExame(
  personId: string,
  caminho: string
): Promise<ResultadoCom<{ url: string }>> {
  const s = await exigirMedico();
  const db = serverDbComoAtor(s.userId);

  const { data, error } = await db.storage
    .from(BUCKET_EXAMES)
    .createSignedUrl(caminho, 300);

  if (error || !data) return { ok: false, erro: error?.message ?? "Arquivo indisponível." };

  await db.schema("core").rpc("registrar_leitura", {
    p_resource: "clinical.lab_result.arquivo",
    p_resource_id: personId,
    p_detail: { caminho },
  });

  return { ok: true, url: data.signedUrl };
}

// -------------------------------------------------------------
// Prescrições
// -------------------------------------------------------------

export async function adicionarPrescricao(
  personId: string,
  campos: { name: string; dose: string; frequency: string; started_on: string }
): Promise<Resultado> {
  const s = await exigirMedico();
  if (vazio(campos.name)) return { ok: false, erro: "Informe o nome." };

  const { error } = await serverDbComoAtor(s.userId)
    .schema("clinical")
    .from("prescription")
    .insert({
      person_id: personId,
      name: campos.name.trim(),
      dose: campos.dose.trim() || null,
      frequency: campos.frequency.trim() || null,
      started_on: campos.started_on || new Date().toISOString().slice(0, 10),
    });

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true };
}

/** Suspender é datar o fim, não apagar: o histórico de uso importa. */
export async function encerrarPrescricao(
  personId: string,
  prescricaoId: string
): Promise<Resultado> {
  const s = await exigirMedico();

  const { error } = await serverDbComoAtor(s.userId)
    .schema("clinical")
    .from("prescription")
    .update({ ended_on: new Date().toISOString().slice(0, 10) })
    .eq("id", prescricaoId);

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  return { ok: true };
}

// -------------------------------------------------------------
// Relacionamento — a cadência que veio do Care-Tracker
// -------------------------------------------------------------

export async function registrarInteracao(
  personId: string,
  campos: { type: string; occurred_at: string; notes: string }
): Promise<Resultado> {
  const s = await exigirMedico();

  const { error } = await serverDbComoAtor(s.userId)
    .schema("crm")
    .from("interaction")
    .insert({
      person_id: personId,
      type: campos.type,
      occurred_at: campos.occurred_at || new Date().toISOString(),
      notes: campos.notes.trim() || null,
    });

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath(`/medico/prontuario/${personId}`);
  revalidatePath("/medico/pacientes");
  return { ok: true };
}
