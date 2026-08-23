"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirMedico } from "@/lib/auth";
import { serverDbComoAtor } from "@/lib/supabase";

/**
 * Ações da lista de pacientes.
 *
 * Aqui vive o que o Care-Tracker fazia em localStorage: a cadência de
 * contato e o estágio de relacionamento. Dado de marketing, schema
 * `crm` — nunca misturado com o prontuário.
 */

type Resultado = { ok: true } | { ok: false; erro: string };

const mensagem = (e: { message?: string } | null) => e?.message ?? "Erro no banco.";

const ESTAGIOS = ["lead", "agendado", "ativo", "inativo", "arquivado"] as const;
export type Estagio = (typeof ESTAGIOS)[number];

export async function definirCadencia(
  personId: string,
  dados: { frequency_days: number | null; paused: boolean; notes: string }
): Promise<Resultado> {
  const s = await exigirMedico();

  if (dados.frequency_days !== null && dados.frequency_days < 1)
    return { ok: false, erro: "A frequência precisa ser de pelo menos 1 dia." };

  const { error } = await serverDbComoAtor(s.userId)
    .schema("crm")
    .from("relationship")
    .upsert(
      {
        person_id: personId,
        frequency_days: dados.frequency_days,
        paused: dados.paused,
        notes: dados.notes.trim() || null,
      },
      { onConflict: "person_id" }
    );

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath("/medico/pacientes");
  return { ok: true };
}

/**
 * Muda o estágio de relacionamento.
 *
 * NÃO afeta retenção de prontuário: 'arquivado' é marketing, o
 * registro clínico continua guardado por 20 anos (core.person.stage,
 * comentário na 0001).
 */
export async function mudarEstagio(personId: string, estagio: Estagio): Promise<Resultado> {
  const s = await exigirMedico();
  if (!ESTAGIOS.includes(estagio)) return { ok: false, erro: "Estágio inválido." };

  const { error } = await serverDbComoAtor(s.userId)
    .schema("core")
    .from("person")
    .update({ stage: estagio })
    .eq("id", personId);

  if (error) return { ok: false, erro: mensagem(error) };
  revalidatePath("/medico/pacientes");
  return { ok: true };
}

/**
 * Cadastro manual — para quem chega por fora do site (indicação,
 * telefone, consultório). Quem agenda pelo site já nasce em
 * core.person pelo próprio fluxo.
 */
export async function criarPessoa(dados: {
  full_name: string;
  email: string;
  phone: string;
  birth_date: string;
  cpf: string;
  source: string;
}): Promise<Resultado> {
  const s = await exigirMedico();

  if (!dados.full_name.trim()) return { ok: false, erro: "O nome é obrigatório." };

  const email = dados.email.trim().toLowerCase() || null;
  const db = serverDbComoAtor(s.userId);

  if (email) {
    const { data: existente } = await db
      .schema("core")
      .from("person")
      .select("id, full_name")
      .ilike("email", email)
      .maybeSingle();

    if (existente)
      return {
        ok: false,
        erro: `Esse e-mail já é de ${existente.full_name}. Abra o prontuário dessa pessoa em vez de criar outra.`,
      };
  }

  const { data, error } = await db
    .schema("core")
    .from("person")
    .insert({
      full_name: dados.full_name.trim(),
      email,
      phone: dados.phone.trim() || null,
      birth_date: dados.birth_date || null,
      cpf: dados.cpf.replace(/\D/g, "") || null,
      source: dados.source || "manual",
      stage: "ativo",
    })
    .select("id")
    .single();

  if (error) return { ok: false, erro: mensagem(error) };

  await db.schema("core").from("domain_events").insert({
    event_type: "pessoa.cadastrada_manualmente",
    person_id: data.id,
    actor: "medico",
    payload: { source: dados.source || "manual" },
  });

  revalidatePath("/medico/pacientes");
  redirect(`/medico/prontuario/${data.id}`);
}
