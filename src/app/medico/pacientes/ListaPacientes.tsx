"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { FUSO } from "@/lib/ofertas";
import { idade, iniciais } from "@/lib/prontuario";
import { definirCadencia, mudarEstagio, type Estagio } from "./acoes";

export type LinhaPaciente = {
  id: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  nascimento: string | null;
  estagio: string;
  origem: string | null;
  criadoEm: string;
  proximaConsulta: string | null;
  ultimaConsulta: string | null;
  encontros: number;
  rascunhos: number;
  ultimoEncontro: string | null;
  cadenciaDias: number | null;
  ultimoContato: string | null;
  proximoContato: string | null;
  cadenciaStatus: string | null;
  pausado: boolean;
  notas: string | null;
};

const ESTAGIOS: Estagio[] = ["lead", "agendado", "ativo", "inativo", "arquivado"];

/**
 * A ordem importa: quem está atrasado aparece primeiro. Era a única
 * coisa que o Care-Tracker fazia bem e que uma planilha não faz.
 */
const PESO_CADENCIA: Record<string, number> = {
  ATRASADO: 0,
  ATENCAO: 1,
  SEM_CONTATO: 2,
  EM_DIA: 3,
  PAUSADO: 4,
};

const data = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("pt-BR", {
        timeZone: FUSO,
        day: "2-digit",
        month: "short",
        year: "2-digit",
      })
    : "—";

export default function ListaPacientes({ linhas }: { linhas: LinhaPaciente[] }) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | Estagio | "atrasados" | "rascunhos">("todos");
  const [aberto, setAberto] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  const rodar = (fn: () => Promise<{ ok: boolean; erro?: string }>) =>
    iniciar(async () => {
      setErro(null);
      const r = await fn();
      if (!r.ok) setErro(r.erro ?? "Não deu certo.");
    });

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return linhas
      .filter((l) => {
        if (filtro === "atrasados") return l.cadenciaStatus === "ATRASADO";
        if (filtro === "rascunhos") return l.rascunhos > 0;
        if (filtro !== "todos") return l.estagio === filtro;
        return l.estagio !== "arquivado";
      })
      .filter(
        (l) =>
          !termo ||
          l.nome.toLowerCase().includes(termo) ||
          (l.email ?? "").toLowerCase().includes(termo) ||
          (l.telefone ?? "").includes(termo)
      )
      .sort((a, b) => {
        const pa = PESO_CADENCIA[a.cadenciaStatus ?? ""] ?? 2.5;
        const pb = PESO_CADENCIA[b.cadenciaStatus ?? ""] ?? 2.5;
        return pa - pb || a.nome.localeCompare(b.nome, "pt-BR");
      });
  }, [linhas, busca, filtro]);

  const atrasados = linhas.filter((l) => l.cadenciaStatus === "ATRASADO").length;
  const rascunhos = linhas.reduce((t, l) => t + l.rascunhos, 0);
  const ativos = linhas.filter((l) => l.estagio === "ativo").length;

  return (
    <div style={{ width: "100%", paddingBottom: "4rem" }}>
      <header style={{ marginBottom: "1.6rem" }}>
        <h1 style={titulo}>Pacientes</h1>
        <p style={{ ...miudo, margin: 0 }}>
          {linhas.length} pessoas · {ativos} ativas ·{" "}
          {atrasados > 0 ? `${atrasados} com contato atrasado` : "cadência em dia"}
          {rascunhos > 0 && ` · ${rascunhos} registro(s) por assinar`}
        </p>
      </header>

      <div style={{ display: "flex", gap: "0.7rem", flexWrap: "wrap", marginBottom: "1.2rem" }}>
        <input
          style={{ ...campo, minWidth: 220 }}
          placeholder="Buscar por nome, e-mail ou telefone"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        {(
          [
            ["todos", "Todos"],
            ["ativo", "Ativos"],
            ["agendado", "Agendados"],
            ["lead", "Leads"],
            ["atrasados", "Atrasados"],
            ["rascunhos", "Por assinar"],
            ["arquivado", "Arquivados"],
          ] as const
        ).map(([chave, texto]) => (
          <button
            key={chave}
            onClick={() => setFiltro(chave as typeof filtro)}
            style={{
              ...pilula,
              background: filtro === chave ? "rgba(90,155,147,0.18)" : "transparent",
              borderColor: filtro === chave ? "var(--accent-teal-light)" : "var(--glass-border)",
            }}
          >
            {texto}
          </button>
        ))}
        <Link href="/medico/pacientes/novo" style={{ ...botaoPrimario, textDecoration: "none" }}>
          Novo paciente
        </Link>
      </div>

      {erro && <p style={caixaErro}>{erro}</p>}

      {visiveis.length === 0 && <p style={vazio}>Ninguém aqui com esse filtro.</p>}

      <div style={{ display: "grid", gap: "0.8rem" }}>
        {visiveis.map((l) => (
          <article key={l.id} style={cartao}>
            <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
              <div style={avatar}>{iniciais(l.nome)}</div>

              <div style={{ flex: 1, minWidth: 180 }}>
                <Link href={`/medico/prontuario/${l.id}`} style={nomeLink}>
                  {l.nome}
                </Link>
                <p style={{ ...miudo, margin: "0.15rem 0 0" }}>
                  {[
                    idade(l.nascimento) !== null ? `${idade(l.nascimento)} anos` : null,
                    l.email,
                    l.telefone,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "sem contato registrado"}
                </p>
              </div>

              <div style={{ minWidth: 150 }}>
                <p style={{ ...miudo, margin: 0 }}>consultas</p>
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  última {data(l.ultimaConsulta)} · próxima {data(l.proximaConsulta)}
                </p>
              </div>

              <div style={{ minWidth: 150 }}>
                <p style={{ ...miudo, margin: 0 }}>prontuário</p>
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  {l.encontros === 0
                    ? "sem registro"
                    : `${l.encontros} registro(s) · último ${data(l.ultimoEncontro)}`}
                  {l.rascunhos > 0 && (
                    <span style={{ color: "var(--accent-peach)" }}> · {l.rascunhos} por assinar</span>
                  )}
                </p>
              </div>

              <span style={selo(l.cadenciaStatus)}>
                {(l.cadenciaStatus ?? "sem cadência").toLowerCase().replace("_", " ")}
              </span>

              <button style={pilula} onClick={() => setAberto(aberto === l.id ? null : l.id)}>
                {aberto === l.id ? "fechar" : "cadência"}
              </button>
            </div>

            {aberto === l.id && (
              <PainelCadencia
                linha={l}
                pendente={pendente}
                onCadencia={(dados) => rodar(() => definirCadencia(l.id, dados))}
                onEstagio={(estagio) => rodar(() => mudarEstagio(l.id, estagio))}
              />
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

function PainelCadencia({
  linha,
  pendente,
  onCadencia,
  onEstagio,
}: {
  linha: LinhaPaciente;
  pendente: boolean;
  onCadencia: (d: { frequency_days: number | null; paused: boolean; notes: string }) => void;
  onEstagio: (e: Estagio) => void;
}) {
  const [dias, setDias] = useState(linha.cadenciaDias?.toString() ?? "");
  const [pausado, setPausado] = useState(linha.pausado);
  const [notas, setNotas] = useState(linha.notas ?? "");

  return (
    <div
      style={{
        marginTop: "1rem",
        paddingTop: "1rem",
        borderTop: "1px solid var(--glass-border)",
        display: "flex",
        gap: "0.8rem",
        flexWrap: "wrap",
        alignItems: "flex-end",
      }}
    >
      <label>
        <span style={rotulo}>Contato a cada (dias)</span>
        <input
          type="number"
          min={1}
          style={{ ...campo, width: 120 }}
          value={dias}
          onChange={(e) => setDias(e.target.value)}
        />
      </label>

      <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", paddingBottom: "0.6rem" }}>
        <input type="checkbox" checked={pausado} onChange={(e) => setPausado(e.target.checked)} />
        <span style={{ fontSize: "0.9rem" }}>pausar</span>
      </label>

      <label style={{ flex: 1, minWidth: 200 }}>
        <span style={rotulo}>Nota de relacionamento</span>
        <input
          style={{ ...campo, width: "100%" }}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
        />
      </label>

      <label>
        <span style={rotulo}>Estágio</span>
        <select
          style={campo}
          value={linha.estagio}
          disabled={pendente}
          onChange={(e) => onEstagio(e.target.value as Estagio)}
        >
          {ESTAGIOS.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </label>

      <button
        style={botaoPrimario}
        disabled={pendente}
        onClick={() =>
          onCadencia({
            frequency_days: dias.trim() ? Number(dias) : null,
            paused: pausado,
            notes: notas,
          })
        }
      >
        Salvar cadência
      </button>

      <Link href={`/medico/prontuario/${linha.id}`} style={{ ...pilula, textDecoration: "none" }}>
        Abrir prontuário
      </Link>
    </div>
  );
}

/* ─────────── estilos ─────────── */

const titulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "2rem",
  fontWeight: 400,
  margin: "0 0 0.4rem",
};
const cartao: React.CSSProperties = {
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 16,
  padding: "1.1rem 1.3rem",
  backdropFilter: "var(--glass-blur)",
};
const pilula: React.CSSProperties = {
  padding: "0.5rem 1rem",
  borderRadius: "var(--radius-pill)",
  border: "1px solid var(--glass-border)",
  background: "transparent",
  color: "var(--text-primary)",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.88rem",
  display: "inline-block",
};
const botaoPrimario: React.CSSProperties = {
  ...pilula,
  background: "rgba(90,155,147,0.22)",
  borderColor: "var(--accent-teal-light)",
  fontWeight: 600,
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
const miudo: React.CSSProperties = { fontSize: "0.84rem", color: "var(--text-muted)" };
const vazio: React.CSSProperties = { color: "var(--text-muted)", padding: "2rem 0" };
const nomeLink: React.CSSProperties = {
  color: "var(--text-primary)",
  textDecoration: "none",
  fontSize: "1.05rem",
  fontWeight: 600,
};
const avatar: React.CSSProperties = {
  width: 44,
  height: 44,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "linear-gradient(135deg, rgba(0,95,106,0.6), rgba(90,155,147,0.3))",
  border: "1px solid var(--glass-border)",
  fontFamily: "var(--font-playfair), serif",
  fontSize: "0.95rem",
  flexShrink: 0,
};
const caixaErro: React.CSSProperties = {
  background: "rgba(224,85,85,0.1)",
  border: "1px solid rgba(224,85,85,0.4)",
  borderRadius: 12,
  padding: "0.8rem 1rem",
  fontSize: "0.9rem",
  marginBottom: "1rem",
};
const selo = (status: string | null): React.CSSProperties => {
  const cor =
    status === "ATRASADO"
      ? "#e05555"
      : status === "ATENCAO"
        ? "var(--accent-peach)"
        : status === "EM_DIA"
          ? "var(--accent-teal-light)"
          : "var(--text-muted)";
  return {
    padding: "0.25rem 0.7rem",
    borderRadius: "var(--radius-pill)",
    fontSize: "0.72rem",
    fontWeight: 600,
    border: `1px solid ${cor}`,
    color: cor,
    whiteSpace: "nowrap",
  };
};
