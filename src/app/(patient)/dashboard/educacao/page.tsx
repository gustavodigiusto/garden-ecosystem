"use client";

import Link from "next/link";

const modules = [
  {
    id: 1,
    category: "SONO & RECUPERAÇÃO",
    title: "Higiene do Sono e Regulação do Cortisol",
    description: "Por que o sono é seu anabolizante mais poderoso. Aprenda a manipular luz, temperatura e cronobiologia.",
    duration: "42 min",
    lessons: 6,
    completed: 6,
    color: "#FFC46A",
    status: "done",
    badge: "Concluído",
    icon: "🌙",
  },
  {
    id: 2,
    category: "METABOLISMO",
    title: "Resistência Insulínica: o Assassino Silencioso",
    description: "Como carboidratos, glicemia e hiperinsulinismo afetam cada célula do seu corpo — e como revertê-los.",
    duration: "58 min",
    lessons: 8,
    completed: 3,
    color: "#FF8B45",
    status: "in_progress",
    badge: "Em Progresso",
    icon: "⚡",
  },
  {
    id: 3,
    category: "GENÔMICA",
    title: "Epigenética: Como Seu Estilo de Vida Liga e Desliga Genes",
    description: "Nutrigenômica, metilação do DNA e como suas escolhas diárias programam sua expressão genética.",
    duration: "64 min",
    lessons: 9,
    completed: 0,
    color: "#5A9B93",
    status: "locked",
    badge: "Próximo",
    icon: "🧬",
  },
  {
    id: 4,
    category: "LONGEVIDADE",
    title: "Telômeros e Autofagia: a Biologia da Longevidade",
    description: "Jejum intermitente, mTOR, AMPK e rapamicina — os mecanismos moleculares do envelhecimento controlável.",
    duration: "71 min",
    lessons: 10,
    completed: 0,
    color: "#5A9B93",
    status: "locked",
    badge: "Bloqueado",
    icon: "⏳",
  },
];

const xpRanks = [
  { label: "Iniciante", xp: 0, color: "#888" },
  { label: "Explorador", xp: 200, color: "#5A9B93" },
  { label: "Otimizador", xp: 600, color: "#FFC46A" },
  { label: "Biohacker", xp: 1200, color: "#FF8B45" },
  { label: "Mestre Garden", xp: 2500, color: "#fff" },
];

export default function EducacaoPage() {
  const userXP = 360;
  const currentRank = xpRanks[1];
  const nextRank = xpRanks[2];
  const progressToNext = Math.round(((userXP - currentRank.xp) / (nextRank.xp - currentRank.xp)) * 100);

  return (
    <div className="flex flex-col gap-10 reveal">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="status-dot" style={{ background: "#FFC46A", boxShadow: "0 0 6px rgba(255,196,106,0.6)" }} />
          <span className="text-[#FFC46A] text-xs uppercase tracking-widest font-semibold font-jakarta">
            Hub de Educação Continuada
          </span>
        </div>
        <h1 className="text-4xl font-playfair font-light mb-2">
          Sua <i>Jornada</i> de Aprendizado
        </h1>
        <p className="text-white/50 text-sm font-jakarta max-w-xl">
          Módulos científicos desenvolvidos pelo Dr. Gustavo. Cada aula concluída eleva sua compreensão biológica e desbloqueia insights personalizados.
        </p>
      </div>

      {/* XP / Rank Widget */}
      <div className="glass-card p-6 md:p-8">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-10">
          {/* Rank Badge */}
          <div className="flex items-center gap-4 flex-shrink-0">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl"
              style={{ background: `${currentRank.color}15`, border: `1px solid ${currentRank.color}30` }}
            >
              🧪
            </div>
            <div>
              <p className="text-xs text-white/40 uppercase tracking-widest font-jakarta font-semibold mb-1">Seu Rank</p>
              <p className="text-2xl font-playfair italic" style={{ color: currentRank.color }}>{currentRank.label}</p>
            </div>
          </div>

          <div className="flex-1 w-full">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-white/40 font-jakarta font-semibold">
                {userXP} XP · Próximo: <span style={{ color: nextRank.color }}>{nextRank.label}</span>
              </span>
              <span className="text-xs text-white/40 font-jakarta">{progressToNext}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressToNext}%`, background: `linear-gradient(90deg, ${currentRank.color}, ${nextRank.color})` }} />
            </div>
            <div className="flex justify-between mt-2">
              {xpRanks.map((r) => (
                <div key={r.label} className="flex flex-col items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: userXP >= r.xp ? r.color : "rgba(255,255,255,0.12)" }} />
                  <span className="text-[0.6rem] text-white/30 font-jakarta hidden sm:block">{r.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-6 flex-shrink-0 text-center">
            <div>
              <p className="text-2xl font-playfair font-light text-[#5A9B93]">1</p>
              <p className="text-xs text-white/40 font-jakarta uppercase tracking-wider">Concluído</p>
            </div>
            <div>
              <p className="text-2xl font-playfair font-light text-[#FF8B45]">9</p>
              <p className="text-xs text-white/40 font-jakarta uppercase tracking-wider">Aulas Feitas</p>
            </div>
            <div>
              <p className="text-2xl font-playfair font-light text-white/60">360</p>
              <p className="text-xs text-white/40 font-jakarta uppercase tracking-wider">XP Total</p>
            </div>
          </div>
        </div>
      </div>

      {/* Módulos */}
      <div className="grid grid-cols-1 gap-5">
        {modules.map((mod, i) => {
          const pct = mod.lessons > 0 ? Math.round((mod.completed / mod.lessons) * 100) : 0;
          const isLocked = mod.status === "locked";

          return (
            <div
              key={mod.id}
              className="glass-card p-6 md:p-8 flex flex-col md:flex-row gap-6 group"
              style={{
                opacity: isLocked ? 0.6 : 1,
                cursor: isLocked ? "default" : "pointer",
                animationDelay: `${i * 0.1}s`,
              }}
            >
              {/* Icon + Number */}
              <div className="flex md:flex-col items-center md:items-center gap-4 md:gap-2 flex-shrink-0">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
                  style={{
                    background: `${mod.color}12`,
                    border: `1px solid ${mod.color}25`,
                  }}
                >
                  <span>{mod.icon}</span>
                </div>
                <span className="text-4xl font-playfair font-light opacity-15 md:mt-2">0{mod.id}</span>
              </div>

              {/* Content */}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-[0.65rem] font-bold uppercase tracking-widest font-jakarta" style={{ color: mod.color }}>
                    {mod.category}
                  </span>
                  <span
                    className="badge"
                    style={{
                      background: `${mod.color}15`,
                      color: mod.color,
                      border: `1px solid ${mod.color}25`,
                    }}
                  >
                    {mod.badge}
                  </span>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2 font-jakarta group-hover:text-[#FFC46A] transition-colors">
                  {mod.title}
                </h3>
                <p className="text-sm text-white/50 font-jakarta leading-relaxed mb-4">{mod.description}</p>

                <div className="flex items-center gap-4 text-xs text-white/30 font-jakarta">
                  <span>🎬 {mod.lessons} aulas</span>
                  <span>⏱ {mod.duration}</span>
                  <span>✓ {mod.completed}/{mod.lessons} concluídas</span>
                </div>

                {mod.status !== "locked" && (
                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex-1 progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${mod.color}99, ${mod.color})` }}
                      />
                    </div>
                    <span className="text-xs font-bold font-jakarta" style={{ color: mod.color }}>{pct}%</span>
                  </div>
                )}
              </div>

              {/* CTA */}
              <div className="flex md:flex-col items-center justify-end md:justify-center gap-3 flex-shrink-0">
                {!isLocked ? (
                  <button
                    className="btn"
                    style={{
                      background: mod.status === "done" ? "rgba(255,255,255,0.06)" : `${mod.color}`,
                      color: mod.status === "done" ? "rgba(255,255,255,0.6)" : "#050a0f",
                      border: mod.status === "done" ? "1px solid rgba(255,255,255,0.12)" : "none",
                      padding: "0.6rem 1.4rem",
                      fontWeight: 700,
                    }}
                  >
                    {mod.status === "done" ? "Revisar" : "Continuar →"}
                  </button>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-white/30 font-jakarta">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    Bloqueado
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Daily Tip Box */}
      <div
        className="glass-card p-6 md:p-8 flex items-start gap-5"
        style={{ borderColor: "rgba(90,155,147,0.2)", background: "rgba(90,155,147,0.04)" }}
      >
        <div className="w-10 h-10 rounded-xl bg-[#5A9B93]/15 border border-[#5A9B93]/25 flex items-center justify-center text-lg flex-shrink-0 mt-0.5">
          💡
        </div>
        <div>
          <p className="text-xs text-[#5A9B93] uppercase tracking-widest font-bold font-jakarta mb-2">Insight do Dia · Lente IA</p>
          <p className="text-white/70 font-jakarta text-sm leading-relaxed">
            Com base no seu progresso no módulo de Resistência Insulínica, você consumiu conteúdo sobre pico glicêmico. Considere experimentar o protocolo de <strong className="text-white">caminhada pós-prandial de 10 minutos</strong> — reduz a glicemia pós-refeição em até 22% segundo estudo no <em>Sports Medicine</em> (2022).
          </p>
        </div>
      </div>
    </div>
  );
}
