import React from "react";
import Link from "next/link";

export default function VisaoMissao() {
  return (
    <div className="reveal flex flex-col gap-20 pb-20">
      {/* 1. Hero Section */}
      <section className="relative py-12">
        <div className="max-w-4xl">
          <div className="flex items-center gap-2 mb-6">
            <span className="status-dot" style={{ background: "#FF8B45", boxShadow: "0 0 8px rgba(255,139,69,0.5)" }} />
            <span className="text-[#FF8B45] text-xs uppercase tracking-[0.2em] font-bold font-jakarta">MANIFIESTO GARDEN</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-playfair font-light leading-tight mb-8">
            A medicina que <i className="text-[#FFC46A]">antecipa</i>, não que reage.
          </h1>
          <p className="text-xl md:text-2xl text-white/70 font-jakarta leading-relaxed max-w-2xl">
            A Garden nasceu da convicção de que a verdadeira excelência médica não está em tratar doenças, mas em entender — com profundidade — a <strong className="text-white font-semibold">individualidade biológica</strong> antes que qualquer desequilíbrio se manifeste. Agimos no silêncio metabólico que precede os sintomas.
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
            Acreditamos num futuro onde a medicina de precisão, alimentada por dados contínuos e inteligência artificial, permite que cada pessoa tenha um retrato dinâmico e em tempo real da sua saúde. Queremos eliminar a era dos check-ups anuais que apenas flagram a falência orgânica, transformando o diagnóstico precoce em <span className="text-white font-medium">prevenção de fato</span>.
          </p>
        </div>
        <div className="glass-card p-10 flex flex-col gap-4">
          <h2 className="text-3xl font-playfair italic text-[#FFC46A]">Nossa Missão</h2>
          <p className="text-white/40 text-sm uppercase tracking-widest font-bold">Traduzir ciência de ponta em autoconhecimento aplicável.</p>
          <div className="divider opacity-20 my-2" />
          <p className="text-lg text-white/80 font-jakarta leading-relaxed">
            Existimos para decodificar a complexidade da biologia humana e transformá-la em decisões claras de estilo de vida. Combinamos genômica, proteômica e cronobiologia com uma comunicação pragmática, baseada em evidências e livre de alarmismo — garantindo que você se torne o principal agente da sua própria saúde.
          </p>
        </div>
      </section>

      {/* 3. O Fundador */}
      <section className="glass-card p-8 md:p-12 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-[#5A9B93]/5 to-transparent pointer-events-none" />
        <div className="max-w-4xl relative z-10">
          <h2 className="text-4xl font-playfair mb-8">Dr. Gustavo Di Giusto</h2>
          <p className="text-white/50 text-sm uppercase tracking-tighter font-jakarta mb-10 italic">Do consultório à fronteira da inovação.</p>
          
          <div className="flex flex-col gap-8 text-white/80 font-jakarta leading-relaxed text-lg">
            <p>
              Portador do <strong className="text-white">Título de Especialista em Clínica Médica pela SBCM</strong> e do <strong className="text-white">Título de Especialista em Oncologia Clínica pela SBOC</strong>, o Dr. Gustavo atua na linha de frente de uma das áreas mais desafiadoras da medicina.
            </p>
            
            <div className="bg-white/5 border-l-2 border-[#FF8B45] p-6 italic text-white/70">
              "A vivência diária com a complexidade do câncer ensinou a ele uma lição fundamental: o corpo humano emite sinais silenciosos anos antes de qualquer diagnóstico. A medicina convencional foi treinada para esperar o alarme, não para ler os sussurros."
            </div>

            <p>
              Como <strong className="text-white">Pesquisador do Centro de Multiômicas do Hospital Albert Einstein</strong>, ele investiga como a integração de dados ômicos pode antecipar desfechos em saúde. Sua formação internacional pelo <strong className="text-white">Andrew Weil Center (EUA)</strong> e a <strong className="text-white">certificação pela ABMFI em Medicina Funcional Integrativa</strong> consolidam a ponte entre o rigor da ciência biológica e a personalização estratégica da individualidade biológica.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Filosofia */}
      <section>
        <h2 className="text-4xl font-playfair mb-12 text-center md:text-left">Filosofia Lente Gustavo 2.0</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              num: "01",
              title: "Saúde como Poder Pessoal",
              content: "Acreditamos que a 'caneta' da sua saúde deve estar na sua mão. Cada decisão clínica é transparente e baseada em evidências de periódicos como Cell e Nature Medicine.",
              color: "#5A9B93"
            },
            {
              num: "02",
              title: "O Futuro Aplicado hoje",
              content: "Traduzimos inovações de ponta — IA, genômica e biohacking — em aplicações práticas imediatas. O futuro da medicina não é uma promessa distante; ele já está disponível aqui.",
              color: "#FFC46A"
            },
            {
              num: "03",
              title: "Individualidade Integrada",
              content: "O caminho do meio entre a tecnologia e a natureza. Integramos a biologia de precisão com a filosofia integrativa: como você dorme, se move, come e respira são terapêuticas tão poderosas.",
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
             {/* Glow effect */}
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-[#5A9B93]/10 blur-[100px] rounded-full" />
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-[#FF8B45]/10 blur-[100px] rounded-full" />
          
          <h2 className="text-4xl md:text-5xl font-playfair font-light relative z-10">
            Pronto para reescrever sua <i className="text-[#FFC46A]">biologia?</i>
          </h2>
          <p className="text-white/60 font-jakarta max-w-xl text-lg relative z-10 leading-relaxed">
            A jornada de autoconhecimento profundo começa com uma única conversa. Agende sua avaliação de alta precisão e descubra o que os seus biomarcadores já sabem sobre você.
          </p>
          <Link href="/onboarding" className="btn btn-accent px-10 py-4 text-lg relative z-10">
            Iniciar Avaliação ↗
          </Link>
        </div>
      </section>
    </div>
  );
}
