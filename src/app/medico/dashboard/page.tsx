import type { Metadata } from "next";
import Link from "next/link";
import { exigirMedico } from "@/lib/auth";
import { serverDbComoAtor } from "@/lib/supabase";
import { FUSO } from "@/lib/ofertas";
import { iniciais } from "@/lib/prontuario";

export const metadata: Metadata = {
  title: "Painel · Garden",
  robots: { index: false, follow: false },
};

/**
 * Painel clínico.
 *
 * Quatro números e três listas, todos vindos do banco. O painel
 * anterior mostrava "Score Médio 79" para pacientes fictícios — score
 * saiu por dois motivos: era inventado, e índice de saúde calculado
 * por software é exatamente a fronteira do dispositivo médico
 * (04-juridico-conformidade.md §7).
 */
export default async function PainelClinico() {
  const sessao = await exigirMedico();
  const db = serverDbComoAtor(sessao.userId);

  const agora = new Date();
  const inicioDoDia = new Date(agora);
  inicioDoDia.setHours(0, 0, 0, 0);
  const fimDoDia = new Date(inicioDoDia.getTime() + 86400_000);
  const emSeteDias = new Date(agora.getTime() + 7 * 86400_000);

  const [pessoas, consultasHoje, proximas, rascunhos, cadencias, intakes] = await Promise.all([
    db.schema("core").from("person").select("id, stage"),
    db
      .schema("scheduling")
      .from("appointment")
      .select("id, person_id, starts_at, modality, offer_id, status, is_first_visit")
      .gte("starts_at", inicioDoDia.toISOString())
      .lt("starts_at", fimDoDia.toISOString())
      .neq("status", "cancelado")
      .order("starts_at"),
    db
      .schema("scheduling")
      .from("appointment")
      .select("id, person_id, starts_at, modality, offer_id")
      .eq("status", "confirmado")
      .gte("starts_at", fimDoDia.toISOString())
      .lt("starts_at", emSeteDias.toISOString())
      .order("starts_at"),
    db
      .schema("clinical")
      .from("encounter")
      .select("id, person_id, occurred_at")
      .is("signed_at", null)
      .order("occurred_at", { ascending: false }),
    db.schema("crm").from("relationship_status").select("person_id, full_name, status, next_contact_at"),
    db
      .schema("clinical")
      .from("intake_form")
      .select("id, person_id, submitted_at")
      .not("submitted_at", "is", null)
      .gte("submitted_at", new Date(agora.getTime() - 30 * 86400_000).toISOString())
      .order("submitted_at", { ascending: false }),
  ]);

  const ids = [
    ...new Set([
      ...(consultasHoje.data ?? []).map((c) => c.person_id),
      ...(proximas.data ?? []).map((c) => c.person_id),
      ...(rascunhos.data ?? []).map((e) => e.person_id),
      ...(intakes.data ?? []).map((i) => i.person_id),
    ]),
  ];

  const { data: nomes } = ids.length
    ? await db.schema("core").from("person").select("id, full_name").in("id", ids)
    : { data: [] };
  const nome = new Map((nomes ?? []).map((p) => [p.id, p.full_name]));

  const ativos = (pessoas.data ?? []).filter((p) => p.stage === "ativo").length;
  const leads = (pessoas.data ?? []).filter((p) => p.stage === "lead").length;
  const atrasados = (cadencias.data ?? []).filter((c) => c.status === "ATRASADO");

  const hora = (iso: string) =>
    new Date(iso).toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
  const dia = (iso: string) =>
    new Date(iso).toLocaleDateString("pt-BR", {
      timeZone: FUSO,
      weekday: "short",
      day: "2-digit",
      month: "short",
    });

  const cartoes = [
    { valor: ativos, rotulo: "pacientes ativos", nota: `${leads} leads na base` },
    {
      valor: (consultasHoje.data ?? []).length,
      rotulo: "consultas hoje",
      nota: `${(proximas.data ?? []).length} nos próximos 7 dias`,
    },
    {
      valor: (rascunhos.data ?? []).length,
      rotulo: "registros por assinar",
      nota: (rascunhos.data ?? []).length ? "rascunho não é prontuário" : "nada pendente",
    },
    {
      valor: atrasados.length,
      rotulo: "contatos atrasados",
      nota: atrasados.length ? "cadência do relacionamento" : "cadência em dia",
    },
  ];

  return (
    <div style={{ width: "100%", paddingBottom: "4rem" }}>
      <header
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
          marginBottom: "1.6rem",
        }}
      >
        <div>
          <h1 style={titulo}>Painel clínico</h1>
          <p style={{ ...miudo, margin: 0 }}>
            {agora.toLocaleDateString("pt-BR", {
              timeZone: FUSO,
              weekday: "long",
              day: "2-digit",
              month: "long",
            })}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.7rem", flexWrap: "wrap" }}>
          <Link href="/medico/pacientes/novo" style={{ ...pilula, textDecoration: "none" }}>
            Novo paciente
          </Link>
          <Link href="/medico/agenda" style={{ ...botaoPrimario, textDecoration: "none" }}>
            Agenda
          </Link>
        </div>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "0.9rem",
          marginBottom: "1.6rem",
        }}
      >
        {cartoes.map((c) => (
          <div key={c.rotulo} style={cartao}>
            <p style={numero}>{c.valor}</p>
            <p style={{ margin: 0, fontSize: "0.9rem" }}>{c.rotulo}</p>
            <p style={{ ...miudo, margin: "0.2rem 0 0" }}>{c.nota}</p>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gap: "1.2rem" }}>
        <section style={cartao}>
          <h2 style={subtitulo}>Hoje</h2>
          {(consultasHoje.data ?? []).length === 0 && <p style={vazio}>Nenhuma consulta hoje.</p>}
          {(consultasHoje.data ?? []).map((c) => (
            <div key={c.id} style={linha}>
              <strong style={{ width: 60 }}>{hora(c.starts_at)}</strong>
              <div style={{ flex: 1 }}>
                <Link href={`/medico/prontuario/${c.person_id}`} style={link}>
                  {nome.get(c.person_id) ?? "—"}
                </Link>
                <p style={{ ...miudo, margin: 0 }}>
                  {c.offer_id} · {c.modality} · {c.status}
                  {c.is_first_visit && " · primeira visita"}
                </p>
              </div>
              <Link
                href={`/medico/chart-assistant?paciente=${c.person_id}`}
                style={{ ...pilula, textDecoration: "none" }}
              >
                Gravar
              </Link>
            </div>
          ))}
        </section>

        {(rascunhos.data ?? []).length > 0 && (
          <section style={{ ...cartao, borderColor: "rgba(255,196,106,0.35)" }}>
            <h2 style={subtitulo}>Por assinar</h2>
            <p style={{ ...miudo, marginTop: 0 }}>
              Registro em rascunho não conta como prontuário e não aparece para o paciente.
            </p>
            {(rascunhos.data ?? []).map((e) => (
              <div key={e.id} style={linha}>
                <div style={{ flex: 1 }}>
                  <Link href={`/medico/prontuario/${e.person_id}`} style={link}>
                    {nome.get(e.person_id) ?? "—"}
                  </Link>
                  <p style={{ ...miudo, margin: 0 }}>{dia(e.occurred_at)}</p>
                </div>
              </div>
            ))}
          </section>
        )}

        {atrasados.length > 0 && (
          <section style={cartao}>
            <h2 style={subtitulo}>Contato atrasado</h2>
            {atrasados.slice(0, 10).map((c) => (
              <div key={c.person_id as string} style={linha}>
                <div style={avatar}>{iniciais(String(c.full_name ?? "?"))}</div>
                <div style={{ flex: 1 }}>
                  <Link href={`/medico/prontuario/${c.person_id}`} style={link}>
                    {String(c.full_name ?? "—")}
                  </Link>
                  <p style={{ ...miudo, margin: 0 }}>
                    previsto para {c.next_contact_at ? dia(String(c.next_contact_at)) : "—"}
                  </p>
                </div>
              </div>
            ))}
            {atrasados.length > 10 && (
              <p style={{ ...miudo, marginBottom: 0 }}>
                <Link href="/medico/pacientes" style={link}>
                  ver os {atrasados.length} na lista de pacientes →
                </Link>
              </p>
            )}
          </section>
        )}

        <section style={cartao}>
          <h2 style={subtitulo}>Próximos 7 dias</h2>
          {(proximas.data ?? []).length === 0 && <p style={vazio}>Agenda vazia na semana.</p>}
          {(proximas.data ?? []).map((c) => (
            <div key={c.id} style={linha}>
              <span style={{ width: 110, ...miudo }}>{dia(c.starts_at)}</span>
              <strong style={{ width: 60 }}>{hora(c.starts_at)}</strong>
              <div style={{ flex: 1 }}>
                <Link href={`/medico/prontuario/${c.person_id}`} style={link}>
                  {nome.get(c.person_id) ?? "—"}
                </Link>
                <p style={{ ...miudo, margin: 0 }}>
                  {c.offer_id} · {c.modality}
                </p>
              </div>
            </div>
          ))}
        </section>

        {(intakes.data ?? []).length > 0 && (
          <section style={cartao}>
            <h2 style={subtitulo}>Pré-consultas respondidas (30 dias)</h2>
            {(intakes.data ?? []).map((i) => (
              <div key={i.id} style={linha}>
                <div style={{ flex: 1 }}>
                  <Link href={`/medico/prontuario/${i.person_id}`} style={link}>
                    {nome.get(i.person_id) ?? "—"}
                  </Link>
                  <p style={{ ...miudo, margin: 0 }}>
                    respondida em {i.submitted_at ? dia(i.submitted_at) : "—"}
                  </p>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}

const titulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "2rem",
  fontWeight: 400,
  margin: "0 0 0.3rem",
};
const subtitulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "1.15rem",
  fontWeight: 400,
  margin: "0 0 0.8rem",
};
const cartao: React.CSSProperties = {
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 16,
  padding: "1.2rem 1.4rem",
  backdropFilter: "var(--glass-blur)",
};
const numero: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "2.2rem",
  fontWeight: 300,
  margin: "0 0 0.2rem",
};
const linha: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "0.9rem",
  padding: "0.7rem 0",
  borderTop: "1px solid var(--glass-border)",
};
const pilula: React.CSSProperties = {
  padding: "0.5rem 1rem",
  borderRadius: "var(--radius-pill)",
  border: "1px solid var(--glass-border)",
  background: "transparent",
  color: "var(--text-primary)",
  fontSize: "0.88rem",
  display: "inline-block",
};
const botaoPrimario: React.CSSProperties = {
  ...pilula,
  background: "rgba(90,155,147,0.22)",
  borderColor: "var(--accent-teal-light)",
  fontWeight: 600,
};
const link: React.CSSProperties = {
  color: "var(--text-primary)",
  textDecoration: "none",
  fontWeight: 600,
  fontSize: "0.95rem",
};
const miudo: React.CSSProperties = { fontSize: "0.84rem", color: "var(--text-muted)" };
const vazio: React.CSSProperties = { color: "var(--text-muted)", padding: "0.8rem 0" };
const avatar: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "linear-gradient(135deg, rgba(0,95,106,0.6), rgba(90,155,147,0.3))",
  border: "1px solid var(--glass-border)",
  fontFamily: "var(--font-playfair), serif",
  fontSize: "0.8rem",
  flexShrink: 0,
};
