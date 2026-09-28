import Link from "next/link";
import type { Metadata } from "next";
import { OFERTAS, MEDICO, EXIBIR_PRECO, precoEmReais } from "@/lib/ofertas";
import { agendamentoAberto } from "@/lib/agendamento";
import { linkWhatsApp, mensagemSobreOferta } from "@/lib/contato";

export const metadata: Metadata = {
  title: "Formas de acompanhamento · Garden",
  description:
    "Escolha o formato de acompanhamento e agende sua consulta com o Dr. Gustavo Di Giusto.",
};

export default function Planos() {
  // Standby de 28/09: o cartao leva a conversa, nao ao fluxo de agenda.
  const aberto = agendamentoAberto();

  // Mesma aparencia nos dois estados: so o destino e o rotulo mudam.
  const estiloCta = (destaque?: boolean) => ({
    marginTop: "auto",
    display: "block",
    textAlign: "center" as const,
    padding: "0.95rem 1.5rem",
    borderRadius: "var(--radius-pill)",
    textDecoration: "none",
    fontWeight: 600,
    fontSize: "0.98rem",
    background: destaque ? "var(--accent-orange)" : "transparent",
    color: destaque ? "#1a0d04" : "var(--text-primary)",
    border: destaque ? "none" : "1px solid var(--glass-border)",
  });

  return (
    <div style={{ width: "100%" }}>
      <header style={{ maxWidth: 760, marginBottom: "3.5rem" }}>
        <span style={pill}>Agendamento</span>
        <h1
          style={{
            fontFamily: "var(--font-playfair), serif",
            fontSize: "clamp(2.2rem, 5vw, 3.4rem)",
            lineHeight: 1.1,
            fontWeight: 400,
            margin: "1.5rem 0 1.25rem",
          }}
        >
          Escolha como quer ser acompanhado
        </h1>
        <p
          style={{
            color: "var(--text-secondary)",
            fontSize: "1.15rem",
            lineHeight: 1.7,
            margin: 0,
          }}
        >
          {MEDICO.promessa}
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "1.75rem",
          alignItems: "stretch",
        }}
      >
        {OFERTAS.map((o) => (
          <article
            key={o.id}
            style={{
              display: "flex",
              flexDirection: "column",
              background: o.destaque
                ? "linear-gradient(160deg, rgba(255,139,69,0.10), rgba(0,0,0,0.55))"
                : "var(--glass-bg)",
              border: o.destaque
                ? "1px solid rgba(255,139,69,0.45)"
                : "1px solid var(--glass-border)",
              borderRadius: "var(--radius-card)",
              padding: "2.25rem 1.9rem",
              backdropFilter: "var(--glass-blur)",
              position: "relative",
            }}
          >
            {o.destaque && (
              <span
                style={{
                  ...pill,
                  position: "absolute",
                  top: -13,
                  left: "1.9rem",
                  background: "var(--accent-orange)",
                  color: "#1a0d04",
                  border: "none",
                  fontWeight: 700,
                }}
              >
                Mais escolhido
              </span>
            )}

            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.72rem",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                margin: "0 0 0.75rem",
              }}
            >
              {o.tier}
            </p>

            <h2
              style={{
                fontFamily: "var(--font-playfair), serif",
                fontSize: "1.6rem",
                fontWeight: 500,
                lineHeight: 1.2,
                margin: "0 0 1.25rem",
                minHeight: "3.9rem",
              }}
            >
              {o.nome}
            </h2>

            {EXIBIR_PRECO && (
              <p style={{ margin: "0 0 0.35rem" }}>
                <span style={{ fontSize: "2.4rem", fontWeight: 600 }}>
                  {precoEmReais(o.preco)}
                </span>
              </p>
            )}
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.9rem",
                margin: "0 0 1.75rem",
              }}
            >
              {o.id === "acompanhamento"
                ? "programa de 90 dias"
                : o.id === "checkup"
                  ? "consulta + retorno em até 30 dias"
                  : `encontro único de ${o.duracaoMin} minutos`}
            </p>

            <ul style={lista}>
              {o.inclui.map((i) => (
                <li key={i} style={item}>
                  <span style={{ color: "var(--accent-teal-light)", flexShrink: 0 }}>
                    ✓
                  </span>
                  <span>{i}</span>
                </li>
              ))}
              {o.naoInclui.map((i) => (
                <li key={i} style={{ ...item, color: "var(--text-muted)" }}>
                  <span style={{ flexShrink: 0, opacity: 0.6 }}>✕</span>
                  <span>{i}</span>
                </li>
              ))}
            </ul>

            {aberto ? (
              <Link href={`/agendar?oferta=${o.id}`} style={estiloCta(o.destaque)}>
                Agendar
              </Link>
            ) : (
              /* Standby: o cartão leva à conversa. `<a>` e não `<Link>`
                 porque o destino é externo — Link é para rota interna. */
              <a
                href={linkWhatsApp(mensagemSobreOferta(o.nome))}
                target="_blank"
                rel="noopener noreferrer"
                style={estiloCta(o.destaque)}
              >
                Falar no WhatsApp
              </a>
            )}
          </article>
        ))}
      </div>

      {/* Identificação e responsabilidade técnica: exigência da
          Resolução CFM 2.336/2023 em toda peça. */}
      <footer
        style={{
          marginTop: "3.5rem",
          paddingTop: "1.75rem",
          borderTop: "1px solid var(--glass-border)",
          color: "var(--text-muted)",
          fontSize: "0.85rem",
          lineHeight: 1.7,
          maxWidth: 760,
        }}
      >
        <p style={{ margin: "0 0 0.6rem" }}>
          Responsável técnico: <strong>{MEDICO.nome}</strong> — {MEDICO.crm}.
        </p>
        <p style={{ margin: 0 }}>
          O pagamento é feito no momento da consulta. Atendimento online em todo o
          Brasil; atendimento presencial em São Paulo, com horários mais restritos.
          Os valores e formatos descrevem o processo de acompanhamento e não
          constituem promessa de resultado.
        </p>
      </footer>
    </div>
  );
}

const pill: React.CSSProperties = {
  display: "inline-block",
  padding: "0.4rem 0.9rem",
  borderRadius: "var(--radius-pill)",
  border: "1px solid var(--glass-border)",
  fontSize: "0.72rem",
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: "var(--text-secondary)",
};

const lista: React.CSSProperties = {
  listStyle: "none",
  padding: 0,
  margin: "0 0 2rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.8rem",
};

const item: React.CSSProperties = {
  display: "flex",
  gap: "0.7rem",
  fontSize: "0.94rem",
  lineHeight: 1.5,
  color: "var(--text-secondary)",
};
