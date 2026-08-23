"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { criarPessoa } from "../acoes";

/**
 * Cadastro manual de paciente.
 *
 * Só o essencial de identidade. Nada de anamnese aqui: história
 * clínica entra pelo prontuário, em registro datado e assinável — não
 * num formulário de cadastro que ninguém consegue auditar depois.
 */
export default function FormularioPaciente() {
  const [f, setF] = useState({
    full_name: "",
    email: "",
    phone: "",
    birth_date: "",
    cpf: "",
    source: "indicacao",
  });
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });

  return (
    <div style={{ maxWidth: 620, paddingBottom: "4rem" }}>
      <Link href="/medico/pacientes" style={{ ...miudo, textDecoration: "none" }}>
        ← Pacientes
      </Link>

      <h1 style={titulo}>Novo paciente</h1>
      <p style={{ ...miudo, marginTop: 0 }}>
        Para quem chega por indicação ou telefone. Quem agenda pelo site já entra sozinho.
      </p>

      {erro && <p style={caixaErro}>{erro}</p>}

      <div style={{ ...cartao, display: "grid", gap: "1rem" }}>
        <label>
          <span style={rotulo}>Nome completo</span>
          <input
            style={{ ...campo, width: "100%" }}
            value={f.full_name}
            onChange={(e) => set("full_name", e.target.value)}
          />
        </label>

        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <label style={{ flex: 1, minWidth: 220 }}>
            <span style={rotulo}>E-mail</span>
            <input
              type="email"
              style={{ ...campo, width: "100%" }}
              value={f.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </label>
          <label style={{ flex: 1, minWidth: 160 }}>
            <span style={rotulo}>Telefone</span>
            <input
              style={{ ...campo, width: "100%" }}
              value={f.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </label>
        </div>

        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <label>
            <span style={rotulo}>Nascimento</span>
            <input
              type="date"
              style={campo}
              value={f.birth_date}
              onChange={(e) => set("birth_date", e.target.value)}
            />
          </label>
          <label>
            <span style={rotulo}>CPF</span>
            <input
              style={{ ...campo, width: 180 }}
              value={f.cpf}
              onChange={(e) => set("cpf", e.target.value)}
            />
          </label>
          <label>
            <span style={rotulo}>Origem</span>
            <select style={campo} value={f.source} onChange={(e) => set("source", e.target.value)}>
              <option value="indicacao">indicação</option>
              <option value="instagram">instagram</option>
              <option value="organico">orgânico</option>
              <option value="manual">outro</option>
            </select>
          </label>
        </div>

        <p style={{ ...miudo, margin: 0 }}>
          O CPF só é necessário quando houver prontuário. Fica em branco sem problema.
        </p>

        <div>
          <button
            style={botaoPrimario}
            disabled={pendente || !f.full_name.trim()}
            onClick={() =>
              iniciar(async () => {
                setErro(null);
                const r = await criarPessoa(f);
                if (r && !r.ok) setErro(r.erro);
              })
            }
          >
            {pendente ? "Criando…" : "Criar e abrir prontuário"}
          </button>
        </div>
      </div>
    </div>
  );
}

const titulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "2rem",
  fontWeight: 400,
  margin: "0.8rem 0 0.3rem",
};
const cartao: React.CSSProperties = {
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 16,
  padding: "1.4rem 1.6rem",
  backdropFilter: "var(--glass-blur)",
  marginTop: "1.2rem",
};
const campo: React.CSSProperties = {
  padding: "0.6rem 0.8rem",
  borderRadius: 10,
  border: "1px solid var(--glass-border)",
  background: "rgba(0,0,0,0.35)",
  color: "var(--text-primary)",
  fontSize: "0.95rem",
  fontFamily: "inherit",
};
const rotulo: React.CSSProperties = {
  display: "block",
  fontSize: "0.78rem",
  color: "var(--text-muted)",
  marginBottom: "0.35rem",
};
const botaoPrimario: React.CSSProperties = {
  padding: "0.6rem 1.3rem",
  borderRadius: "var(--radius-pill)",
  border: "1px solid var(--accent-teal-light)",
  background: "rgba(90,155,147,0.22)",
  color: "var(--text-primary)",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.92rem",
  fontWeight: 600,
};
const miudo: React.CSSProperties = { fontSize: "0.84rem", color: "var(--text-muted)" };
const caixaErro: React.CSSProperties = {
  background: "rgba(224,85,85,0.1)",
  border: "1px solid rgba(224,85,85,0.4)",
  borderRadius: 12,
  padding: "0.8rem 1rem",
  fontSize: "0.9rem",
  marginTop: "1rem",
};
