"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useCallback, useEffect } from "react";
import { patientsDB, defaultPatient, type PatientRecord, type Consultation } from "@/lib/patientData";

/* ──── Status Config ──── */
const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  optimal:   { label: "Ótimo",   color: "#5A9B93", bg: "rgba(90,155,147,0.12)" },
  good:      { label: "Bom",     color: "#5A9B93", bg: "rgba(90,155,147,0.08)" },
  attention: { label: "Atenção", color: "#FFC46A", bg: "rgba(255,196,106,0.12)" },
  critical:  { label: "Crítico", color: "#e05555", bg: "rgba(224,85,85,0.12)" },
};

const trendIcon = (t: string) =>
  t === "up" ? "↑" : t === "down" ? "↓" : "→";

const trendColor = (t: string, status: string) => {
  if (status === "critical" || status === "attention") {
    return t === "up" ? "#e05555" : t === "down" ? "#5A9B93" : "#FFC46A";
  }
  return t === "up" ? "#5A9B93" : t === "down" ? "#FFC46A" : "rgba(255,255,255,0.3)";
};

/* ══════════════════════════════════════════════
   COMPONENT
   ══════════════════════════════════════════════ */

export default function ProntuarioPage() {
  const params = useParams();
  const patientId = params.id as string;
  
  const [p, setP] = useState<PatientRecord | null>(null);
  const [expandedConsult, setExpandedConsult] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<"timeline" | "exames" | "prescricoes">("timeline");
  const [liveConsultations, setLiveConsultations] = useState<Consultation[]>([]);

  useEffect(() => {
    let found = patientsDB[patientId];
    if (!found && typeof window !== "undefined") {
      const activePatients = JSON.parse(localStorage.getItem("garden_active_patients") || "[]");
      const stored = activePatients.find((pt: any) => pt.id === patientId);
      if (stored) {
        // Map the basic stored patient data to a full PatientRecord footprint to prevent crash
        found = {
          ...defaultPatient,
          id: stored.id,
          name: stored.name,
          initials: stored.initials,
          age: stored.age,
          score: stored.score,
          status: stored.status,
          color: stored.color,
          conditions: [stored.condition],
          memberSince: "Hoje",
          consultations: [],
          labResults: [],
          prescriptions: [],
          wearable: null,
          vitals: { weight: "--", height: "--", bmi: "--", bp: "--", hr: "--", temp: "--" }
        };
      }
    }
    const finalPatient = found || defaultPatient;
    setP(finalPatient);
    setLiveConsultations(finalPatient.consultations);
  }, [patientId]);


  if (!p) return <div className="flex items-center justify-center h-screen"><p>Carregando prontuário...</p></div>;

  const scoreColor = p.score >= 80 ? "#5A9B93" : p.score >= 60 ? "#FFC46A" : "#e05555";

  return (
    <div className="flex flex-col gap-8 reveal pb-20">

      {/* ── Breadcrumb ── */}
      <div className="flex items-center gap-2 text-xs font-jakarta text-white/40">
        <Link href="/medico/dashboard" className="hover:text-white/70 transition-colors" style={{ textDecoration: "none", color: "inherit" }}>
          Painel Clínico
        </Link>
        <span>/</span>
        <span className="text-white/70">{p.name}</span>
      </div>

      {/* ═══════════════════════════════════════════
          PATIENT HEADER
          ═══════════════════════════════════════════ */}
      <div className="glass-card p-6 md:p-8">
        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start md:items-center">
          {/* Avatar + Score Ring */}
          <div className="relative flex-shrink-0">
            <svg width="88" height="88" viewBox="0 0 88 88" className="block">
              <circle cx="44" cy="44" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
              <circle
                cx="44" cy="44" r="40" fill="none" stroke={scoreColor} strokeWidth="4"
                strokeDasharray={`${(p.score / 100) * 251.3} 251.3`}
                strokeLinecap="round" transform="rotate(-90 44 44)"
                style={{ transition: "stroke-dasharray 0.8s ease", filter: `drop-shadow(0 0 6px ${scoreColor}40)` }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${p.color}30, ${p.color}10)`, border: `1px solid ${p.color}30` }}>
                <span className="font-playfair text-lg italic font-semibold" style={{ color: p.color }}>{p.initials}</span>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl md:text-3xl font-playfair font-light">{p.name}</h1>
              <span className="badge" style={{
                background: statusConfig[p.status]?.bg || statusConfig.good.bg,
                color: statusConfig[p.status]?.color || statusConfig.good.color,
                border: `1px solid ${(statusConfig[p.status]?.color || statusConfig.good.color)}25`,
              }}>
                {statusConfig[p.status]?.label || p.status}
              </span>
            </div>
            <p className="text-sm text-white/50 font-jakarta mb-3">
              {p.age} anos · {p.sex} · Membro desde {p.memberSince}
            </p>
            <div className="flex flex-wrap gap-2">
              {p.conditions.map((c) => (
                <span key={c} className="badge badge-teal text-[0.65rem]">{c}</span>
              ))}
              {p.allergies.length > 0 && p.allergies.map((a) => (
                <span key={a} className="badge badge-red text-[0.65rem]">⚠ Alergia: {a}</span>
              ))}
            </div>
          </div>

          {/* Score + Quick Actions */}
          <div className="flex items-center gap-6 flex-shrink-0">
            <div className="text-center">
              <p className="text-3xl font-playfair font-light" style={{ color: scoreColor }}>{p.score}</p>
              <p className="text-[0.65rem] text-white/40 uppercase tracking-wider font-jakarta font-semibold">Health Score</p>
            </div>
            <div className="flex flex-col gap-2">
              <Link href={`/medico/chart-assistant?patientId=${patientId}`} className="btn btn-accent text-xs px-4 py-2 gap-1.5 flex items-center justify-center">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                </svg>
                Iniciar Consulta
              </Link>
              <button className="btn btn-ghost text-xs px-4 py-2">Exportar PDF</button>
            </div>
          </div>
        </div>

        {/* Vitals Strip */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-4 mt-6 pt-6 border-t border-white/5">
          {Object.entries(p.vitals || {}).map(([key, val]) => {
            const labels: Record<string, string> = {
              weight: "Peso", height: "Altura", bmi: "IMC", bp: "PA", hr: "FC", temp: "Temp"
            };
            return (
              <div key={key} className="text-center">
                <p className="text-lg font-playfair font-light text-white/90">{val}</p>
                <p className="text-[0.6rem] text-white/35 uppercase tracking-widest font-jakarta font-semibold">{labels[key]}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════
          TAB NAVIGATION
          ═══════════════════════════════════════════ */}
      <div className="flex items-center gap-1 p-1 glass-card-static rounded-2xl w-fit">
        {([
          { key: "timeline" as const, label: "Timeline Clínica", icon: "📋" },
          { key: "exames" as const, label: "Exames Laboratoriais", icon: "🔬" },
          { key: "prescricoes" as const, label: "Prescrições Ativas", icon: "💊" },
        ]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-jakarta transition-all"
            style={{
              background: activeTab === tab.key ? "rgba(255,255,255,0.08)" : "transparent",
              color: activeTab === tab.key ? "white" : "rgba(255,255,255,0.45)",
              fontWeight: activeTab === tab.key ? 600 : 400,
            }}
          >
            <span className="text-sm">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ═══════════════════════════════════════════
          TAB: TIMELINE CLÍNICA
          ═══════════════════════════════════════════ */}
      {activeTab === "timeline" && (
        <div className="flex flex-col gap-5">
          {liveConsultations.length === 0 && (
            <div className="glass-card-static p-8 text-center">
              <p className="text-sm text-white/40 font-jakarta">Nenhuma consulta registrada</p>
              <Link href={`/medico/chart-assistant?patientId=${patientId}`} className="btn btn-accent inline-flex text-xs px-5 py-2 mt-4 gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                </svg>
                Iniciar Primeira Consulta
              </Link>
            </div>
          )}
          {liveConsultations.map((c, i) => (
            <div
              key={i}
              className="glass-card overflow-hidden"
              style={{ borderColor: i === 0 ? `${p.color}20` : undefined }}
            >
              {/* Consultation Header */}
              <button
                onClick={() => setExpandedConsult(expandedConsult === i ? -1 : i)}
                className="w-full flex items-center gap-4 p-5 md:p-6 text-left transition-all hover:bg-white/[0.02]"
                style={{ cursor: "pointer", background: "transparent", border: "none", color: "white" }}
              >
                {/* Timeline dot */}
                <div className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div className="w-3 h-3 rounded-full" style={{
                    background: i === 0 ? p.color : "rgba(255,255,255,0.15)",
                    boxShadow: i === 0 ? `0 0 8px ${p.color}50` : "none",
                  }} />
                  {i < liveConsultations.length - 1 && (
                    <div className="w-[1px] h-4 bg-white/10" />
                  )}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-sm font-semibold font-jakarta">{c.date}</span>
                    <span className="badge" style={{
                      background: c.type === "Online" ? "rgba(255,196,106,0.1)" : "rgba(90,155,147,0.1)",
                      color: c.type === "Online" ? "#FFC46A" : "#5A9B93",
                      border: `1px solid ${c.type === "Online" ? "#FFC46A" : "#5A9B93"}20`,
                    }}>
                      {c.type}
                    </span>
                    <span className="text-xs text-white/30 font-jakarta">{c.duration}</span>
                  </div>
                  <div className="flex gap-2">
                    {c.tags.map((t) => (
                      <span key={t} className="text-[0.6rem] text-white/30 font-jakarta uppercase tracking-wider">{t}</span>
                    ))}
                  </div>
                </div>

                <svg
                  className="w-4 h-4 text-white/30 transition-transform flex-shrink-0"
                  style={{ transform: expandedConsult === i ? "rotate(180deg)" : "rotate(0)" }}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {/* SOAP Note — Expanded */}
              {expandedConsult === i && (
                <div className="border-t border-white/5 p-5 md:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                  {[
                    { letter: "S", title: "Subjetivo", content: c.subjective, color: "#FFC46A" },
                    { letter: "O", title: "Objetivo", content: c.objective, color: "#FF8B45" },
                    { letter: "A", title: "Avaliação", content: c.assessment, color: "#5A9B93" },
                    { letter: "P", title: "Plano", content: c.plan, color: "#D0D5DD" },
                  ].map((soap) => (
                    <div key={soap.letter} className="flex gap-3">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-bold font-jakarta"
                        style={{ background: `${soap.color}12`, color: soap.color, border: `1px solid ${soap.color}25` }}
                      >
                        {soap.letter}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-white/40 uppercase tracking-widest font-jakarta font-semibold mb-1.5">{soap.title}</p>
                        <p className="text-sm text-white/70 font-jakarta leading-relaxed whitespace-pre-line">{soap.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ═══════════════════════════════════════════
          TAB: EXAMES LABORATORIAIS
          ═══════════════════════════════════════════ */}
      {activeTab === "exames" && (
        <div className="glass-card-static overflow-hidden rounded-2xl">
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="font-semibold text-white font-jakarta">Painel Laboratorial</h2>
            <span className="text-xs text-white/30 font-jakarta">Última atualização: {p.consultations[0]?.date}</span>
          </div>
          <div className="overflow-x-auto">
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                  {["Biomarcador", "Resultado", "Referência", "Tendência", "Status"].map((h) => (
                    <th key={h} style={{
                      padding: "0.75rem 1.25rem", textAlign: "left",
                      fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase",
                      letterSpacing: "0.08em", color: "rgba(255,255,255,0.3)",
                      fontFamily: "var(--font-jakarta), sans-serif", whiteSpace: "nowrap",
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.labResults.map((lab, i) => {
                  const st = statusConfig[lab.status];
                  return (
                    <tr key={lab.name} style={{
                      borderBottom: i < p.labResults.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                    }}>
                      <td style={{ padding: "0.85rem 1.25rem" }}>
                        <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "white", fontFamily: "var(--font-jakarta)" }}>{lab.name}</p>
                      </td>
                      <td style={{ padding: "0.85rem 1.25rem" }}>
                        <span style={{ fontSize: "1.1rem", fontWeight: 300, fontFamily: "var(--font-playfair)", color: st.color }}>
                          {lab.value}
                        </span>
                        {lab.unit && <span style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.3)", marginLeft: "0.3rem", fontFamily: "var(--font-jakarta)" }}>{lab.unit}</span>}
                      </td>
                      <td style={{ padding: "0.85rem 1.25rem" }}>
                        <span style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.4)", fontFamily: "var(--font-jakarta)" }}>{lab.ref}</span>
                      </td>
                      <td style={{ padding: "0.85rem 1.25rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                          <span style={{ fontSize: "0.9rem", color: trendColor(lab.trend, lab.status), fontWeight: 600 }}>
                            {trendIcon(lab.trend)}
                          </span>
                          <span style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.3)", fontFamily: "var(--font-jakarta)" }}>
                            de {lab.prevValue}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: "0.85rem 1.25rem" }}>
                        <span style={{
                          display: "inline-flex", alignItems: "center", gap: "0.3rem",
                          padding: "0.2rem 0.6rem", borderRadius: "100px",
                          fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase",
                          color: st.color, background: st.bg, border: `1px solid ${st.color}20`,
                          fontFamily: "var(--font-jakarta)",
                        }}>
                          <span style={{ width: 5, height: 5, borderRadius: "50%", background: st.color, display: "inline-block" }} />
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          TAB: PRESCRIÇÕES ATIVAS
          ═══════════════════════════════════════════ */}
      {activeTab === "prescricoes" && (
        <div className="flex flex-col gap-4">
          {p.prescriptions.map((rx, i) => (
            <div key={i} className="glass-card p-5 md:p-6 flex items-center gap-5">
              <div className="w-11 h-11 rounded-2xl bg-[#5A9B93]/10 border border-[#5A9B93]/20 flex items-center justify-center flex-shrink-0">
                <span className="text-lg">💊</span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <p className="text-base font-semibold text-white font-jakarta">{rx.name}</p>
                  <span className="badge badge-teal text-[0.6rem]">{rx.status}</span>
                </div>
                <p className="text-sm text-white/55 font-jakarta">
                  {rx.dose} · {rx.frequency}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs text-white/35 font-jakarta">Desde</p>
                <p className="text-sm text-white/60 font-jakarta font-semibold">{rx.since}</p>
              </div>
            </div>
          ))}

          {/* Add Prescription CTA */}
          <button className="glass-card-static p-5 flex items-center justify-center gap-2 text-white/30 hover:text-white/60 hover:border-white/15 transition-all cursor-pointer"
            style={{ border: "1px dashed rgba(255,255,255,0.1)", background: "transparent" }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span className="text-sm font-jakarta font-semibold">Adicionar Prescrição</span>
          </button>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          WEARABLE DATA + AI INSIGHT (always visible)
          ═══════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Wearable Card */}
        {p.wearable ? (
          <div className="glass-card p-6 md:p-7">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#1a1a2e] flex items-center justify-center">
                  <svg className="w-4.5 h-4.5 text-[#5A9B93]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white font-jakarta">{p.wearable.device}</p>
                  <p className="text-[0.65rem] text-white/35 font-jakarta">Sync: {p.wearable.lastSync}</p>
                </div>
              </div>
              <div className="w-2 h-2 rounded-full bg-[#5A9B93] shadow-[0_0_6px_rgba(90,155,147,0.7)]" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Sono", value: p.wearable.sleep.hours, sub: `Score: ${p.wearable.sleep.score}`, color: "#FFC46A" },
                { label: "Latência", value: p.wearable.sleep.latency, sub: "Adormecer", color: "#FF8B45" },
                { label: "HRV", value: `${p.wearable.hrv.avg} ms`, sub: `Tendência: ${trendIcon(p.wearable.hrv.trend)}`, color: "#5A9B93" },
                { label: "Readiness", value: `${p.wearable.readiness}`, sub: `${p.wearable.steps} passos`, color: "white" },
              ].map((m) => (
                <div key={m.label} className="text-center">
                  <p className="text-xl font-playfair font-light" style={{ color: m.color }}>{m.value}</p>
                  <p className="text-[0.65rem] text-white/35 uppercase tracking-wider font-jakarta font-semibold">{m.label}</p>
                  <p className="text-[0.6rem] text-white/25 font-jakarta mt-0.5">{m.sub}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="glass-card-static p-6 flex items-center justify-center">
            <p className="text-sm text-white/30 font-jakarta">Nenhum wearable conectado</p>
          </div>
        )}

        {/* AI Clinical Insight */}
        <div className="glass-card p-6 md:p-7 relative overflow-hidden"
          style={{ borderColor: "rgba(255,139,69,0.15)", background: "rgba(255,139,69,0.02)" }}>
          <div className="absolute top-0 right-0 w-28 h-2 bg-gradient-to-l from-[#FF8B45] to-transparent" />
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-[#FF8B45]/10 border border-[#FF8B45]/20 flex items-center justify-center">
              <svg className="w-4.5 h-4.5 text-[#FF8B45]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-white font-jakarta">Insight Clínico — Lente IA</p>
              <p className="text-[0.65rem] text-white/30 font-jakarta">Gerado com base no histórico completo</p>
            </div>
          </div>
          <p className="text-sm text-white/65 font-jakarta leading-relaxed">
            {p.id === "p001"
              ? "Com TSH normalizado e melhora da energia matinal, o próximo foco de otimização é a latência de sono de 28min (Oura Ring). A combinação de Magnésio L-Treonato + protocolo de restrição de luz azul deve reduzir para <15min em 2-3 semanas. Monitorar HRV como proxy de recuperação neural."
              : "HOMA-IR em 4.2 e triglicerídeos em 210 indicam síndrome metabólica em progressão. Prioridade: adesão ao protocolo alimentar low-carb com janela 16:8. Conectar wearable para monitorar glicemia pós-prandial via CGM. Considerar Metformina se sem melhora em 45 dias."
            }
          </p>
        </div>
      </div>

      {/* ── Contact Info Strip ── */}
      <div className="glass-card-static p-5 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
          </svg>
          <span className="text-sm text-white/50 font-jakarta">{p.phone}</span>
        </div>
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
          <span className="text-sm text-white/50 font-jakarta">{p.email}</span>
        </div>
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8.25v-1.5m0 1.5c-1.355 0-2.697.056-4.024.166C6.845 8.51 6 9.473 6 10.608v2.513m6-4.871c1.355 0 2.697.056 4.024.166C17.155 8.51 18 9.473 18 10.608v2.513M15 8.25v-1.5m-6 1.5v-1.5m12 9.75l-1.5.75a3.354 3.354 0 01-3 0 3.354 3.354 0 00-3 0 3.354 3.354 0 01-3 0 3.354 3.354 0 00-3 0 3.354 3.354 0 01-3 0L3 16.5m15-3.379a48.474 48.474 0 00-6-.371C9.287 13.125 6.526 13.313 3.75 13.879M21 12.75V8.25a2.25 2.25 0 00-2.25-2.25h-13.5A2.25 2.25 0 003 8.25v4.5" />
          </svg>
          <span className="text-sm text-white/50 font-jakarta">Nascimento: {p.dob}</span>
        </div>
      </div>
    </div>
  );
}
