"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import Navbar from "@/components/Navbar";
import ChartAssistant from "@/components/ChartAssistant";
import { patientsDB, defaultPatient, type PatientRecord, type Consultation } from "@/lib/patientData";

function ChartAssistantStandaloneContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const patientId = searchParams.get("patientId");

  const [p, setP] = useState<PatientRecord | null>(null);

  useEffect(() => {
    if (!patientId) {
      setP(defaultPatient);
      return;
    }

    let found = patientsDB[patientId];
    if (!found && typeof window !== "undefined") {
      const activePatients = JSON.parse(localStorage.getItem("garden_active_patients") || "[]");
      const stored = activePatients.find((pt: any) => pt.id === patientId);
      if (stored) {
        // If it was already fully fleshed out before, just use it
        if (stored.consultations) {
          found = stored;
        } else {
          // Map newly onboarded basic format to full PatientRecord
          found = {
            ...defaultPatient,
            id: stored.id,
            name: stored.name,
            initials: stored.initials,
            age: stored.age || 30,
            score: stored.score || 85,
            status: stored.status || "ativo",
            color: stored.color || "#5A9B93",
            conditions: [stored.condition || "Geral"],
            memberSince: "Hoje",
            consultations: [],
            labResults: [],
            prescriptions: [],
            wearable: null,
            vitals: { weight: "--", height: "--", bmi: "--", bp: "--", hr: "--", temp: "--" }
          };
        }
      }
    }
    setP(found || defaultPatient);
  }, [patientId]);

  if (!p) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-white/50 font-jakarta">Carregando contexto do paciente...</p>
      </div>
    );
  }

  // Formatting context identical to what Prontuario used to pass
  const patientContext = {
    name: p.name, age: p.age, sex: p.sex,
    conditions: p.conditions, allergies: p.allergies,
    vitals: p.vitals,
    consultations: p.consultations.map((c: Consultation) => ({
      date: c.date, subjective: c.subjective, objective: c.objective,
      assessment: c.assessment, plan: c.plan,
    })),
    labResults: p.labResults.map(l => ({ name: l.name, value: l.value, unit: l.unit, status: l.status })),
    prescriptions: p.prescriptions.map(rx => ({ name: rx.name, dose: rx.dose, frequency: rx.frequency })),
  };

  const handleConsultationComplete = (newConsult: any) => {
    if (typeof window !== "undefined") {
      // Create updated patient record
      const updatedPatient = {
        ...p,
        consultations: [newConsult, ...p.consultations]
      };

      // Save to garden_active_patients so it persists everywhere
      const activePatients = JSON.parse(localStorage.getItem("garden_active_patients") || "[]");
      
      const existingIdx = activePatients.findIndex((pt: any) => pt.id === p.id);
      if (existingIdx !== -1) {
        activePatients[existingIdx] = updatedPatient;
      } else {
        activePatients.push(updatedPatient);
      }
      
      localStorage.setItem("garden_active_patients", JSON.stringify(activePatients));

      // Redirect back to prontuario
      router.push(`/medico/prontuario/${p.id}`);
    }
  };

  return (
    <div className="flex-1 w-full h-full relative flex flex-col reveal" style={{ minHeight: "calc(100vh - 12rem)" }}>
       <ChartAssistant
         patient={patientContext}
         isOpen={true}
         isStandalone={true}
         onClose={() => router.push(`/medico/prontuario/${p.id}`)}
         onConsultationComplete={handleConsultationComplete}
       />
    </div>
  );
}

export default function ChartAssistantStandalonePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><p>Carregando...</p></div>}>
      <ChartAssistantStandaloneContent />
    </Suspense>
  );
}
