import type { Metadata } from "next";
import Link from "next/link";
import { exigirMedico } from "@/lib/auth";
import { carregarProntuario } from "@/lib/prontuario";
import Prontuario from "./Prontuario";

export const metadata: Metadata = {
  title: "Prontuário · Garden",
  robots: { index: false, follow: false },
};

export default async function ProntuarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sessao = await exigirMedico();
  const { id } = await params;

  const dados = await carregarProntuario(sessao.userId, id);

  if (!dados) {
    return (
      <div style={{ padding: "3rem 0" }}>
        <h1 style={{ fontFamily: "var(--font-playfair), serif", fontWeight: 400 }}>
          Paciente não encontrado
        </h1>
        <p style={{ color: "var(--text-muted)" }}>
          O identificador <code>{id}</code> não corresponde a ninguém no banco.
        </p>
        <Link href="/medico/pacientes" style={{ color: "var(--accent-orange)" }}>
          ← Voltar para a lista de pacientes
        </Link>
      </div>
    );
  }

  return <Prontuario dados={dados} />;
}
