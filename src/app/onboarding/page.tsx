"use client";

import { useState } from "react";
import Link from "next/link";

/* ────────────────────────────────────────────
   Tipos e configuração dos Steps do Formulário
   ──────────────────────────────────────────── */
const TOTAL_STEPS = 5;

const sleep_options = [
  "Menos de 5 horas",
  "Entre 5 e 6 horas",
  "Entre 6 e 7 horas",
  "7 a 8 horas",
  "Mais de 8 horas",
];

const energy_options = [
  { label: "Ótima", desc: "Energia constante e disposição ao longo do dia" },
  { label: "Boa", desc: "Momentos de cansaço mas geralmente produtivo" },
  { label: "Regular", desc: "Oscila bastante, precisa de cafeína ou estimulantes" },
  { label: "Baixa", desc: "Cansaço crônico e dificuldade para completar tarefas" },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState<Record<string, string | number>>({});
  const [submitted, setSubmitted] = useState(false);

  const progress = Math.round(((step - 1) / TOTAL_STEPS) * 100);

  const handleSelect = (key: string, value: string | number) => {
    setSelected((prev) => ({ ...prev, [key]: value }));
  };

  const goNext = () => {
    if (step < TOTAL_STEPS) setStep((s) => s + 1);
    else {
      // Create a checkin record
      const checkin = {
        id: "chk_" + Date.now(),
        date: new Date().toISOString(),
        status: "pending",
        patientName: selected.name || "Paciente Anônimo",
        data: selected
      };
      
      const pendingCheckins = JSON.parse(localStorage.getItem("garden_pending_checkins") || "[]");
      pendingCheckins.push(checkin);
      localStorage.setItem("garden_pending_checkins", JSON.stringify(pendingCheckins));

      setSubmitted(true);
    }
  };

  const goBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  /* ── Step Indicadores ── */
  const StepIndicator = () => (
    <div className="flex items-center gap-2 mb-8">
      {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              i + 1 < step
                ? "bg-[#5A9B93] text-white shadow-[0_0_8px_rgba(90,155,147,0.5)]"
                : i + 1 === step
                ? "bg-white text-[#050a0f] scale-110"
                : "bg-white/10 text-white/30"
            }`}
          >
            {i + 1 < step ? (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            ) : (
              i + 1
            )}
          </div>
          {i < TOTAL_STEPS - 1 && (
            <div className={`w-8 h-[2px] rounded transition-all duration-500 ${i + 1 < step ? "bg-[#5A9B93]" : "bg-white/10"}`} />
          )}
        </div>
      ))}
    </div>
  );

  /* ── Submitted ── */
  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-20 reveal text-center">
        <div className="w-20 h-20 rounded-full bg-[#5A9B93]/15 border border-[#5A9B93]/30 flex items-center justify-center mb-6">
          <svg className="w-9 h-9 text-[#5A9B93]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-3xl font-playfair font-light mb-3">Check-in <i>Concluído</i></h2>
        <p className="text-white/50 max-w-md font-jakarta text-sm leading-relaxed mb-8">
          Suas respostas foram processadas. A Lente Gustavo já está analisando seu perfil biológico para otimizar a consulta.
        </p>
        <div className="glass-card p-5 flex items-center gap-4 max-w-sm w-full text-left mb-6">
          <div className="w-10 h-10 rounded-full bg-[#FF8B45]/10 border border-[#FF8B45]/20 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-[#FF8B45]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Próximo: Envio de Exames</p>
            <p className="text-xs text-white/40 font-jakarta mt-0.5">Faça o upload dos exames laboratoriais antes da consulta.</p>
          </div>
        </div>
        <Link href="/dashboard" className="btn btn-primary px-8">Ver meu Hub de Saúde</Link>
      </div>
    );
  }

  return (
    <div className="reveal max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <span className="status-dot" style={{ background: "#5A9B93", boxShadow: "0 0 6px rgba(90,155,147,0.7)" }} />
          <span className="text-[#5A9B93] text-xs uppercase tracking-widest font-semibold font-jakarta">
            Pré-Consulta · Formulário Metabólico
          </span>
        </div>
        <h1 className="text-4xl font-playfair font-light mb-2">
          Vamos entender a sua <i className="text-[#FFC46A]">biologia.</i>
        </h1>
        <p className="text-white/50 text-sm font-jakarta">
          Etapa {step} de {TOTAL_STEPS} · Suas respostas orientam o plano personalizado do Dr. Gustavo.
        </p>
      </div>

      {/* Progress */}
      <div className="progress-track mb-8">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      {/* Step Indicators */}
      <StepIndicator />

      {/* Form Card */}
      <div className="glass-card p-8 md:p-10">
        
        {/* ── Step 1: Dados Pessoais ── */}
        {step === 1 && (
          <div key="step1" className="flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-playfair italic mb-1">Sobre você</h2>
              <p className="text-sm text-white/40 font-jakarta">Informações básicas para personalizar seu perfil clínico.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="form-group">
                <label className="form-label">Nome completo</label>
                <input type="text" className="form-input" placeholder="Seu nome" value={selected.name || ""} onChange={(e) => handleSelect("name", e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Data de Nascimento</label>
                <input type="date" className="form-input" value={selected.birthdate || ""} onChange={(e) => handleSelect("birthdate", e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Sexo biológico</label>
                <select className="form-select" value={selected.sex || ""} onChange={(e) => handleSelect("sex", e.target.value)}>
                  <option value="">Selecione</option>
                  <option>Masculino</option>
                  <option>Feminino</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Principal objetivo</label>
                <select className="form-select" value={selected.objective || ""} onChange={(e) => handleSelect("objective", e.target.value)}>
                  <option value="">Selecione</option>
                  <option>Longevidade e prevenção</option>
                  <option>Performance e energia</option>
                  <option>Tratamento de condição específica</option>
                  <option>Perda de peso / composição corporal</option>
                  <option>Saúde hormonal</option>
                  <option>Saúde mental e cognição</option>
                </select>
              </div>
              <div className="form-group md:col-span-2">
                <label className="form-label">Você possui alguma condição diagnosticada?</label>
                <input type="text" className="form-input" placeholder="Ex: Hipotireoidismo, Resistência Insulínica, Diabetes... (deixe em branco se não tiver)" value={selected.conditions || ""} onChange={(e) => handleSelect("conditions", e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* ── Step 2: Sono e Energia ── */}
        {step === 2 && (
          <div key="step2" className="flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-playfair italic mb-1">Sono & Energia</h2>
              <p className="text-sm text-white/40 font-jakarta">O sono é a base da regulação hormonal e metabólica.</p>
            </div>

            <div className="form-group">
              <label className="form-label">Quantas horas você dorme por noite em média?</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-1">
                {sleep_options.map((opt) => (
                  <div
                    key={opt}
                    className={`radio-card ${selected.sleep === opt ? "selected" : ""}`}
                    onClick={() => handleSelect("sleep", opt)}
                  >
                    <div className="radio-circle" />
                    <span className="text-sm font-jakarta text-white/80">{opt}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Como você classifica sua energia ao longo do dia?</label>
              <div className="flex flex-col gap-2 mt-1">
                {energy_options.map((opt) => (
                  <div
                    key={opt.label}
                    className={`radio-card ${selected.energy === opt.label ? "selected" : ""}`}
                    onClick={() => handleSelect("energy", opt.label)}
                  >
                    <div className="radio-circle" />
                    <div>
                      <p className="text-sm font-semibold text-white font-jakarta">{opt.label}</p>
                      <p className="text-xs text-white/40 font-jakarta">{opt.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Você acorda descansado? <span className="ml-2 text-[#FFC46A]">{selected.rest_score ?? 5}/10</span></label>
              <input
                type="range"
                min={1} max={10}
                value={selected.rest_score ?? 5}
                onChange={(e) => handleSelect("rest_score", Number(e.target.value))}
                className="form-range mt-2"
              />
              <div className="flex justify-between text-xs text-white/30 font-jakarta mt-1">
                <span>Raramente</span><span>Sempre</span>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 3: Alimentação e Corpo ── */}
        {step === 3 && (
          <div key="step3" className="flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-playfair italic mb-1">Alimentação & Corpo</h2>
              <p className="text-sm text-white/40 font-jakarta">Entender seus hábitos alimentares é essencial para a terapêutica individualizada.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="form-group">
                <label className="form-label">Padrão alimentar predominante</label>
                <select className="form-select" value={selected.diet || ""} onChange={(e) => handleSelect("diet", e.target.value)}>
                  <option value="">Selecione</option>
                  <option>Onívoro (come de tudo)</option>
                  <option>Low-Carb / Cetogênico</option>
                  <option>Vegetariano</option>
                  <option>Vegano</option>
                  <option>Mediterrâneo</option>
                  <option>Sem restrições definidas</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Quantas refeições por dia?</label>
                <select className="form-select" value={selected.meals || ""} onChange={(e) => handleSelect("meals", e.target.value)}>
                  <option value="">Selecione</option>
                  <option>1 a 2 refeições</option>
                  <option>3 refeições</option>
                  <option>4 a 5 refeições</option>
                  <option>Jejum intermitente</option>
                  <option>Sem horário definido</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Peso atual (kg)</label>
                <input type="number" className="form-input" placeholder="Ex: 75" value={selected.weight || ""} onChange={(e) => handleSelect("weight", e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Altura (cm)</label>
                <input type="number" className="form-input" placeholder="Ex: 175" value={selected.height || ""} onChange={(e) => handleSelect("height", e.target.value)} />
              </div>
              <div className="form-group md:col-span-2">
                <label className="form-label">Você consome bebidas alcoólicas com que frequência?</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-1">
                  {["Não consumo", "Raramente", "Fins de semana", "Diariamente"].map((opt) => (
                    <div
                      key={opt}
                      className={`radio-card justify-center text-center ${selected.alcohol === opt ? "selected" : ""}`}
                      onClick={() => handleSelect("alcohol", opt)}
                    >
                      <div className="radio-circle" />
                      <span className="text-sm font-jakarta text-white/80">{opt}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 4: Movimento e Estresse ── */}
        {step === 4 && (
          <div key="step4" className="flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-playfair italic mb-1">Movimento & Estresse</h2>
              <p className="text-sm text-white/40 font-jakarta">O eixo físico e mental define a capacidade adaptativa da sua fisiologia.</p>
            </div>

            <div className="form-group">
              <label className="form-label">Com que frequência você se exercita?</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-1">
                {["Nunca", "1-2x/semana", "3-4x/semana", "5x ou mais", "Todos os dias", "Varia muito"].map((opt) => (
                  <div
                    key={opt}
                    className={`radio-card ${selected.exercise === opt ? "selected" : ""}`}
                    onClick={() => handleSelect("exercise", opt)}
                  >
                    <div className="radio-circle" />
                    <span className="text-sm font-jakarta text-white/80">{opt}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Nível de estresse percebido (média dos últimos 3 meses) <span className="ml-2 text-[#FF8B45]">{selected.stress ?? 5}/10</span></label>
              <input
                type="range"
                min={1} max={10}
                value={selected.stress ?? 5}
                onChange={(e) => handleSelect("stress", Number(e.target.value))}
                className="form-range mt-2"
              />
              <div className="flex justify-between text-xs text-white/30 font-jakarta mt-1">
                <span>Muito baixo</span><span>Extremamente alto</span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Como você gerencia o estresse? (selecione todos que se aplicam)</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-1">
                {["Meditação", "Exercício", "Terapia", "Religiosidade", "Natureza", "Hobbies", "Nenhum método específico"].map((opt) => (
                  <div
                    key={opt}
                    className={`radio-card cursor-pointer ${(selected.stress_mgmt as string || "").includes(opt) ? "selected" : ""}`}
                    onClick={() => {
                      const prev = (selected.stress_mgmt as string || "").split(",").filter(Boolean);
                      const updated = prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt];
                      handleSelect("stress_mgmt", updated.join(","));
                    }}
                  >
                    <div className="radio-circle" />
                    <span className="text-sm font-jakarta text-white/80">{opt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Step 5: Histórico e Medicamentos ── */}
        {step === 5 && (
          <div key="step5" className="flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-playfair italic mb-1">Histórico &  Medicamentos</h2>
              <p className="text-sm text-white/40 font-jakarta">Informações complementares para o dossiê clínico completo.</p>
            </div>

            <div className="form-group">
              <label className="form-label">Você toma algum medicamento ou suplemento regularmente?</label>
              <textarea
                rows={3}
                className="form-input resize-none"
                placeholder="Ex: Levotiroxina 50mcg, Vitamina D 5000 UI, Ômega-3..."
                value={selected.medications || ""} onChange={(e) => handleSelect("medications", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Você tem histórico familiar de doenças relevantes?</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-1">
                {["Doenças cardíacas", "Diabetes", "Câncer", "Doenças autoimunes", "Problemas neurológicos", "Nenhum relevante"].map((opt) => (
                  <div
                    key={opt}
                    className={`radio-card ${(selected.family_history as string || "").includes(opt) ? "selected" : ""}`}
                    onClick={() => {
                      const prev = (selected.family_history as string || "").split(",").filter(Boolean);
                      const updated = prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt];
                      handleSelect("family_history", updated.join(","));
                    }}
                  >
                    <div className="radio-circle" />
                    <span className="text-sm font-jakarta text-white/80">{opt}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Há algo específico que você gostaria de abordar com o Dr. Gustavo?</label>
              <textarea
                rows={3}
                className="form-input resize-none"
                placeholder="Descreva uma queixa principal, dúvida ou objetivo específico para esta consulta..."
                value={selected.concerns || ""} onChange={(e) => handleSelect("concerns", e.target.value)}
              />
            </div>

            <div className="divider" />

            <div className="flex items-start gap-3">
              <input type="checkbox" id="consent" className="mt-0.5 w-4 h-4 accent-[#5A9B93] cursor-pointer" checked={!!selected.consent} onChange={(e) => handleSelect("consent", e.target.checked ? "yes" : "")} />
              <label htmlFor="consent" className="text-xs text-white/50 font-jakarta leading-relaxed cursor-pointer">
                Declaro que as informações prestadas são verdadeiras e autorizo o uso dos dados para fins clínicos em conformidade com a LGPD e as diretrizes de sigilo médico.
              </label>
            </div>
          </div>
        )}

        {/* Navigation Actions */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/8">
          <button
            onClick={goBack}
            className={`btn btn-ghost px-6 ${step === 1 ? "opacity-0 pointer-events-none" : ""}`}
          >
            ← Anterior
          </button>

          <div className="flex items-center gap-2 text-xs text-white/30 font-jakarta">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-all ${i + 1 === step ? "bg-white w-4" : i + 1 < step ? "bg-[#5A9B93]" : "bg-white/20"}`}
              />
            ))}
          </div>

          <button onClick={goNext} className="btn btn-accent px-8">
            {step === TOTAL_STEPS ? "Enviar Check-in ✓" : "Continuar →"}
          </button>
        </div>
      </div>
    </div>
  );
}
