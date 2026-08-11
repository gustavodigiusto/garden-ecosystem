"use server";

import { revalidatePath } from "next/cache";
import { exigirMedico } from "@/lib/auth";
import { serverDb } from "@/lib/supabase";

/**
 * Ações da agenda.
 *
 * Toda função começa por exigirMedico(). Server Action é um endpoint
 * HTTP como qualquer outro — não basta a página estar protegida, cada
 * ação precisa verificar por conta própria.
 */

type Resultado = { ok: true } | { ok: false; erro: string };

export async function criarRegra(dados: {
  weekday: number;
  start_time: string;
  end_time: string;
  modality: "online" | "presencial";
  slot_minutes: number;
  buffer_minutes: number;
}): Promise<Resultado> {
  await exigirMedico();

  if (dados.end_time <= dados.start_time)
    return { ok: false, erro: "O fim precisa ser depois do início." };

  const { error } = await serverDb()
    .schema("scheduling")
    .from("availability_rule")
    .insert({ ...dados, active: true });

  if (error) return { ok: false, erro: error.message };
  revalidatePath("/medico/agenda");
  return { ok: true };
}

/**
 * Junta regras contíguas do mesmo dia e modalidade numa só.
 *
 * Existe porque é fácil criar uma regra por consulta em vez de uma por
 * turno — o resultado é idêntico, mas manter fica pior: mudar o horário
 * de um dia vira várias edições em vez de uma.
 */
export async function mesclarRegras(ids: string[]): Promise<Resultado> {
  await exigirMedico();
  if (ids.length < 2) return { ok: false, erro: "Nada a juntar." };

  const db = serverDb().schema("scheduling");
  const { data: regras, error } = await db
    .from("availability_rule")
    .select("*")
    .in("id", ids);

  if (error) return { ok: false, erro: error.message };
  if (!regras || regras.length < 2) return { ok: false, erro: "Regras não encontradas." };

  const base = regras[0];
  const mesmoGrupo = regras.every(
    (r) =>
      r.weekday === base.weekday &&
      r.modality === base.modality &&
      r.slot_minutes === base.slot_minutes &&
      r.buffer_minutes === base.buffer_minutes
  );
  if (!mesmoGrupo)
    return { ok: false, erro: "Só dá para juntar regras do mesmo dia, modalidade e duração." };

  const ordenadas = [...regras].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const { error: eNova } = await db.from("availability_rule").insert({
    weekday: base.weekday,
    start_time: ordenadas[0].start_time,
    end_time: ordenadas[ordenadas.length - 1].end_time,
    modality: base.modality,
    slot_minutes: base.slot_minutes,
    buffer_minutes: base.buffer_minutes,
    active: true,
  });
  if (eNova) return { ok: false, erro: eNova.message };

  const { error: eApaga } = await db.from("availability_rule").delete().in("id", ids);
  if (eApaga) return { ok: false, erro: eApaga.message };

  revalidatePath("/medico/agenda");
  return { ok: true };
}

export async function alternarRegra(id: string, ativa: boolean): Promise<Resultado> {
  await exigirMedico();
  const { error } = await serverDb()
    .schema("scheduling")
    .from("availability_rule")
    .update({ active: ativa })
    .eq("id", id);
  if (error) return { ok: false, erro: error.message };
  revalidatePath("/medico/agenda");
  return { ok: true };
}

export async function removerRegra(id: string): Promise<Resultado> {
  await exigirMedico();
  const { error } = await serverDb()
    .schema("scheduling")
    .from("availability_rule")
    .delete()
    .eq("id", id);
  if (error) return { ok: false, erro: error.message };
  revalidatePath("/medico/agenda");
  return { ok: true };
}

/**
 * Bloqueio de período — o botão de férias.
 *
 * NÃO cancela agendamentos já confirmados: devolve a lista de quem
 * estava marcado para você remarcar na mão. Cancelar consulta de
 * paciente sem falar com ele é pior que o problema (03-agenda.md §4.4).
 */
export async function criarBloqueio(dados: {
  starts_at: string;
  ends_at: string;
  reason: string;
}): Promise<
  | { ok: true; afetados: { nome: string; quando: string }[] }
  | { ok: false; erro: string }
> {
  await exigirMedico();

  if (new Date(dados.ends_at) <= new Date(dados.starts_at))
    return { ok: false, erro: "O fim precisa ser depois do início." };

  const db = serverDb();
  const { error } = await db.schema("scheduling").from("blackout").insert({
    starts_at: dados.starts_at,
    ends_at: dados.ends_at,
    reason: dados.reason || null,
  });
  if (error) return { ok: false, erro: error.message };

  const { data: ags } = await db
    .schema("scheduling")
    .from("appointment")
    .select("starts_at, person_id")
    .eq("status", "confirmado")
    .gte("starts_at", dados.starts_at)
    .lte("starts_at", dados.ends_at);

  const afetados: { nome: string; quando: string }[] = [];
  for (const a of ags ?? []) {
    const { data: p } = await db
      .schema("core")
      .from("person")
      .select("full_name")
      .eq("id", a.person_id)
      .maybeSingle();
    afetados.push({ nome: p?.full_name ?? "—", quando: a.starts_at });
  }

  revalidatePath("/medico/agenda");
  return { ok: true, afetados };
}

export async function removerBloqueio(id: string): Promise<Resultado> {
  await exigirMedico();
  const { error } = await serverDb()
    .schema("scheduling")
    .from("blackout")
    .delete()
    .eq("id", id);
  if (error) return { ok: false, erro: error.message };
  revalidatePath("/medico/agenda");
  return { ok: true };
}

export async function marcarAgendamento(
  id: string,
  status: "realizado" | "cancelado" | "falta"
): Promise<Resultado> {
  await exigirMedico();
  const db = serverDb();

  const { error } = await db
    .schema("scheduling")
    .from("appointment")
    .update({
      status,
      ...(status === "cancelado" ? { cancelled_at: new Date().toISOString() } : {}),
    })
    .eq("id", id);
  if (error) return { ok: false, erro: error.message };

  // Consulta realizada é contato: entra na cadência de follow-up.
  if (status === "realizado") {
    const { data: ag } = await db
      .schema("scheduling")
      .from("appointment")
      .select("person_id, starts_at")
      .eq("id", id)
      .single();

    if (ag) {
      await db.schema("crm").from("interaction").insert({
        person_id: ag.person_id,
        type: "CONSULTA",
        occurred_at: ag.starts_at,
        notes: "Consulta realizada (registrada pela agenda).",
      });
      await db.schema("core").from("person").update({ stage: "ativo" }).eq("id", ag.person_id);
    }
  }

  revalidatePath("/medico/agenda");
  return { ok: true };
}

export async function resolverEspera(id: string): Promise<Resultado> {
  await exigirMedico();
  const { error } = await serverDb()
    .schema("scheduling")
    .from("waitlist")
    .update({ resolved: true, notified_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, erro: error.message };
  revalidatePath("/medico/agenda");
  return { ok: true };
}
