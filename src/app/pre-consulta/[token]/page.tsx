import type { Metadata } from "next";
import { serverDb } from "@/lib/supabase";
import { dataLocal, horaLocal, MEDICO } from "@/lib/ofertas";
import Formulario from "./Formulario";

export const metadata: Metadata = {
  title: "Antes da consulta · Garden",
  robots: { index: false, follow: false },
};

export default async function PreConsulta({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = serverDb();

  const { data: form } = await db
    .schema("clinical")
    .from("intake_form")
    .select("id, token, submitted_at, expires_at, person_id, appointment_id")
    .eq("token", token)
    .maybeSingle();

  if (!form) return <Aviso titulo="Link não encontrado" texto="Confira se copiou o endereço inteiro do e-mail. Se o problema continuar, é só responder aquela mensagem." />;

  if (new Date(form.expires_at) < new Date())
    return <Aviso titulo="Este link expirou" texto="Sem problema — a gente preenche isso juntos no começo da consulta." />;

  if (form.submitted_at)
    return <Aviso titulo="Você já respondeu" texto="Recebi suas respostas, obrigado. Nos vemos na consulta." />;

  const { data: pessoa } = await db
    .schema("core")
    .from("person")
    .select("full_name")
    .eq("id", form.person_id)
    .maybeSingle();

  const { data: ag } = await db
    .schema("scheduling")
    .from("appointment")
    .select("starts_at")
    .eq("id", form.appointment_id)
    .maybeSingle();

  const primeiroNome = (pessoa?.full_name ?? "").trim().split(/\s+/)[0];

  return (
    <div style={{ width: "100%", maxWidth: 680, margin: "0 auto" }}>
      <header style={{ marginBottom: "2.5rem" }}>
        <h1
          style={{
            fontFamily: "var(--font-playfair), serif",
            fontSize: "clamp(1.9rem, 4vw, 2.6rem)",
            fontWeight: 400,
            lineHeight: 1.2,
            margin: "0 0 1rem",
          }}
        >
          {primeiroNome ? `${primeiroNome}, ` : ""}um passo antes de conversarmos
        </h1>
        <p style={{ color: "var(--text-secondary)", lineHeight: 1.7, margin: 0 }}>
          {ag ? (
            <>
              Nossa consulta é {dataLocal(ag.starts_at)}, às {horaLocal(ag.starts_at)}.{" "}
            </>
          ) : null}
          São poucas perguntas. Não tem resposta errada, e o que você não souber
          responder a gente vê junto.
        </p>
      </header>

      <Formulario token={token} />

      <p
        style={{
          color: "var(--text-muted)",
          fontSize: "0.82rem",
          marginTop: "2.5rem",
          lineHeight: 1.7,
        }}
      >
        Suas respostas ficam no seu prontuário e são tratadas para a finalidade do
        seu atendimento. {MEDICO.nome} — {MEDICO.crm}.
      </p>
    </div>
  );
}

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div
      style={{
        maxWidth: 520,
        margin: "0 auto",
        background: "var(--glass-bg)",
        border: "1px solid var(--glass-border)",
        borderRadius: "var(--radius-card)",
        padding: "2.5rem",
        backdropFilter: "var(--glass-blur)",
        textAlign: "center",
      }}
    >
      <h1
        style={{
          fontFamily: "var(--font-playfair), serif",
          fontSize: "1.7rem",
          fontWeight: 400,
          margin: "0 0 1rem",
        }}
      >
        {titulo}
      </h1>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.7, margin: 0 }}>
        {texto}
      </p>
    </div>
  );
}
