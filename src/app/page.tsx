import Link from "next/link";

/**
 * A landing fala com quem os carrosséis trazem: a pessoa cansada,
 * invalidada pelo "seus exames estão normais", que já tentou sozinha.
 * O hero é a promessa congelada do negócio (state.json → business.promise).
 *
 * Os três pilares são a promessa decomposta: medir, ajustar, acompanhar.
 * Nenhuma promessa de resultado — CFM 2.336/2023.
 */
const pilares = [
  {
    title: "Medir",
    desc: "Sua rotina vira dado: sono, energia, alimentação, exames que você já tem. Saúde sai do achismo antes de qualquer decisão.",
    gradient: "from-[#5A9B93] to-[#2f5c53]",
    icon: "🧭",
  },
  {
    title: "Ajustar",
    desc: "Um plano de 30 dias por escrito, desenhado para caber na sua rotina real — não uma lista de proibições que depende de força de vontade.",
    gradient: "from-[#FFC46A] to-[#e6a235]",
    icon: "🌿",
  },
  {
    title: "Acompanhar",
    desc: "Revisões marcadas, canal para dúvidas e alguém olhando os seus dados com você. É a parte que faltava em todas as outras tentativas.",
    gradient: "from-[#FF8B45] to-[#f56613]",
    icon: "🤝",
  },
];

// Componente de servidor: o protótipo de abril usava um guard de
// `mounted` que fazia a landing renderizar VAZIA no servidor — o
// texto só existia após o JavaScript. Removido em 11/08/2026.
export default function Home() {
  return (
    <div className="flex flex-col flex-1 justify-between gap-16">
      {/* Hero */}
      <section className="flex flex-col justify-center flex-1 reveal mt-8 md:mt-20">
        <div className="flex items-center gap-2 mb-6">
          <span className="status-dot" style={{ background: "#5A9B93", boxShadow: "0 0 8px rgba(90,155,147,0.6)" }} />
          <span className="text-[#5A9B93] text-xs uppercase tracking-[0.2em] font-semibold font-jakarta">
            Medicina integrativa com método
          </span>
        </div>

        <h1 className="text-5xl md:text-7xl font-playfair font-light leading-[1.1] mb-8 max-w-4xl">
          <span className="block text-white drop-shadow-lg">Você já sabe o que fazer.</span>
          <span className="block mt-3">
            O que falta é alguém <span className="glass-word font-bold italic">acompanhando</span>
          </span>
        </h1>

        <p className="font-jakarta text-base md:text-lg text-white/70 max-w-xl mb-6 leading-relaxed font-light">
          Dormir melhor, se mover, comer de verdade — a informação nunca foi o
          problema. O que muda o resultado é ter alguém medindo, ajustando e
          acompanhando junto. É isso que o Dr. Gustavo Di Giusto constrói com
          cada paciente: avaliação, plano por escrito e acompanhamento de verdade.
        </p>

        <p className="font-jakarta text-sm text-white/40 max-w-xl mb-12 leading-relaxed">
          Atendimento online em todo o Brasil · presencial em São Paulo
        </p>

        <div className="flex items-center gap-6 flex-wrap">
          <Link href="/planos" className="btn btn-primary px-8 py-3.5 text-[0.95rem]">
            Ver formas de acompanhamento
          </Link>
          <Link href="/mapa" className="btn btn-ghost px-6 py-3.5 text-sm">
            Começar pelo mapa de estilo de vida →
          </Link>
        </div>
      </section>

      {/* Pilares: a promessa decomposta */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-8">
        {pilares.map((m, i) => (
          <div
            key={m.title}
            className="glass-card reveal relative overflow-hidden group"
            style={{ animationDelay: `${(i + 1) * 0.1}s` }}
          >
            <div className={`absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r ${m.gradient} transition-all group-hover:h-[3px]`} />

            <div className="flex items-center justify-between mb-6">
              <span className="text-white/25 font-playfair italic text-2xl">0{i + 1}</span>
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
