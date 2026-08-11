"use client";

import { useState } from "react";

/**
 * Anamnese pré-consulta.
 *
 * Perguntas abertas de propósito: o objetivo é ouvir a pessoa, não
 * calcular nada. Nenhuma resposta gera score, alerta ou interpretação
 * automática — essa fronteira é o que mantém o sistema fora da
 * categoria de dispositivo médico (04-juridico-conformidade.md §7).
 */

type Pergunta = {
  id: string;
  texto: string;
  ajuda?: string;
  tipo: "texto" | "longo" | "escala" | "opcoes";
  opcoes?: string[];
};

const SECOES: { titulo: string; perguntas: Pergunta[] }[] = [
  {
    titulo: "O que te trouxe aqui",
    perguntas: [
      {
        id: "motivo",
        texto: "O que fez você marcar esta consulta?",
        ajuda: "Pode escrever do seu jeito, sem termos técnicos.",
        tipo: "longo",
      },
      {
        id: "mudar",
        texto: "Se uma única coisa melhorasse na sua saúde, qual seria?",
        tipo: "longo",
      },
    ],
  },
  {
    titulo: "Sono",
    perguntas: [
      { id: "sono_hora", texto: "Que horas costuma dormir e acordar?", tipo: "texto" },
      {
        id: "sono_qualidade",
        texto: "Como você acorda na maioria dos dias?",
        tipo: "opcoes",
        opcoes: ["Descansado", "Mais ou menos", "Cansado", "Muito cansado"],
      },
      {
        id: "sono_obs",
        texto: "Acorda durante a noite? Usa algo para dormir?",
        tipo: "longo",
      },
    ],
  },
  {
    titulo: "Rotina e movimento",
    perguntas: [
      {
        id: "atividade",
        texto: "Você se exercita? Com que frequência?",
        tipo: "texto",
      },
      {
        id: "energia",
        texto: "Como está sua energia ao longo do dia?",
        ajuda: "0 = arrastada o tempo todo · 10 = constante e boa",
        tipo: "escala",
      },
      {
        id: "estresse",
        texto: "Como está seu nível de estresse hoje?",
        ajuda: "0 = tranquilo · 10 = no limite",
        tipo: "escala",
      },
    ],
  },
  {
    titulo: "Alimentação",
    perguntas: [
      {
        id: "alimentacao",
        texto: "Descreva um dia comum de alimentação.",
        ajuda: "Do café da manhã ao jantar, incluindo o que belisca no meio.",
        tipo: "longo",
      },
      { id: "agua", texto: "Quanta água você bebe por dia, mais ou menos?", tipo: "texto" },
    ],
  },
  {
    titulo: "Histórico",
    perguntas: [
      {
        id: "condicoes",
        texto: "Tem alguma condição de saúde diagnosticada?",
        tipo: "longo",
      },
      {
        id: "medicamentos",
        texto: "Usa medicamentos ou suplementos? Quais e em que dose?",
        tipo: "longo",
      },
      { id: "alergias", texto: "Tem alergia a algum medicamento?", tipo: "texto" },
      {
        id: "familia",
        texto: "Alguma doença importante na família?",
        ajuda: "Pais, irmãos e avós — principalmente coração, diabetes e câncer.",
        tipo: "longo",
      },
      {
        id: "exames",
        texto: "Fez exames nos últimos 12 meses?",
        ajuda: "Se tiver os resultados, pode levar para a consulta.",
        tipo: "longo",
      },
    ],
  },
];

export default function Formulario({ token }: { token: string }) {
  const [resp, setResp] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);

  const set = (id: string, v: string) => setResp((r) => ({ ...r, [id]: v }));

  if (pronto) {
    return (
      <div style={caixa}>
        <div style={{ fontSize: "2.2rem", marginBottom: "0.75rem" }}>🌿</div>
        <h2 style={{ fontFamily: "var(--font-playfair), serif", fontWeight: 400, fontSize: "1.5rem", margin: "0 0 0.75rem" }}>
          Recebido, obrigado.
        </h2>
        <p style={{ color: "var(--text-secondary)", margin: 0, lineHeight: 1.7 }}>
          Vou ler com calma antes da nossa conversa. Até lá.
        </p>
      </div>
    );
  }

  async function enviar() {
    setEnviando(true);
    setErro(null);
    const r = await fetch("/api/pre-consulta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, respostas: resp }),
    });
    setEnviando(false);
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      setErro(d.erro ?? "Não foi possível enviar. Tente de novo.");
      return;
    }
    setPronto(true);
  }

  return (
    <div>
      {SECOES.map((s) => (
        <section key={s.titulo} style={{ ...caixa, marginBottom: "1.25rem", textAlign: "left" }}>
          <h2
            style={{
              fontFamily: "var(--font-playfair), serif",
              fontSize: "1.3rem",
              fontWeight: 400,
              margin: "0 0 1.75rem",
            }}
          >
            {s.titulo}
          </h2>
          <div style={{ display: "grid", gap: "1.75rem" }}>
            {s.perguntas.map((p) => (
              <div key={p.id}>
                <label style={{ display: "block", marginBottom: "0.6rem" }}>
                  <span style={{ display: "block", fontSize: "0.98rem", lineHeight: 1.5 }}>
                    {p.texto}
                  </span>
                  {p.ajuda && (
                    <span style={{ display: "block", fontSize: "0.83rem", color: "var(--text-muted)", marginTop: "0.3rem" }}>
                      {p.ajuda}
                    </span>
                  )}
                </label>

                {p.tipo === "longo" && (
                  <textarea rows={3} value={resp[p.id] ?? ""} onChange={(e) => set(p.id, e.target.value)} style={{ ...campo, resize: "vertical" }} />
                )}

                {p.tipo === "texto" && (
                  <input value={resp[p.id] ?? ""} onChange={(e) => set(p.id, e.target.value)} style={campo} />
                )}

                {p.tipo === "opcoes" && (
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    {p.opcoes!.map((o) => {
                      const ativo = resp[p.id] === o;
                      return (
                        <button
                          key={o}
                          type="button"
                          onClick={() => set(p.id, o)}
                          style={{
                            ...pilula,
                            borderColor: ativo ? "var(--accent-orange)" : "var(--glass-border)",
                            background: ativo ? "var(--accent-orange)" : "transparent",
                            color: ativo ? "#1a0d04" : "var(--text-primary)",
                            fontWeight: ativo ? 600 : 400,
                          }}
                        >
                          {o}
                        </button>
                      );
                    })}
                  </div>
                )}

                {p.tipo === "escala" && (
                  <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                    {Array.from({ length: 11 }, (_, i) => String(i)).map((n) => {
                      const ativo = resp[p.id] === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => set(p.id, n)}
                          style={{
                            ...pilula,
                            minWidth: 42,
                            padding: "0.55rem 0",
                            textAlign: "center",
                            borderColor: ativo ? "var(--accent-orange)" : "var(--glass-border)",
                            background: ativo ? "var(--accent-orange)" : "transparent",
                            color: ativo ? "#1a0d04" : "var(--text-primary)",
                            fontWeight: ativo ? 700 : 400,
                          }}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}

      {erro && <p style={{ color: "#ff8b8b", margin: "0 0 1rem" }}>{erro}</p>}

      <button
        onClick={enviar}
        disabled={enviando}
        style={{
          width: "100%",
          padding: "1rem 1.5rem",
          borderRadius: "var(--radius-pill)",
          border: "none",
          background: "var(--accent-orange)",
          color: "#1a0d04",
          fontWeight: 700,
          fontSize: "1rem",
          fontFamily: "inherit",
          cursor: enviando ? "wait" : "pointer",
          opacity: enviando ? 0.6 : 1,
        }}
      >
        {enviando ? "Enviando…" : "Enviar respostas"}
      </button>
      <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: "0.9rem", textAlign: "center" }}>
        Pode deixar em branco o que não souber responder.
      </p>
    </div>
  );
}

const caixa: React.CSSProperties = {
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: "var(--radius-card)",
  padding: "2rem",
  backdropFilter: "var(--glass-blur)",
  textAlign: "center",
};

const campo: React.CSSProperties = {
  width: "100%",
  padding: "0.8rem 1rem",
  borderRadius: 12,
  border: "1px solid var(--glass-border)",
  background: "rgba(0,0,0,0.35)",
  color: "var(--text-primary)",
  fontSize: "1rem",
  fontFamily: "inherit",
};

const pilula: React.CSSProperties = {
  padding: "0.55rem 1rem",
  borderRadius: "var(--radius-pill)",
  border: "1px solid var(--glass-border)",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.92rem",
};
