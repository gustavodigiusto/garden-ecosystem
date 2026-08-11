"use client";

import { useState, useTransition } from "react";
import { FUSO } from "@/lib/ofertas";
import {
  criarRegra,
  mesclarRegras,
  alternarRegra,
  removerRegra,
  criarBloqueio,
  removerBloqueio,
  marcarAgendamento,
  resolverEspera,
} from "./acoes";

type Regra = {
  id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  modality: "online" | "presencial";
  slot_minutes: number;
  buffer_minutes: number;
  active: boolean;
};
type Bloqueio = { id: string; starts_at: string; ends_at: string; reason: string | null };
type Agendamento = {
  id: string;
  person_id: string;
  starts_at: string;
  ends_at: string;
  modality: string;
  offer_id: string;
  status: string;
  is_first_visit: boolean;
  patient_note: string | null;
};
type Espera = {
  id: string;
  person_id: string;
  offer_id: string;
  modality: string | null;
  preference: string | null;
  created_at: string;
};
type Pessoa = { nome: string; email: string | null; telefone: string | null };

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO, ...opts });

const emMinutos = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const emHora = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/**
 * Reproduz o fatiamento que scheduling.free_slots() faz no banco.
 * Serve só para prévia — a verdade continua sendo o Postgres.
 */
function fatiar(inicio: string, fim: string, duracao: number, intervalo: number) {
  const passo = duracao + intervalo;
  if (passo <= 0) return { horarios: [] as string[], sobra: 0 };
  const total = emMinutos(fim) - emMinutos(inicio);
  if (total <= 0) return { horarios: [], sobra: 0 };
  const n = Math.floor(total / passo);
  return {
    horarios: Array.from({ length: n }, (_, i) => emHora(emMinutos(inicio) + i * passo)),
    sobra: total - n * passo,
  };
}

/** Acha sequências de regras coladas que poderiam ser uma só. */
function gruposMesclaveis(regras: Regra[]): Regra[][] {
  const grupos: Regra[][] = [];
  const chave = (r: Regra) =>
    `${r.weekday}|${r.modality}|${r.slot_minutes}|${r.buffer_minutes}|${r.active}`;

  const porChave = new Map<string, Regra[]>();
  for (const r of regras) porChave.set(chave(r), [...(porChave.get(chave(r)) ?? []), r]);

  for (const lista of porChave.values()) {
    const ord = [...lista].sort((a, b) => a.start_time.localeCompare(b.start_time));
    let atual: Regra[] = [];
    for (const r of ord) {
      if (atual.length === 0) atual = [r];
      else if (atual[atual.length - 1].end_time === r.start_time) atual.push(r);
      else {
        if (atual.length > 1) grupos.push(atual);
        atual = [r];
      }
    }
    if (atual.length > 1) grupos.push(atual);
  }
  return grupos;
}

export default function PainelAgenda({
  regras,
  bloqueios,
  agendamentos,
  espera,
  pessoas,
}: {
  regras: Regra[];
  bloqueios: Bloqueio[];
  agendamentos: Agendamento[];
  espera: Espera[];
  pessoas: Record<string, Pessoa>;
}) {
  const [aba, setAba] = useState<"proximas" | "horarios" | "bloqueios" | "espera">(
    "proximas"
  );
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<string | null>(null);

  const agora = Date.now();
  const futuras = agendamentos.filter(
    (a) => new Date(a.starts_at).getTime() >= agora && a.status === "confirmado"
  );
  const passadas = agendamentos.filter(
    (a) => new Date(a.starts_at).getTime() < agora && a.status === "confirmado"
  );

  const vagasPorSemana = regras
    .filter((r) => r.active)
    .reduce((total, r) => {
      const min = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
      return (
        total +
        Math.floor((min(r.end_time) - min(r.start_time)) / (r.slot_minutes + r.buffer_minutes))
      );
    }, 0);

  return (
    <div style={{ width: "100%" }}>
      <header style={{ marginBottom: "2rem" }}>
        <h1 style={titulo}>Agenda</h1>
        <p style={{ color: "var(--text-muted)", margin: 0 }}>
          {vagasPorSemana} vagas por semana · {futuras.length} consultas marcadas
          {espera.length > 0 && ` · ${espera.length} na lista de espera`}
        </p>
      </header>

      {passadas.length > 0 && (
        <div style={{ ...caixaAlerta, marginBottom: "1.5rem" }}>
          <strong>{passadas.length} consulta(s) já passaram e continuam como confirmadas.</strong>{" "}
          Marque como realizada ou falta na aba Próximas — consulta marcada como
          realizada entra na cadência de follow-up.
        </div>
      )}

      <nav style={{ display: "flex", gap: "0.5rem", marginBottom: "1.75rem", flexWrap: "wrap" }}>
        {(
          [
            ["proximas", `Consultas (${futuras.length + passadas.length})`],
            ["horarios", `Horários (${regras.filter((r) => r.active).length})`],
            ["bloqueios", `Bloqueios (${bloqueios.length})`],
            ["espera", `Lista de espera (${espera.length})`],
          ] as const
        ).map(([id, rotulo]) => (
          <button
            key={id}
            onClick={() => setAba(id)}
            style={{
              ...pilula,
              background: aba === id ? "var(--accent-orange)" : "transparent",
              color: aba === id ? "#1a0d04" : "var(--text-secondary)",
              borderColor: aba === id ? "var(--accent-orange)" : "var(--glass-border)",
              fontWeight: aba === id ? 700 : 500,
            }}
          >
            {rotulo}
          </button>
        ))}
      </nav>

      {aviso && (
        <div style={{ ...caixaAlerta, marginBottom: "1.5rem" }}>
          {aviso}{" "}
          <button onClick={() => setAviso(null)} style={linkBotao}>
            fechar
          </button>
        </div>
      )}

      {/* ---------------- CONSULTAS ---------------- */}
      {aba === "proximas" && (
        <div style={{ display: "grid", gap: "0.75rem" }}>
          {[...passadas, ...futuras].length === 0 && (
            <p style={vazio}>Nenhuma consulta marcada.</p>
          )}
          {[...passadas, ...futuras].map((a) => {
            const p = pessoas[a.person_id];
            const passou = new Date(a.starts_at).getTime() < agora;
            return (
              <article key={a.id} style={{ ...cartao, borderColor: passou ? "rgba(255,139,69,0.4)" : "var(--glass-border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                  <div>
                    <p style={{ margin: "0 0 0.3rem", fontWeight: 600, fontSize: "1.05rem" }}>
                      {p?.nome ?? "—"}
                      {a.is_first_visit && <span style={tag}>1ª consulta</span>}
                    </p>
                    <p style={{ margin: "0 0 0.3rem", color: "var(--text-secondary)" }}>
                      {fmt(a.starts_at, { weekday: "short", day: "2-digit", month: "2-digit" })} ·{" "}
                      {fmt(a.starts_at, { hour: "2-digit", minute: "2-digit" })} ·{" "}
                      {a.modality} · {a.offer_id}
                    </p>
                    <p style={{ margin: 0, ...miudo }}>
                      {p?.email ?? "sem e-mail"} · {p?.telefone ?? "sem telefone"}
                    </p>
                    {a.patient_note && (
                      <p style={{ margin: "0.6rem 0 0", ...miudo, fontStyle: "italic" }}>
                        “{a.patient_note}”
                      </p>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "flex-start", flexWrap: "wrap" }}>
                    {(["realizado", "falta", "cancelado"] as const).map((s) => (
                      <button
                        key={s}
                        disabled={pendente}
                        onClick={() =>
                          iniciar(async () => {
                            const r = await marcarAgendamento(a.id, s);
                            if (!r.ok) setAviso(r.erro);
                          })
                        }
                        style={{ ...pilula, fontSize: "0.8rem", padding: "0.4rem 0.8rem" }}
                      >
                        {s === "realizado" ? "Realizada" : s === "falta" ? "Faltou" : "Cancelar"}
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ---------------- HORÁRIOS ---------------- */}
      {aba === "horarios" && (
        <div>
          <NovaRegra onAviso={setAviso} />

          {gruposMesclaveis(regras).map((g, i) => (
            <div key={i} style={{ ...caixaAlerta, marginTop: "1rem" }}>
              <strong>
                {g.length} regras coladas em {DIAS[g[0].weekday].toLowerCase()} (
                {g[0].start_time.slice(0, 5)}–{g[g.length - 1].end_time.slice(0, 5)}).
              </strong>{" "}
              Uma regra só produz exatamente os mesmos horários e é mais simples de
              mudar depois.{" "}
              <button
                disabled={pendente}
                onClick={() =>
                  iniciar(async () => {
                    const r = await mesclarRegras(g.map((x) => x.id));
                    if (!r.ok) setAviso(r.erro);
                  })
                }
                style={linkBotao}
              >
                juntar numa só
              </button>
            </div>
          ))}

          <div style={{ display: "grid", gap: "0.6rem", marginTop: "1.5rem" }}>
            {regras.map((r) => (
              <article
                key={r.id}
                style={{
                  ...cartao,
                  opacity: r.active ? 1 : 0.45,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong>{DIAS[r.weekday]}</strong> · {r.start_time.slice(0, 5)}–
                  {r.end_time.slice(0, 5)} ·{" "}
                  <span style={{ color: r.modality === "presencial" ? "var(--accent-orange)" : "var(--accent-teal-light)" }}>
                    {r.modality}
                  </span>
                  <span style={{ ...miudo, marginLeft: "0.6rem" }}>
                    {r.slot_minutes}min
                    {r.buffer_minutes > 0 && ` +${r.buffer_minutes} de intervalo`}
                  </span>
                  {r.modality === "presencial" && r.active && (
                    <p style={{ margin: "0.5rem 0 0", ...miudo, color: "var(--accent-orange)" }}>
                      ⚠ confirme que a sala está reservada na Livance neste horário
                    </p>
                  )}
                </div>
                <div style={{ display: "flex", gap: "0.4rem" }}>
                  <button
                    disabled={pendente}
                    onClick={() =>
                      iniciar(async () => {
                        const x = await alternarRegra(r.id, !r.active);
                        if (!x.ok) setAviso(x.erro);
                      })
                    }
                    style={{ ...pilula, fontSize: "0.8rem", padding: "0.4rem 0.8rem" }}
                  >
                    {r.active ? "Desativar" : "Ativar"}
                  </button>
                  <button
                    disabled={pendente}
                    onClick={() =>
                      iniciar(async () => {
                        const x = await removerRegra(r.id);
                        if (!x.ok) setAviso(x.erro);
                      })
                    }
                    style={{ ...pilula, fontSize: "0.8rem", padding: "0.4rem 0.8rem" }}
                  >
                    Apagar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ---------------- BLOQUEIOS ---------------- */}
      {aba === "bloqueios" && (
        <div>
          <NovoBloqueio onAviso={setAviso} />
          <div style={{ display: "grid", gap: "0.6rem", marginTop: "1.5rem" }}>
            {bloqueios.length === 0 && <p style={vazio}>Nenhum bloqueio futuro.</p>}
            {bloqueios.map((b) => (
              <article key={b.id} style={{ ...cartao, display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                <div>
                  <strong>
                    {fmt(b.starts_at, { day: "2-digit", month: "2-digit", year: "numeric" })} até{" "}
                    {fmt(b.ends_at, { day: "2-digit", month: "2-digit", year: "numeric" })}
                  </strong>
                  {b.reason && <p style={{ margin: "0.3rem 0 0", ...miudo }}>{b.reason}</p>}
                </div>
                <button
                  disabled={pendente}
                  onClick={() =>
                    iniciar(async () => {
                      const x = await removerBloqueio(b.id);
                      if (!x.ok) setAviso(x.erro);
                    })
                  }
                  style={{ ...pilula, fontSize: "0.8rem", padding: "0.4rem 0.8rem" }}
                >
                  Remover
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ---------------- LISTA DE ESPERA ---------------- */}
      {aba === "espera" && (
        <div style={{ display: "grid", gap: "0.6rem" }}>
          {espera.length === 0 && <p style={vazio}>Ninguém na lista de espera.</p>}
          {espera.length > 0 && (
            <p style={{ ...miudo, marginBottom: "0.5rem" }}>
              A notificação de vaga é sua, não automática — quem espera há duas semanas
              merece um contato seu, não um e-mail robótico.
            </p>
          )}
          {espera.map((w) => {
            const p = pessoas[w.person_id];
            return (
              <article key={w.id} style={{ ...cartao, display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                <div>
                  <p style={{ margin: "0 0 0.3rem", fontWeight: 600 }}>{p?.nome ?? "—"}</p>
                  <p style={{ margin: "0 0 0.3rem", ...miudo }}>
                    {p?.email ?? "sem e-mail"} · quer {w.offer_id}
                    {w.modality && ` · ${w.modality}`}
                  </p>
                  {w.preference && <p style={{ margin: 0, ...miudo }}>Prefere: {w.preference}</p>}
                  <p style={{ margin: "0.3rem 0 0", ...miudo }}>
                    na fila desde {fmt(w.created_at, { day: "2-digit", month: "2-digit" })}
                  </p>
                </div>
                <button
                  disabled={pendente}
                  onClick={() =>
                    iniciar(async () => {
                      const x = await resolverEspera(w.id);
                      if (!x.ok) setAviso(x.erro);
                    })
                  }
                  style={{ ...pilula, fontSize: "0.8rem", padding: "0.4rem 0.8rem" }}
                >
                  Marcar como resolvido
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

function NovaRegra({ onAviso }: { onAviso: (s: string) => void }) {
  const [d, setD] = useState({
    weekday: 1,
    start_time: "09:00",
    end_time: "12:00",
    modality: "online" as "online" | "presencial",
    slot_minutes: 60,
    buffer_minutes: 0,
  });
  const [pendente, iniciar] = useTransition();

  const previa = fatiar(d.start_time, d.end_time, d.slot_minutes, d.buffer_minutes);

  return (
    <div style={cartao}>
      <h2 style={{ ...subtitulo, marginTop: 0 }}>Novo horário</h2>
      <p style={{ ...miudo, margin: "0 0 1.25rem" }}>
        Informe o <strong>turno inteiro</strong> — o sistema divide em consultas
        sozinho. Uma regra por turno, não uma por consulta.
      </p>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "flex-end" }}>
        <label>
          <span style={rotulo}>Dia</span>
          <select value={d.weekday} onChange={(e) => setD({ ...d, weekday: +e.target.value })} style={campo}>
            {DIAS.map((n, i) => (
              <option key={i} value={i}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          <span style={rotulo}>Turno começa</span>
          <input type="time" value={d.start_time} onChange={(e) => setD({ ...d, start_time: e.target.value })} style={campo} />
        </label>
        <label>
          <span style={rotulo}>Turno termina</span>
          <input type="time" value={d.end_time} onChange={(e) => setD({ ...d, end_time: e.target.value })} style={campo} />
        </label>
        <label>
          <span style={rotulo}>Modalidade</span>
          <select value={d.modality} onChange={(e) => setD({ ...d, modality: e.target.value as "online" | "presencial" })} style={campo}>
            <option value="online">Online</option>
            <option value="presencial">Presencial</option>
          </select>
        </label>
        <label>
          <span style={rotulo}>Duração</span>
          <select value={d.slot_minutes} onChange={(e) => setD({ ...d, slot_minutes: +e.target.value })} style={campo}>
            {[30, 45, 60, 90].map((m) => (
              <option key={m} value={m}>{m} min</option>
            ))}
          </select>
        </label>
        <label>
          <span style={rotulo}>Intervalo</span>
          <select value={d.buffer_minutes} onChange={(e) => setD({ ...d, buffer_minutes: +e.target.value })} style={campo}>
            {[0, 10, 15, 30].map((m) => (
              <option key={m} value={m}>{m} min</option>
            ))}
          </select>
        </label>
        <button
          disabled={pendente || previa.horarios.length === 0}
          onClick={() =>
            iniciar(async () => {
              const r = await criarRegra(d);
              if (!r.ok) onAviso(r.erro);
            })
          }
          style={{
            ...pilula,
            background: "var(--accent-orange)",
            color: "#1a0d04",
            borderColor: "var(--accent-orange)",
            fontWeight: 700,
            opacity: previa.horarios.length === 0 ? 0.5 : 1,
          }}
        >
          Adicionar
        </button>
      </div>

      {/* Prévia: o mesmo fatiamento que o banco fará */}
      <div style={{ marginTop: "1.25rem", paddingTop: "1.25rem", borderTop: "1px solid var(--glass-border)" }}>
        {previa.horarios.length === 0 ? (
          <p style={{ ...miudo, margin: 0, color: "var(--accent-orange)" }}>
            Este turno não comporta nenhuma consulta de {d.slot_minutes} min
            {d.buffer_minutes > 0 && ` + ${d.buffer_minutes} de intervalo`}. Aumente
            o turno ou reduza a duração.
          </p>
        ) : (
          <>
            <p style={{ ...miudo, margin: "0 0 0.6rem" }}>
              Gera <strong style={{ color: "var(--text-primary)" }}>
                {previa.horarios.length} consulta{previa.horarios.length > 1 ? "s" : ""}
              </strong>{" "}
              toda {DIAS[d.weekday].toLowerCase()}:
            </p>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {previa.horarios.map((h) => (
                <span
                  key={h}
                  style={{
                    padding: "0.3rem 0.7rem",
                    borderRadius: "var(--radius-pill)",
                    border: "1px solid var(--glass-border)",
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {h}
                </span>
              ))}
            </div>
            {previa.sobra > 0 && (
              <p style={{ ...miudo, margin: "0.75rem 0 0" }}>
                Sobram {previa.sobra} min no fim do turno — não dão para outra consulta.
              </p>
            )}
          </>
        )}
      </div>

      {d.modality === "presencial" && (
        <p style={{ margin: "1rem 0 0", ...miudo, color: "var(--accent-orange)" }}>
          ⚠ Só crie horário presencial se a sala já estiver reservada na Livance nesse
          bloco. O Garden não conversa com o sistema deles.
        </p>
      )}
    </div>
  );
}

function NovoBloqueio({ onAviso }: { onAviso: (s: string) => void }) {
  const [d, setD] = useState({ inicio: "", fim: "", motivo: "" });
  const [pendente, iniciar] = useTransition();
  const [afetados, setAfetados] = useState<{ nome: string; quando: string }[] | null>(null);

  return (
    <div style={cartao}>
      <h2 style={{ ...subtitulo, marginTop: 0 }}>Bloquear período</h2>
      <p style={{ ...miudo, margin: "0 0 1.25rem" }}>
        Férias, congresso, folga. Some da venda na hora — e não cancela quem já
        estava marcado: mostra a lista para você remarcar pessoalmente.
      </p>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "flex-end" }}>
        <label>
          <span style={rotulo}>De</span>
          <input type="date" value={d.inicio} onChange={(e) => setD({ ...d, inicio: e.target.value })} style={campo} />
        </label>
        <label>
          <span style={rotulo}>Até</span>
          <input type="date" value={d.fim} onChange={(e) => setD({ ...d, fim: e.target.value })} style={campo} />
        </label>
        <label style={{ flex: 1, minWidth: 180 }}>
          <span style={rotulo}>Motivo (opcional)</span>
          <input value={d.motivo} onChange={(e) => setD({ ...d, motivo: e.target.value })} placeholder="Férias" style={{ ...campo, width: "100%" }} />
        </label>
        <button
          disabled={pendente || !d.inicio || !d.fim}
          onClick={() =>
            iniciar(async () => {
              const r = await criarBloqueio({
                starts_at: `${d.inicio}T00:00:00-03:00`,
                ends_at: `${d.fim}T23:59:59-03:00`,
                reason: d.motivo,
              });
              if (!r.ok) return onAviso(r.erro);
              setAfetados(r.afetados);
              setD({ inicio: "", fim: "", motivo: "" });
            })
          }
          style={{
            ...pilula,
            background: "var(--accent-orange)",
            color: "#1a0d04",
            borderColor: "var(--accent-orange)",
            fontWeight: 700,
            opacity: !d.inicio || !d.fim ? 0.5 : 1,
          }}
        >
          Bloquear
        </button>
      </div>

      {afetados && (
        <div style={{ ...caixaAlerta, marginTop: "1.25rem" }}>
          {afetados.length === 0 ? (
            <>Bloqueio criado. Nenhuma consulta estava marcada nesse período.</>
          ) : (
            <>
              <strong>Bloqueio criado, mas {afetados.length} consulta(s) continuam
              marcadas nesse período.</strong> Elas não foram canceladas — fale com
              cada pessoa e remarque:
              <ul style={{ margin: "0.75rem 0 0", paddingLeft: "1.25rem" }}>
                {afetados.map((a, i) => (
                  <li key={i}>
                    {a.nome} — {fmt(a.quando, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ---- estilos ---- */
const titulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "2rem",
  fontWeight: 400,
  margin: "0 0 0.4rem",
};
const subtitulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "1.2rem",
  fontWeight: 400,
  margin: "0 0 1rem",
};
const cartao: React.CSSProperties = {
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 16,
  padding: "1.4rem 1.6rem",
  backdropFilter: "var(--glass-blur)",
};
const pilula: React.CSSProperties = {
  padding: "0.55rem 1.1rem",
  borderRadius: "var(--radius-pill)",
  border: "1px solid var(--glass-border)",
  background: "transparent",
  color: "var(--text-primary)",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.9rem",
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
const tag: React.CSSProperties = {
  marginLeft: "0.6rem",
  padding: "0.15rem 0.55rem",
  borderRadius: "var(--radius-pill)",
  background: "rgba(90,155,147,0.2)",
  color: "var(--accent-teal-light)",
  fontSize: "0.7rem",
  fontWeight: 600,
};
const caixaAlerta: React.CSSProperties = {
  background: "rgba(255,139,69,0.08)",
  border: "1px solid rgba(255,139,69,0.35)",
  borderRadius: 12,
  padding: "1rem 1.2rem",
  fontSize: "0.9rem",
  lineHeight: 1.6,
  color: "var(--text-secondary)",
};
const vazio: React.CSSProperties = { color: "var(--text-muted)", padding: "2rem 0" };
const linkBotao: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "var(--accent-orange)",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.9rem",
  textDecoration: "underline",
  padding: 0,
};
