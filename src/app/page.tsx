"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const modules = [
  {
    title: "Autoconhecimento",
    desc: "Mapeamos a sua realidade biológica para que você entenda como o seu corpo funciona.",
    gradient: "from-[#FF8B45] to-[#f56613]",
    dots: 3,
    icon: "🧬",
  },
  {
    title: "Estilo de Vida",
    desc: "Ajustes em como você dorme, se move e se alimenta são a verdadeira terapêutica.",
    gradient: "from-[#FFC46A] to-[#e6a235]",
    dots: 2,
    icon: "🌿",
  },
  {
    title: "Otimização Diária",
    desc: "Garantimos energia e clareza mental necessárias para vencer seus desafios.",
    gradient: "from-[#5A9B93] to-[#2f5c53]",
    dots: 1,
    icon: "⚡",
  },
];

export default function Home() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="flex flex-col flex-1 justify-between gap-16">
      {/* Hero Section */}
      <section className="flex flex-col justify-center flex-1 reveal mt-8 md:mt-20">
        <div className="flex items-center gap-2 mb-6">
          <span className="status-dot" style={{ background: "#5A9B93", boxShadow: "0 0 8px rgba(90,155,147,0.6)" }} />
          <span className="text-[#5A9B93] text-xs uppercase tracking-[0.2em] font-semibold font-jakarta">
            Medicina de Precisão Preventiva
          </span>
        </div>

        <h1 className="text-7xl md:text-[8rem] font-playfair font-light leading-[1.05] mb-8">
          <span className="italic block text-white drop-shadow-lg">Otimize sua</span>
          <span className="glass-word font-bold block pb-2">biologia</span>
        </h1>
        
        <p className="font-jakarta text-base md:text-lg text-white/70 max-w-xl mb-24 leading-relaxed font-light">
          Plataforma de saúde preventiva por Dr. Gustavo Di Giusto. 
          Partimos do princípio do autoconhecimento profundo e 
          ajustes de estilo de vida para atingir o seu melhor estado 
          de performance.
        </p>
        
        <div className="flex items-center gap-6">
          <Link href="/onboarding" className="btn btn-primary px-8 py-3.5 text-[0.95rem]">
            Iniciar Experiência
          </Link>
          <Link href="/visao-e-missao" className="btn btn-ghost px-6 py-3.5 text-sm">
            Conheça a Garden →
          </Link>
        </div>
      </section>

      {/* Modules Section */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-8">
        {modules.map((m, i) => (
          <div
            key={m.title}
            className="glass-card reveal relative overflow-hidden group"
            style={{ animationDelay: `${(i + 1) * 0.1}s` }}
          >
            <div className={`absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r ${m.gradient} transition-all group-hover:h-[3px]`} />
            
            <div className="flex items-center justify-between mb-6">
              <div className="flex gap-1 opacity-70">
                {Array.from({ length: m.dots }).map((_, j) => (
                  <span key={j} className="status-dot" />
                ))}
              </div>
              <span className="text-xl opacity-60">{m.icon}</span>
            </div>
            
            <h3 className="text-xl mb-3 font-playfair italic font-medium group-hover:text-[#FFC46A] transition-colors">
              {m.title}
            </h3>
            <p className="text-white/55 text-[0.9rem] leading-relaxed font-jakarta font-light pr-2">
              {m.desc}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
