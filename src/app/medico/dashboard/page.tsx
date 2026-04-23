"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const patients = [
  {
    id: "p001",
    initials: "MA",
    name: "Mariana Alves",
    age: 38,
    score: 91,
    lastVisit: "10 Abr 2026",
    nextVisit: "16 Mai 2026",
    status: "ativo",
    condition: "Otimização Hormonal",
    alerts: 0,
    color: "#5A9B93",
  },
  {
    id: "p002",
    initials: "CR",
    name: "Carlos Roque",
    age: 52,
    score: 64,
    lastVisit: "29 Mar 2026",
    nextVisit: "13 Mai 2026",
    status: "atenção",
    condition: "Resistência Insulínica",
    alerts: 2,
    color: "#FF8B45",
  },
  {
    id: "p003",
    initials: "LP",
    name: "Luisa Prado",
    age: 45,
    score: 78,
    lastVisit: "07 Abr 2026",
    nextVisit: "04 Jun 2026",
    status: "ativo",
    condition: "Longevidade & Performance",
    alerts: 0,
    color: "#FFC46A",
  },
  {
    id: "p004",
    initials: "TB",
    name: "Thiago Barbosa",
    age: 31,
    score: 55,
    lastVisit: "15 Mar 2026",
    nextVisit: "08 Mai 2026",
    status: "crítico",
    condition: "Disbiose Intestinal · Fadiga Crônica",
    alerts: 3,
    color: "#e05555",
  },
  {
    id: "p005",
    initials: "VN",
    name: "Valentina Nunes",
    age: 29,
    score: 88,
    lastVisit: "12 Abr 2026",
    nextVisit: "17 Jun 2026",
    status: "ativo",
    condition: "Pré-concepção & Saúde Feminina",
    alerts: 0,
    color: "#5A9B93",
  },
];

const statusStyles: Record<string, { label: string; color: string; bg: string }> = {
  ativo:    { label: "Ativo",    color: "#5A9B93", bg: "rgba(90,155,147,0.12)"  },
  atenção:  { label: "Atenção",  color: "#FFC46A", bg: "rgba(255,196,106,0.12)" },
  crítico:  { label: "Crítico",  color: "#e05555", bg: "rgba(224,85,85,0.12)"   },
};

const statCards = [
  { label: "Pacientes Ativos",    value: "24",  sub: "↑ 3 este mês",          color: "#5A9B93" },
  { label: "Consultas esta semana", value: "8", sub: "2 online · 6 presencial", color: "#FFC46A" },
  { label: "Exames Pendentes",    value: "5",   sub: "Para revisão",            color: "#FF8B45" },
  { label: "Score Médio",         value: "79",  sub: "Todos os pacientes",      color: "white"   },
];

export default function MedicoDashboardPage() {
  const [pendingCheckins, setPendingCheckins] = useState<any[]>([]);
  const [activePatientsList, setActivePatientsList] = useState<any[]>(patients);

  useEffect(() => {
    const storedCheckins = JSON.parse(localStorage.getItem("garden_pending_checkins") || "[]");
    setPendingCheckins(storedCheckins.filter((c: any) => c.status === "pending"));

    const storedPatients = JSON.parse(localStorage.getItem("garden_active_patients") || "[]");
    
    // Merge without duplicating IDs
    const mergedPatients = [...storedPatients.reverse(), ...patients];
    const uniquePatients = Array.from(new Map(mergedPatients.map(p => [p.id, p])).values());
    setActivePatientsList(uniquePatients);
  }, []);

  return (
    <div className="flex flex-col gap-10 reveal pb-20">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="status-dot" style={{ background: "#5A9B93", boxShadow: "0 0 8px rgba(90,155,147,0.7)" }} />
            <span className="text-[#5A9B93] text-xs uppercase tracking-widest font-semibold font-jakarta">
              Portal Médico · Dr. Gustavo Di Giusto
            </span>
          </div>
          <h1 className="text-4xl font-playfair font-light">
            Painel <i className="text-[#FFC46A]">Clínico</i>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/medico/prontuario/novo" className="btn btn-secondary text-sm gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            Novo Paciente
          </Link>
          <Link href="/medico/chart-assistant" className="btn btn-accent text-sm gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" /></svg>
            Chart Assistant
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className="glass-card-static p-5">
            <p className="text-3xl font-playfair font-light mb-1" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs font-semibold text-white/80 font-jakarta">{s.label}</p>
            <p className="text-xs text-white/30 font-jakarta mt-1">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Pending Check-ins (Only show if exists) */}
      {pendingCheckins.length > 0 && (
        <div className="glass-card-static rounded-2xl overflow-hidden mb-2" style={{ border: '1px solid rgba(255,196,106,0.3)', background: 'rgba(255,196,106,0.02)' }}>
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FFC46A] animate-pulse"></span>
              <h2 className="font-semibold text-white font-jakarta">Check-ins Pendentes ({pendingCheckins.length})</h2>
            </div>
          </div>
          <div className="divide-y divide-white/5">
            {pendingCheckins.map((checkin: any) => (
              <div key={checkin.id} className="flex items-center justify-between px-6 py-4 hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-[#FFC46A]/10 border border-[#FFC46A]/20 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-[#FFC46A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white font-jakarta">{checkin.patientName}</p>
                    <p className="text-xs text-white/50 font-jakarta mt-0.5">
                      Pré-consulta preenchida em {new Date(checkin.date).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/medico/prontuario/novo?checkinId=${checkin.id}`}
                  className="btn text-xs px-4 py-2"
                  style={{ background: '#5A9B93', color: 'white', border: 'none' }}
                >
                  Criar Paciente
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Patient Table */}
      <div className="glass-card-static overflow-hidden rounded-2xl">
        {/* Table Header */}
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="font-semibold text-white font-jakarta">Lista de Pacientes</h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              className="form-input text-xs py-1.5 px-3 rounded-lg w-44"
              placeholder="Buscar paciente..."
            />
            <button className="btn btn-ghost text-xs px-3 py-1.5">Filtrar</button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                {["Paciente", "Condição Principal", "Score", "Última Consulta", "Próxima Consulta", "Status", "Ações"].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "0.75rem 1.25rem",
                      textAlign: "left",
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      color: "rgba(255,255,255,0.3)",
                      fontFamily: "var(--font-jakarta), sans-serif",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activePatientsList.map((p, i) => {
                const st = statusStyles[p.status] || statusStyles.ativo;
                return (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: i < activePatientsList.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                      transition: "background 0.2s",
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.025)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    {/* Paciente */}
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: "50%",
                          background: `linear-gradient(135deg, ${p.color}30, ${p.color}10)`,
                          border: `1px solid ${p.color}30`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: "0.75rem", fontWeight: 700, color: p.color,
                          fontFamily: "var(--font-playfair), serif", flexShrink: 0,
                        }}>
                          {p.initials}
                        </div>
                        <div>
                          <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "white", fontFamily: "var(--font-jakarta), sans-serif" }}>{p.name}</p>
                          <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.35)", fontFamily: "var(--font-jakarta), sans-serif" }}>{p.age} anos</p>
                        </div>
                        {p.alerts > 0 && (
                          <span style={{
                            marginLeft: "0.25rem",
                            width: 18, height: 18,
                            borderRadius: "50%",
                            background: "#e05555",
                            color: "white",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: "0.65rem", fontWeight: 700,
                          }}>{p.alerts}</span>
                        )}
                      </div>
                    </td>

                    {/* Condição */}
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.65)", fontFamily: "var(--font-jakarta), sans-serif" }}>{p.condition}</p>
                    </td>

                    {/* Score */}
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span style={{
                          fontSize: "1.25rem", fontWeight: 300,
                          fontFamily: "var(--font-playfair), serif",
                          color: p.score >= 80 ? "#5A9B93" : p.score >= 60 ? "#FFC46A" : "#e05555"
                        }}>{p.score}</span>
                        <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.25)", fontFamily: "var(--font-jakarta), sans-serif" }}>/100</span>
                      </div>
                    </td>

                    {/* Última Consulta */}
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", fontFamily: "var(--font-jakarta), sans-serif" }}>{p.lastVisit}</p>
                    </td>

                    {/* Próxima Consulta */}
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.7)", fontFamily: "var(--font-jakarta), sans-serif" }}>{p.nextVisit}</p>
                    </td>

                    {/* Status */}
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: "0.35rem",
                        padding: "0.25rem 0.7rem", borderRadius: "100px",
                        fontSize: "0.7rem", fontWeight: 700,
                        textTransform: "uppercase", letterSpacing: "0.05em",
                        color: st.color, background: st.bg,
                        border: `1px solid ${st.color}25`,
                        fontFamily: "var(--font-jakarta), sans-serif",
                      }}>
                        <span style={{ width: 5, height: 5, borderRadius: "50%", background: st.color, display: "inline-block" }} />
                        {st.label}
                      </span>
                    </td>

                    {/* Ações */}
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <Link
                          href={`/medico/prontuario/${p.id}`}
                          style={{
                            fontSize: "0.75rem", padding: "0.4rem 0.85rem",
                            borderRadius: "100px", fontWeight: 600,
                            background: "rgba(255,255,255,0.06)",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "rgba(255,255,255,0.7)",
                            textDecoration: "none",
                            fontFamily: "var(--font-jakarta), sans-serif",
                            display: "inline-flex", alignItems: "center", gap: "0.3rem",
                            transition: "all 0.2s",
                          }}
                        >
                          Prontuário
                        </Link>
                        <Link
                          href={`/medico/chart-assistant?patientId=${p.id}`}
                          style={{
                            fontSize: "0.75rem", padding: "0.4rem 0.85rem",
                            borderRadius: "100px", fontWeight: 600,
                            background: "rgba(255,139,69,0.15)",
                            border: "1px solid rgba(255,139,69,0.3)",
                            color: "#FF8B45",
                            textDecoration: "none",
                            fontFamily: "var(--font-jakarta), sans-serif",
                            display: "inline-flex", alignItems: "center", gap: "0.3rem",
                            transition: "all 0.2s",
                          }}
                        >
                          🎤 Gravar
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer do Table */}
        <div className="px-6 py-3 border-t border-white/5 flex items-center justify-between">
          <p className="text-xs text-white/30 font-jakarta">Mostrando {Math.min(5, activePatientsList.length)} de {activePatientsList.length} pacientes</p>
          <div className="flex items-center gap-2">
            <button className="btn btn-ghost text-xs px-3 py-1.5 opacity-40 cursor-not-allowed">← Anterior</button>
            <button className="btn btn-ghost text-xs px-3 py-1.5">Próxima →</button>
          </div>
        </div>
      </div>

      {/* Quick Access: Chart Assistant */}
      <div
        className="glass-card p-7 md:p-8 flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-8"
        style={{ borderColor: "rgba(255,139,69,0.15)", background: "rgba(255,139,69,0.03)" }}
      >
        <div className="w-12 h-12 rounded-2xl bg-[#FF8B45]/10 border border-[#FF8B45]/20 flex items-center justify-center flex-shrink-0">
          <svg className="w-6 h-6 text-[#FF8B45]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white font-jakarta mb-1">Chart Assistant</h3>
          <p className="text-sm text-white/50 font-jakarta leading-relaxed">
            Grave ou faça upload da consulta para transcrição automática com a IA. Gera o prontuário estruturado no padrão SOAP, sugere condutas e salva direto no histórico do paciente.
          </p>
        </div>
        <Link href="/medico/chart-assistant" className="btn btn-accent px-6 py-3 flex-shrink-0">
          Abrir Chart Assistant ↗
        </Link>
      </div>

      {/* Upcoming Agenda */}
      <div className="glass-card-static rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5">
          <h2 className="font-semibold text-white font-jakarta">Agenda de Hoje</h2>
        </div>
        <div className="divide-y divide-white/5">
          {[
            { time: "08:30", name: "Mariana Alves",    type: "Presencial", color: "#5A9B93" },
            { time: "10:00", name: "Carlos Roque",     type: "Online",     color: "#FFC46A" },
            { time: "11:00", name: "Valentina Nunes",  type: "Presencial", color: "#5A9B93" },
            { time: "14:30", name: "Thiago Barbosa",   type: "Online",     color: "#e05555" },
            { time: "16:00", name: "Luisa Prado",      type: "Presencial", color: "#FFC46A" },
          ].map((appt, i) => (
            <div key={i} className="flex items-center gap-5 px-6 py-4 hover:bg-white/[0.02] transition-colors">
              <div className="w-14 flex-shrink-0">
                <p className="text-sm font-bold text-white font-jakarta">{appt.time}</p>
              </div>
              <div
                className="w-0.5 h-8 flex-shrink-0 rounded"
                style={{ background: appt.color }}
              />
              <div className="flex-1">
                <p className="text-sm font-semibold text-white font-jakarta">{appt.name}</p>
                <p className="text-xs text-white/40 font-jakarta">{appt.type}</p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button className="btn btn-ghost text-xs px-3 py-1">Iniciar</button>
                <Link
                  href={`/medico/chart-assistant`}
                  className="btn text-xs px-3 py-1"
                  style={{ background: `${appt.color}15`, color: appt.color, border: `1px solid ${appt.color}25` }}
                >
                  🎤 Gravar
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
