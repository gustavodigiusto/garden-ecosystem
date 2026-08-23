import type { Metadata } from "next";
import Link from "next/link";
import { exigirMedico } from "@/lib/auth";
import { carregarProntuario } from "@/lib/prontuario";
import { textoDaPergunta } from "@/lib/preConsulta";
import Gravacao from "./Gravacao";

export const metadata: Metadata = {
  title: "Chart Assistant · Garden",
  robots: { index: false, follow: false },
};

/**
 * Chart Assistant — grava a consulta e devolve um SOAP.
 *
 * O que mudou na Fase 2: o contexto vem do banco (encontros
 * assinados, exames, prescrições, pré-consulta) e o resultado é
 * gravado como RASCUNHO em clinical.encounter. A IA não assina nada:
 * ela escreve um rascunho que só vira prontuário quando o médico
 * assina, no prontuário do paciente.
 */
export default async function ChartAssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ paciente?: string; patientId?: string }>;
}) {
  const sessao = await exigirMedico();
  const q = await searchParams;
  const personId = q.paciente ?? q.patientId;

  if (!personId) {
    return (
      <div style={{ padding: "3rem 0" }}>
        <h1 style={{ fontFamily: "var(--font-playfair), serif", fontWeight: 400 }}>
          Chart Assistant
        </h1>
        <p style={{ color: "var(--text-muted)" }}>
          Escolha de quem é a consulta: o assistente precisa do histórico para escrever
          um SOAP que faça sentido.
        </p>
        <Link href="/medico/pacientes" style={{ color: "var(--accent-orange)" }}>
          Escolher paciente →
        </Link>
      </div>
    );
  }

  const dados = await carregarProntuario(sessao.userId, personId);
  if (!dados) {
    return (
      <div style={{ padding: "3rem 0" }}>
        <p style={{ color: "var(--text-muted)" }}>Paciente não encontrado.</p>
        <Link href="/medico/pacientes" style={{ color: "var(--accent-orange)" }}>
          ← Pacientes
        </Link>
      </div>
    );
  }

  const { pessoa, encontros, exames, prescricoes, anamneses } = dados;

  const nascimento = pessoa.birth_date ? new Date(pessoa.birth_date) : null;
  const anos = nascimento
    ? Math.floor((Date.now() - nascimento.getTime()) / (365.25 * 24 * 3600 * 1000))
    : 0;

  const relato = anamneses[0]?.answers
    ? Object.entries(anamneses[0].answers)
        .map(([id, resposta]) => `  ${textoDaPergunta(id)} — ${resposta}`)
        .join("\n")
    : undefined;

  const contexto = {
    name: pessoa.full_name,
    age: anos,
    sex: "",
    conditions: [] as string[],
    allergies: [] as string[],
    vitals: {} as Record<string, string>,
    // Só o que foi assinado entra como histórico: rascunho não é prontuário.
    consultations: encontros
      .filter((e) => e.signed_at)
      .slice(0, 5)
      .map((e) => ({
        date: new Date(e.occurred_at).toLocaleDateString("pt-BR"),
        subjective: e.subjective ?? "",
        objective: e.objective ?? "",
        assessment: e.assessment ?? "",
        plan: e.plan ?? "",
      })),
    labResults: exames.slice(0, 20).map((e) => ({
      name: e.name,
      value: String(e.value ?? e.value_text ?? ""),
      unit: e.unit ?? "",
      ref: e.ref_range ?? "",
    })),
    prescriptions: prescricoes
      .filter((p) => p.active)
      .map((p) => ({ name: p.name, dose: p.dose ?? "", frequency: p.frequency ?? "" })),
    relato,
  };

  return <Gravacao personId={pessoa.id} contexto={contexto} />;
}
