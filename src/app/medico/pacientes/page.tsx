import type { Metadata } from "next";
import { exigirMedico } from "@/lib/auth";
import { serverDbComoAtor } from "@/lib/supabase";
import ListaPacientes, { type LinhaPaciente } from "./ListaPacientes";

export const metadata: Metadata = {
  title: "Pacientes · Garden",
  robots: { index: false, follow: false },
};

/**
 * A lista de pacientes — sucessora da tela do Care-Tracker.
 *
 * O status de cadência não é lido de uma coluna: vem da view
 * crm.relationship_status, recalculada a cada leitura. Guardar
 * "atrasado" numa coluna seria guardar uma frase que envelhece
 * sozinha (0002_crm.sql).
 */
export default async function Pacientes() {
  const sessao = await exigirMedico();
  const db = serverDbComoAtor(sessao.userId);
  const agora = new Date().toISOString();

  const [pessoas, cadencias, consultas, encontros] = await Promise.all([
    db
      .schema("core")
      .from("person")
      .select("id, full_name, email, phone, birth_date, stage, source, created_at")
      .order("full_name"),
    db.schema("crm").from("relationship_status").select("*"),
    db
      .schema("scheduling")
      .from("appointment")
      .select("person_id, starts_at, status")
      .in("status", ["confirmado", "realizado"])
      .order("starts_at"),
    db
      .schema("clinical")
      .from("encounter")
      .select("person_id, occurred_at, signed_at")
      .order("occurred_at", { ascending: false }),
  ]);

  const porPessoa = new Map<string, { proxima?: string; ultima?: string }>();
  for (const c of consultas.data ?? []) {
    const atual = porPessoa.get(c.person_id) ?? {};
    if (c.starts_at >= agora && c.status === "confirmado") {
      if (!atual.proxima || c.starts_at < atual.proxima) atual.proxima = c.starts_at;
    } else if (!atual.ultima || c.starts_at > atual.ultima) {
      atual.ultima = c.starts_at;
    }
    porPessoa.set(c.person_id, atual);
  }

  const registros = new Map<string, { total: number; rascunhos: number; ultimo?: string }>();
  for (const e of encontros.data ?? []) {
    const atual = registros.get(e.person_id) ?? { total: 0, rascunhos: 0 };
    atual.total += 1;
    if (!e.signed_at) atual.rascunhos += 1;
    if (!atual.ultimo) atual.ultimo = e.occurred_at;
    registros.set(e.person_id, atual);
  }

  const cadenciaPorPessoa = new Map(
    (cadencias.data ?? []).map((c) => [c.person_id as string, c])
  );

  const linhas: LinhaPaciente[] = (pessoas.data ?? []).map((p) => {
    const cad = cadenciaPorPessoa.get(p.id);
    const consulta = porPessoa.get(p.id) ?? {};
    const reg = registros.get(p.id) ?? { total: 0, rascunhos: 0 };
    return {
      id: p.id,
      nome: p.full_name,
      email: p.email,
      telefone: p.phone,
      nascimento: p.birth_date,
      estagio: p.stage,
      origem: p.source,
      criadoEm: p.created_at,
      proximaConsulta: consulta.proxima ?? null,
      ultimaConsulta: consulta.ultima ?? null,
      encontros: reg.total,
      rascunhos: reg.rascunhos,
      ultimoEncontro: reg.ultimo ?? null,
      cadenciaDias: (cad?.frequency_days as number | null) ?? null,
      ultimoContato: (cad?.last_contact_at as string | null) ?? null,
      proximoContato: (cad?.next_contact_at as string | null) ?? null,
      cadenciaStatus: (cad?.status as string | null) ?? null,
      pausado: Boolean(cad?.paused),
      notas: (cad?.notes as string | null) ?? null,
    };
  });

  return <ListaPacientes linhas={linhas} />;
}
