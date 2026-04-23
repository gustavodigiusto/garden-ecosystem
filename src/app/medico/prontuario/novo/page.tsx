"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";

function PatientForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const checkinId = searchParams.get("checkinId");

  const [formData, setFormData] = useState<any>({
    name: "",
    birthdate: "",
    sex: "",
    objective: "",
    conditions: "",
    diet: "",
    meals: "",
    weight: "",
    height: "",
    sleep: "",
    energy: "",
    stress: 5,
    medications: "",
    concerns: ""
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (checkinId) {
      const stored = JSON.parse(localStorage.getItem("garden_pending_checkins") || "[]");
      const checkin = stored.find((c: any) => c.id === checkinId);
      
      if (checkin && checkin.data) {
        setFormData({ ...formData, ...checkin.data });
      }
    }
    setLoading(false);
  }, [checkinId]);

  const handleChange = (field: string, value: any) => {
    setFormData((prev: Record<string, any>) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    // Set checkin status to completed so it disappears from the pending list
    if (checkinId) {
      const stored = JSON.parse(localStorage.getItem("garden_pending_checkins") || "[]");
      const checkinIndex = stored.findIndex((c: any) => c.id === checkinId);
      if (checkinIndex !== -1) {
        stored[checkinIndex].status = "completed";
        localStorage.setItem("garden_pending_checkins", JSON.stringify(stored));
      }
    }

    // Create active patient record
    const activePatients = JSON.parse(localStorage.getItem("garden_active_patients") || "[]");
    
    // Generate initials
    const nameParts = (formData.name || "Paciente").split(" ");
    const initials = nameParts.length > 1 
      ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
      : nameParts[0].substring(0, 2).toUpperCase();

    // Calculate age (approximate)
    let age = 30; // default
    if (formData.birthdate) {
      const birth = new Date(formData.birthdate);
      const diff = Date.now() - birth.getTime();
      age = Math.abs(new Date(diff).getUTCFullYear() - 1970);
    }

    const newPatient = {
      id: crypto.randomUUID(),
      initials,
      name: formData.name || "Paciente Anônimo",
      age,
      score: 85, // Default good score for new patients
      lastVisit: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', ''),
      nextVisit: "Agendar",
      status: "ativo",
      condition: formData.objective || "Avaliação Inicial",
      alerts: 0,
      color: "#5A9B93",
    };

    activePatients.push(newPatient);
    localStorage.setItem("garden_active_patients", JSON.stringify(activePatients));

    // Redirect back to dashboard
    router.push("/medico/dashboard");
  };

  if (loading) return <div>Carregando...</div>;

  return (
    <div className="flex flex-col gap-8 reveal pb-20 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/medico/dashboard" className="text-white/50 hover:text-white transition-colors">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
        </Link>
        <div>
          <h1 className="text-3xl font-playfair font-light">
            {checkinId ? "Revisar " : "Novo "}<i className="text-[#FFC46A]">Paciente</i>
          </h1>
          <p className="text-sm text-white/50 font-jakarta mt-1">
            {checkinId ? "Dados importados do pré-checkin. Revise e confirme o cadastro." : "Preencha os dados do novo paciente."}
          </p>
        </div>
      </div>

      <div className="glass-card p-8 flex flex-col gap-6">
        <h2 className="text-xl font-playfair mb-2 border-b border-white/10 pb-4">Dados Pessoais</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="form-group">
            <label className="form-label">Nome Completo</label>
            <input type="text" className="form-input" value={formData.name || ""} onChange={e => handleChange("name", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Data de Nascimento</label>
            <input type="date" className="form-input" value={formData.birthdate || ""} onChange={e => handleChange("birthdate", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Sexo Biológico</label>
            <select className="form-select" value={formData.sex || ""} onChange={e => handleChange("sex", e.target.value)}>
              <option value="">Selecione</option>
              <option>Masculino</option>
              <option>Feminino</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Objetivo Principal</label>
            <input type="text" className="form-input" value={formData.objective || ""} onChange={e => handleChange("objective", e.target.value)} />
          </div>
        </div>

        <h2 className="text-xl font-playfair mt-4 mb-2 border-b border-white/10 pb-4">Saúde Corporal</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="form-group">
            <label className="form-label">Peso (kg)</label>
            <input type="number" className="form-input" value={formData.weight || ""} onChange={e => handleChange("weight", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Altura (cm)</label>
            <input type="number" className="form-input" value={formData.height || ""} onChange={e => handleChange("height", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Condições Diagnosticadas</label>
            <input type="text" className="form-input" value={formData.conditions || ""} onChange={e => handleChange("conditions", e.target.value)} />
          </div>
        </div>

        <h2 className="text-xl font-playfair mt-4 mb-2 border-b border-white/10 pb-4">Hábitos e Medicamentos</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="form-group md:col-span-2">
            <label className="form-label">Medicamentos e Suplementos</label>
            <textarea className="form-input resize-none" rows={2} value={formData.medications || ""} onChange={e => handleChange("medications", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Padrão Alimentar</label>
            <input type="text" className="form-input" value={formData.diet || ""} onChange={e => handleChange("diet", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Diário de Refeições</label>
            <input type="text" className="form-input" value={formData.meals || ""} onChange={e => handleChange("meals", e.target.value)} />
          </div>
          <div className="form-group md:col-span-2">
            <label className="form-label">Queixas Principais</label>
            <textarea className="form-input resize-none" rows={3} value={formData.concerns || ""} onChange={e => handleChange("concerns", e.target.value)} />
          </div>
        </div>

        <div className="flex justify-end mt-6 pt-6 border-t border-white/10 gap-4">
          <Link href="/medico/dashboard" className="btn btn-ghost px-6">Cancelar</Link>
          <button onClick={handleSave} className="btn btn-accent px-8">Confirmar Cadastro</button>
        </div>
      </div>
    </div>
  );
}

export default function NovoPacientePage() {
  return (
    <Suspense fallback={<div>Carregando interface...</div>}>
      <PatientForm />
    </Suspense>
  );
}
