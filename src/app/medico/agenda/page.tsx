import type { Metadata } from "next";
import { exigirMedico } from "@/lib/auth";
import { serverDb } from "@/lib/supabase";
import PainelAgenda from "./PainelAgenda";

export const metadata: Metadata = {
  title: "Agenda · Garden",
  robots: { index: false, follow: false },
};

export default async function Agenda() {
  await exigirMedico();
  const db = serverDb();
  const scheduling = db.schema("scheduling");

  const [regras, bloqueios, agendamentos, espera] = await Promise.all([
    scheduling
      .from("availability_rule")
      .select("*")
      .order("weekday")
      .order("start_time"),
    scheduling
      .from("blackout")
      .select("*")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at"),
    scheduling
      .from("appointment")
      .select("*")
      .gte("starts_at", new Date(Date.now() - 7 * 86400_000).toISOString())
      .order("starts_at"),
    scheduling
      .from("waitlist")
      .select("*")
      .eq("resolved", false)
      .order("created_at"),
  ]);

  // Nomes vêm de core.person: scheduling não guarda nome, de propósito.
  const idsPessoas = [
    ...new Set([
      ...(agendamentos.data ?? []).map((a) => a.person_id),
      ...(espera.data ?? []).map((w) => w.person_id),
    ]),
  ];

  const { data: pessoas } = idsPessoas.length
    ? await db.schema("core").from("person").select("id, full_name, email, phone").in("id", idsPessoas)
    : { data: [] };

  const nomePorId = Object.fromEntries(
    (pessoas ?? []).map((p) => [p.id, { nome: p.full_name, email: p.email, telefone: p.phone }])
  );

  return (
    <PainelAgenda
      regras={regras.data ?? []}
      bloqueios={bloqueios.data ?? []}
      agendamentos={agendamentos.data ?? []}
      espera={espera.data ?? []}
      pessoas={nomePorId}
    />
  );
}
