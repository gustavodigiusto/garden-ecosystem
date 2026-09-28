import Link from "next/link";
import { acharOferta } from "@/lib/ofertas";
import { linkWhatsApp, mensagemSobreOferta } from "@/lib/contato";

/**
 * O que o visitante vê quando o agendamento está em standby.
 *
 * Substitui o fluxo inteiro, em vez de deixá-lo tentar e falhar: sem
 * este componente, o `fetch` de /api/horarios recebe 503 e cai no
 * estado de erro do FluxoAgendamento, que diz "tente de novo em
 * alguns minutos" — falso, e um beco sem saída.
 *
 * A regra aqui é não fingir escassez nem prometer prazo: a agenda não
 * está cheia, ela está fechada no site, e marcar consulta passou a ser
 * uma conversa.
 */
export default function EmStandby({ oferta }: { oferta?: string }) {
  const escolhida = oferta ? acharOferta(oferta) : undefined;
  const whats = linkWhatsApp(mensagemSobreOferta(escolhida?.nome));

  return (
    <div
      style={{
        maxWidth: "34rem",
        margin: "0 auto",
        padding: "2.5rem 1.5rem 4rem",
        textAlign: "center",
      }}
    >
      <p
        style={{
          fontSize: "0.8rem",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--text-muted)",
          marginBottom: "0.9rem",
        }}
      >
        Agendamento por contato direto
      </p>

      <h1
        style={{
          fontSize: "clamp(1.5rem, 4.5vw, 2rem)",
          fontWeight: 300,
          lineHeight: 1.25,
          marginBottom: "1.1rem",
        }}
      >
        No momento, a consulta é marcada{" "}
        <em style={{ color: "var(--accent-orange)", fontStyle: "normal" }}>
          conversando
        </em>
        .
      </h1>

      <p
        style={{
          color: "var(--text-secondary)",
          lineHeight: 1.65,
          marginBottom: "2rem",
        }}
      >
        A agenda não está aberta aqui no site por enquanto.
        {escolhida ? (
          <>
            {" "}
            Para marcar a <strong>{escolhida.nome}</strong>, fale com a nossa
            equipe pelo WhatsApp — é o caminho mais rápido.
          </>
        ) : (
          <> Fale com a nossa equipe pelo WhatsApp — é o caminho mais rápido.</>
        )}
      </p>

      <a
        href={whats}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: "inline-block",
          padding: "0.95rem 2rem",
          borderRadius: "var(--radius-pill)",
          background: "var(--accent-orange)",
          color: "#1a0d04",
          fontWeight: 600,
          fontSize: "0.98rem",
          textDecoration: "none",
        }}
      >
        Falar no WhatsApp
      </a>

      <p
        style={{
          marginTop: "2.5rem",
          fontSize: "0.9rem",
          color: "var(--text-muted)",
          lineHeight: 1.6,
        }}
      >
        Prefere entender as formas de acompanhamento antes?{" "}
        <Link href="/planos" style={{ color: "var(--accent-teal-light)" }}>
          Ver os planos
        </Link>
        .
      </p>
    </div>
  );
}
