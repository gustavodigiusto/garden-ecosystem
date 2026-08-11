import React from "react";
import Link from "next/link";

/**
 * Reescrita em 11/08/2026 na voz do posicionamento congelado
 * (state.json → business.positioning): a autoridade oncológica é o
 * gancho, o acompanhamento é o produto. Sem promessa de resultado.
 */
export default function VisaoMissao() {
  return (
    <div className="reveal flex flex-col gap-20 pb-20">
      {/* 1. Hero */}
      <section className="relative py-12">
        <div className="max-w-4xl">
          <div className="flex items-center gap-2 mb-6">
            <span className="status-dot" style={{ background: "#FF8B45", boxShadow: "0 0 8px rgba(255,139,69,0.5)" }} />
            <span className="text-[#FF8B45] text-xs uppercase tracking-[0.2em] font-bold font-jakarta">A GARDEN</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-playfair font-light leading-tight mb-8">
            Quem vê onde a doença chega ao limite — e ensina a <i className="text-[#FFC46A]">nunca chegar lá</i>.
          </h1>
          <p className="text-xl md:text-2xl text-white/70 font-jakarta leading-relaxed max-w-2xl">
            A Garden nasceu dentro da oncologia. Quem passa os dias onde a doença
            já venceu aprende uma coisa que a medicina de consultório rápido não
            ensina: o corpo avisa anos antes — no sono, na energia, na rotina.
            A Garden existe para <strong className="text-white font-semibold">ler esses
            avisos com método</strong> e transformá-los em acompanhamento de verdade.
          </p>
        </div>
      </section>

      {/* 2. Visão e Missão */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="glass-card p-10 flex flex-col gap-4">
          <h2 className="text-3xl font-playfair italic text-[#5A9B93]">Nossa Visão</h2>
          <p className="text-white/40 text-sm uppercase tracking-widest font-bold">Um mundo onde ninguém descobre estar doente por acaso.</p>
          <div className="divider opacity-20 my-2" />
          <p className="text-lg text-white/80 font-jakarta leading-relaxed">
            Acreditamos numa medicina que sai do modo reativo — a que espera o
            exame alterado, o susto, o alarme — e passa a acompanhar a pessoa ao
            longo do tempo. Não o check-up anual que flagra o problema pronto,
            mas um processo contínuo em que os seus dados de vida real orientam
            as decisões antes que virem diagnóstico.
          </p>
        </div>
        <div className="glass-card p-10 flex flex-col gap-4">
          <h2 className="text-3xl font-playfair italic text-[#FFC46A]">Nossa Missão</h2>
          <p className="text-white/40 text-sm uppercase tracking-widest font-bold">Acompanhar de verdade — medindo e ajustando junto.</p>
          <div className="divider opacity-20 my-2" />
          <p className="text-lg text-white/80 font-jakarta leading-relaxed">
            Você já sabe o que fazer: dormir melhor, se mover, comer de verdade.
            A informação nunca foi o problema — o problema é atravessar isso
            sozinho. Nossa missão é ser a estrutura que faltava: avaliação
            criteriosa, plano por escrito que cabe na sua rotina, revisões
            marcadas e alguém olhando os seus dados com você.
          </p>
        </div>
      </section>

      {/* 3. O Fundador */}
      <section className="glass-card p-8 md:p-12 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-[#5A9B93]/5 to-transparent pointer-events-none" />
        <div className="max-w-4xl relative z-10">
          <h2 className="text-4xl font-playfair mb-8">Dr. Gustavo Di Giusto</h2>
          <p className="text-white/50 text-sm uppercase tracking-tighter font-jakarta mb-10 italic">CRM SP 215157 · Da oncologia à medicina de estilo de vida.</p>

          <div className="flex flex-col gap-8 text-white/80 font-jakarta leading-relaxed text-lg">
            <p>
              Portador do <strong className="text-white">Título de Especialista em Clínica Médica pela SBCM</strong> e
              do <strong className="text-white">Título de Especialista em Oncologia Clínica pela SBOC</strong>, o
              Dr. Gustavo atua na linha de frente de uma das áreas mais desafiadoras da medicina.
            </p>

            <div className="bg-white/5 border-l-2 border-[#FF8B45] p-6 italic text-white/70">
              &ldquo;A vivência diária com a complexidade do câncer ensina uma lição que
              nenhum livro ensina: o corpo emite sinais silenciosos anos antes de
              qualquer diagnóstico. A medicina convencional foi treinada para
              esperar o alarme. Eu escolhi trabalhar com os sussurros.&rdquo;
            </div>

            <p>
              Como <strong className="text-white">Pesquisador do Centro de Multiômicas do Hospital Albert Einstein</strong>,
              investiga como a integração de dados pode antecipar desfechos em saúde.
              A formação internacional pelo <strong className="text-white">Andrew Weil Center (EUA)</strong> e
              a <strong className="text-white">certificação pela ABMFI em Medicina Funcional Integrativa</strong> fazem
              a ponte entre o rigor da ciência e a vida real de cada paciente.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Como funciona o acompanhamento */}
      <section>
        <h2 className="text-4xl font-playfair mb-12 text-center md:text-left">Como funciona</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              num: "01",
              title: "Avaliação",
              content: "Um encontro de 60 minutos para mapear como você vive — sono, energia, alimentação, rotina — e ler os exames que você já tem. Sai com um plano de 30 dias por escrito.",
              color: "#5A9B93"
            },
            {
              num: "02",
              title: "Acompanhamento",
              content: "90 dias com revisões marcadas, metas mensuráveis e canal para dúvidas. O plano se ajusta à sua vida conforme ela acontece — não o contrário.",
              color: "#FFC46A"
            },
            {
              num: "03",
              title: "Crescimento",
              content: "Materiais do seu caso, trilhas de estilo de vida e o seu progresso registrado ao longo do tempo. Saúde deixa de ser evento e vira processo.",
              color: "#FF8B45"
            }
          ].map((item, i) => (
            <div key={i} className="glass-card p-8 flex flex-col gap-6 group hover:border-opacity-30">
              <span className="text-5xl font-playfair italic opacity-20 group-hover:opacity-40 transition-opacity" style={{ color: item.color }}>{item.num}</span>
              <h3 className="text-xl font-semibold font-jakarta text-white">{item.title}</h3>
              <p className="text-white/60 font-jakarta leading-relaxed text-sm">{item.content}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. CTA */}
      <section className="py-20 flex flex-col items-center text-center">
        <div className="glass-card p-12 md:p-20 max-w-4xl flex flex-col items-center gap-8 relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-[#5A9B93]/10 blur-[100px] rounded-full" />
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-[#FF8B45]/10 blur-[100px] rounded-full" />

          <h2 className="text-4xl md:text-5xl font-playfair font-light relative z-10">
            Pronto para ter alguém <i className="text-[#FFC46A]">acompanhando?</i>
          </h2>
          <p className="text-white/60 font-jakarta max-w-xl text-lg relative z-10 leading-relaxed">
            Comece pelo mapa rápido de estilo de vida — doze perguntas para
            descobrir qual pilar está cobrando mais — ou vá direto às formas de
            acompanhamento.
          </p>
          <div className="flex items-center gap-4 flex-wrap justify-center relative z-10">
            <Link href="/planos" className="btn btn-accent px-10 py-4 text-lg">
              Formas de acompanhamento ↗
            </Link>
            <Link href="/mapa" className="btn btn-ghost px-8 py-4 text-base">
              Fazer o mapa →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
