"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function PatientDashboard() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Top Banner Context */}
      <div className="glass-card w-full flex items-center justify-between p-8 reveal relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#005F6A]/40 to-transparent blur-3xl -z-10 rounded-full translate-x-20 -translate-y-10" />
        <div>
          <div className="flex gap-2 items-center mb-2">
            <span className="status-dot" style={{ background: "#5A9B93", boxShadow: "0 0 8px rgba(90,155,147,0.6)" }} />
            <p className="text-sm font-jakarta text-[#5A9B93] tracking-widest uppercase font-semibold">Evolução Contínua</p>
          </div>
          <h1 className="text-3xl font-playfair font-light">Seu <i className="font-medium text-[#FFC46A]">Status Garden</i>.</h1>
        </div>
        <Link href="#" className="btn btn-primary text-sm px-6">Ver Relatório Completo</Link>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-12">
        
        {/* Card: Linha do Tempo / Próximo Passo */}
        <div className="glass-card p-8 reveal flex flex-col" style={{ animationDelay: '0.1s' }}>
          <h3 className="text-xl font-playfair italic mb-6">Próximo Passo Clínico</h3>
          
          <div className="flex flex-col gap-5 relative pl-5 border-l border-white/15">
            {/* Step 1 - Completed */}
            <div className="relative">
              <div className="absolute -left-[1.65rem] top-1 w-4 h-4 rounded-full bg-[#5A9B93] flex items-center justify-center">
                <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </div>
              <h4 className="text-white font-medium text-sm font-jakarta">Onboarding Metabólico</h4>
              <p className="text-xs text-white/40 mt-1 font-jakarta">Concluído em 12 Fev.</p>
            </div>
            
            {/* Step 2 - Current */}
            <div className="relative">
              <div className="absolute -left-[1.65rem] top-1 w-4 h-4 rounded-full bg-[#FF8B45] shadow-[0_0_10px_rgba(255,139,69,0.5)]" />
              <h4 className="text-white font-medium text-sm font-jakarta">Análise Laboratorial</h4>
              <p className="text-xs text-white/40 mt-1 font-jakarta">Carregue seus últimos exames para a IA Lente Gustavo processar antes da consulta.</p>
              <button className="mt-3 text-xs bg-white/8 hover:bg-white/15 border border-white/15 hover:border-white/25 px-4 py-1.5 rounded-lg flex items-center gap-2 transition-all font-jakarta font-semibold">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                Fazer Upload
              </button>
            </div>

            {/* Step 3 - Future */}
            <div className="relative opacity-35">
              <div className="absolute -left-[1.65rem] top-1 w-4 h-4 rounded-full bg-[#050a0f] border-2 border-white/20" />
              <h4 className="text-white font-medium text-sm font-jakarta">Consulta Presencial</h4>
              <p className="text-xs text-white/40 mt-1 font-jakarta">Aguardando avaliação.</p>
            </div>

            {/* Step 4 - Future */}
            <div className="relative opacity-20">
              <div className="absolute -left-[1.65rem] top-1 w-4 h-4 rounded-full bg-[#050a0f] border-2 border-white/15" />
              <h4 className="text-white font-medium text-sm font-jakarta">Plano Terapêutico</h4>
              <p className="text-xs text-white/40 mt-1 font-jakarta">Após a consulta.</p>
            </div>
          </div>
        </div>

        {/* AI Insights Card */}
        <div className="glass-card p-8 reveal relative overflow-hidden" style={{ animationDelay: '0.2s' }}>
          <div className="absolute top-0 right-0 w-32 h-2 bg-gradient-to-l from-[#FF8B45] to-transparent" />
          <div className="flex justify-between items-start mb-6">
            <h3 className="text-xl font-playfair italic">Lente Artificial</h3>
            <span className="badge badge-orange text-[0.6rem]">Insight IA</span>
          </div>
          
          <p className="text-sm text-white/70 font-light leading-relaxed mb-6 font-jakarta">
            Com base no seu último questionário comportamental de sono, notamos uma latência de 45m associada ao uso de telas. Aumentar a reserva de melatonina isolando a luz azul após certas 21h pode otimizar a sua recuperação neural e elevar o &quot;Score&quot; em 18%.
          </p>
          
          <Link href="/dashboard/educacao" className="font-semibold text-xs text-white/90 hover:text-white flex items-center gap-2 link-underline w-fit">
            Iniciar Módulo de Higiene do Sono
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
          </Link>
        </div>

        {/* Quick Stats Row */}
        <div className="glass-card p-6 reveal lg:col-span-2" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center gap-2 mb-5">
            <span className="status-dot" style={{ background: "#FFC46A", boxShadow: "0 0 6px rgba(255,196,106,0.5)" }} />
            <p className="text-xs text-[#FFC46A] uppercase tracking-widest font-semibold font-jakarta">Resumo Semanal</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[
              { label: "Health Score", value: "87", sub: "↑ 3 vs. semana anterior", color: "#FF8B45" },
              { label: "Sono Médio", value: "7.2h", sub: "Meta: 7-8h", color: "#FFC46A" },
              { label: "Streak Ativo", value: "7d", sub: "Recorde: 14 dias", color: "#5A9B93" },
              { label: "Módulos", value: "9/33", sub: "27% concluído", color: "white" },
            ].map((s) => (
              <div key={s.label} className="flex flex-col gap-1">
                <p className="text-3xl font-playfair font-light" style={{ color: s.color }}>{s.value}</p>
                <p className="text-xs font-semibold text-white/70 font-jakarta">{s.label}</p>
                <p className="text-xs text-white/30 font-jakarta">{s.sub}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
