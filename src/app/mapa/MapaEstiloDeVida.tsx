"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

/**
 * A isca do funil (Estação 4 / campanha c2 do garden-business).
 *
 * A regra que a governa é o insight i4: público de prevenção não tem
 * sintoma, prazo nem dor — a isca não existe para reduzir fricção,
 * existe para FABRICAR o momento de urgência. Por isso a devolutiva
 * nunca é um "parabéns": ela nomeia a lacuna e aponta o próximo passo.
 *
 * Limite regulatório (04-juridico §7): perguntas comportamentais,
 * devolutiva qualitativa por pilar. Nenhum score numérico de saúde,
 * nenhuma interpretação clínica, nenhum diagnóstico.
 */

type Pilar = "sono" | "movimento" | "alimentacao" | "estresse";

type Opcao = { rotulo: string; pontos: 0 | 1 | 2 };
type Pergunta = { id: string; pilar: Pilar; texto: string; opcoes: Opcao[] };

const PERGUNTAS: Pergunta[] = [
  // ---- Sono ----
  { id: "s1", pilar: "sono", texto: "Que horas você costuma dormir?", opcoes: [
    { rotulo: "Antes das 23h, quase sempre no mesmo horário", pontos: 2 },
    { rotulo: "Entre 23h e meia-noite", pontos: 1 },
    { rotulo: "Depois da meia-noite, ou varia todo dia", pontos: 0 },
  ]},
  { id: "s2", pilar: "sono", texto: "Como você acorda na maioria dos dias?", opcoes: [
    { rotulo: "Descansado, sem sofrimento", pontos: 2 },
    { rotulo: "Meio cansado, mas engreno", pontos: 1 },
    { rotulo: "Exausto — só levanto com despertador e café", pontos: 0 },
  ]},
  { id: "s3", pilar: "sono", texto: "Telas na última hora antes de dormir?", opcoes: [
    { rotulo: "Raramente", pontos: 2 },
    { rotulo: "Algumas noites", pontos: 1 },
    { rotulo: "Toda noite, até o último minuto", pontos: 0 },
  ]},
  // ---- Movimento ----
  { id: "m1", pilar: "movimento", texto: "Quantas vezes por semana você se exercita de verdade?", opcoes: [
    { rotulo: "3 ou mais", pontos: 2 },
    { rotulo: "1 ou 2", pontos: 1 },
    { rotulo: "Quase nunca", pontos: 0 },
  ]},
  { id: "m2", pilar: "movimento", texto: "Quanto do seu dia você passa sentado?", opcoes: [
    { rotulo: "Menos da metade", pontos: 2 },
    { rotulo: "A maior parte", pontos: 1 },
    { rotulo: "Praticamente o dia inteiro", pontos: 0 },
  ]},
  { id: "m3", pilar: "movimento", texto: "Subir três lances de escada te deixa…", opcoes: [
    { rotulo: "Tranquilo", pontos: 2 },
    { rotulo: "Ofegante, mas ok", pontos: 1 },
    { rotulo: "Sinceramente? Eu evito escadas", pontos: 0 },
  ]},
  // ---- Alimentação ----
  { id: "a1", pilar: "alimentacao", texto: "Como são suas refeições num dia comum?", opcoes: [
    { rotulo: "2–3 refeições de verdade, em horários regulares", pontos: 2 },
    { rotulo: "1–2 refeições, horário irregular", pontos: 1 },
    { rotulo: "Vivo beliscando, sem refeição de verdade", pontos: 0 },
  ]},
  { id: "a2", pilar: "alimentacao", texto: "Ultraprocessados (fast food, salgadinho, refrigerante)?", opcoes: [
    { rotulo: "Raramente", pontos: 2 },
    { rotulo: "Algumas vezes por semana", pontos: 1 },
    { rotulo: "Praticamente todo dia", pontos: 0 },
  ]},
  { id: "a3", pilar: "alimentacao", texto: "E água, ao longo do dia?", opcoes: [
    { rotulo: "2 litros ou mais", pontos: 2 },
    { rotulo: "Mais ou menos 1 litro", pontos: 1 },
    { rotulo: "Quase só café e refrigerante", pontos: 0 },
  ]},
  // ---- Estresse ----
  { id: "e1", pilar: "estresse", texto: "Com que frequência você se sente no limite?", opcoes: [
    { rotulo: "Raramente", pontos: 2 },
    { rotulo: "Algumas vezes por semana", pontos: 1 },
    { rotulo: "Quase todos os dias", pontos: 0 },
  ]},
  { id: "e2", pilar: "estresse", texto: "Você tem pausas reais no dia — sem tela, sem trabalho?", opcoes: [
    { rotulo: "Diariamente", pontos: 2 },
    { rotulo: "De vez em quando", pontos: 1 },
    { rotulo: "Pausa? Que pausa?", pontos: 0 },
  ]},
  { id: "e3", pilar: "estresse", texto: "Sua energia no meio da tarde…", opcoes: [
    { rotulo: "Segue constante", pontos: 2 },
    { rotulo: "Cai um pouco", pontos: 1 },
    { rotulo: "Despenca — só café segura", pontos: 0 },
  ]},
];

const PILAR_INFO: Record<Pilar, { nome: string; icone: string }> = {
  sono: { nome: "Sono", icone: "🌙" },
  movimento: { nome: "Movimento", icone: "🏃" },
  alimentacao: { nome: "Alimentação", icone: "🥗" },
  estresse: { nome: "Estresse e energia", icone: "⚡" },
};

// A devolutiva nomeia a lacuna em termos de comportamento — nunca de
// doença ou risco clínico — e sempre aponta o próximo passo.
const LACUNAS: Record<Pilar, string> = {
  sono:
    "Seu corpo está tentando se recuperar sem as condições para isso. Horário irregular, telas à noite e acordar cansado formam o padrão que mais cobra da energia, do foco e do humor — e é também o que costuma responder mais rápido quando vira um plano com acompanhamento.",
  movimento:
    "Seu dia está acontecendo quase todo sentado, e o corpo sente — na disposição, no fôlego, no sono. A boa notícia: movimento é o pilar que menos depende de perfeição. Um plano realista, com acompanhamento, transforma isso sem virar sua vida do avesso.",
  alimentacao:
    "Comer virou algo que acontece no meio do caos — beliscos, ultraprocessados, pouca água. Não é falta de informação, é falta de um sistema que caiba na sua rotina. É exatamente isso que um plano por escrito, com alguém acompanhando, resolve.",
  estresse:
    "Você está operando no limite com pausas de menos — e a energia que despenca à tarde é o sinal mais visível disso. Estresse não se resolve com força de vontade: se resolve com estrutura de rotina, e estrutura se constrói com acompanhamento.",
};

function nivelDoPilar(pontos: number): { rotulo: string; cor: string } {
  if (pontos >= 5) return { rotulo: "estruturado", cor: "var(--accent-teal-light)" };
  if (pontos >= 3) return { rotulo: "oscilando", cor: "var(--accent-peach)" };
  return { rotulo: "em déficit", cor: "var(--accent-orange)" };
}

export default function MapaEstiloDeVida() {
  const [indice, setIndice] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, number>>({});
  const [etapa, setEtapa] = useState<"perguntas" | "captura" | "devolutiva">("perguntas");
  const [form, setForm] = useState({ nome: "", email: "", consenteDados: false, consenteMarketing: false });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const pilares = useMemo(() => {
    const soma: Record<Pilar, number> = { sono: 0, movimento: 0, alimentacao: 0, estresse: 0 };
    for (const p of PERGUNTAS) {
      if (respostas[p.id] !== undefined) soma[p.pilar] += respostas[p.id];
    }
    return soma;
  }, [respostas]);

  const lacuna = useMemo<Pilar>(() => {
    return (Object.entries(pilares) as [Pilar, number][]).sort((a, b) => a[1] - b[1])[0][0];
  }, [pilares]);

  function responder(pontos: number) {
    const p = PERGUNTAS[indice];
    setRespostas((r) => ({ ...r, [p.id]: pontos }));
    if (indice < PERGUNTAS.length - 1) setIndice(indice + 1);
    else setEtapa("captura");
  }

  async function verResultado() {
    if (!form.nome.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(form.email)) {
      setErro("Preencha nome e um e-mail válido.");
      return;
    }
    if (!form.consenteDados) {
      setErro("É necessário concordar com o tratamento das respostas para gerar a devolutiva.");
      return;
    }
    setEnviando(true);
    setErro(null);

    // A devolutiva nunca fica refém do servidor: se a gravação do
    // lead falhar, a pessoa vê o resultado do mesmo jeito.
    try {
      await fetch("/api/mapa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: form.nome.trim(),
          email: form.email.trim().toLowerCase(),
          consenteMarketing: form.consenteMarketing,
          respostas,
          pilares,
          lacuna,
        }),
      });
    } catch {
      /* registrado no servidor quando possível; a devolutiva segue */
    }
    setEnviando(false);
    setEtapa("devolutiva");
  }

  /* ---------------- DEVOLUTIVA ---------------- */
  if (etapa === "devolutiva") {
    const primeiroNome = form.nome.trim().split(/\s+/)[0];
    return (
      <div style={{ width: "100%", maxWidth: 680 }}>
        <div style={cartao}>
          <p style={selo}>Seu mapa de estilo de vida</p>
          <h1 style={{ ...titulo, marginBottom: "1.75rem" }}>
            {primeiroNome}, o pilar que mais está cobrando é:{" "}
            <span style={{ color: "var(--accent-orange)" }}>
              {PILAR_INFO[lacuna].nome.toLowerCase()}
            </span>
          </h1>

          <div style={{ display: "grid", gap: "0.7rem", marginBottom: "1.75rem" }}>
            {(Object.keys(pilares) as Pilar[]).map((p) => {
              const nivel = nivelDoPilar(pilares[p]);
              const destaque = p === lacuna;
              return (
                <div
                  key={p}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.85rem 1.1rem",
                    borderRadius: 12,
                    border: destaque
                      ? "1px solid rgba(255,139,69,0.5)"
                      : "1px solid var(--glass-border)",
                    background: destaque ? "rgba(255,139,69,0.07)" : "rgba(0,0,0,0.25)",
                  }}
                >
                  <span style={{ fontSize: "0.95rem" }}>
                    {PILAR_INFO[p].icone} {PILAR_INFO[p].nome}
                  </span>
                  <span style={{ color: nivel.cor, fontWeight: 600, fontSize: "0.88rem" }}>
                    {nivel.rotulo}
                  </span>
                </div>
              );
            })}
          </div>

          <p style={{ ...paragrafo, marginBottom: "1.5rem" }}>{LACUNAS[lacuna]}</p>

          <div style={caixaConvite}>
            <p style={{ margin: "0 0 1rem", lineHeight: 1.65 }}>
              É exatamente esse tipo de lacuna que a <strong>Avaliação Garden</strong>{" "}
              transforma em plano: um encontro de 60 minutos, leitura dos exames que
              você já tem e um plano de 30 dias por escrito — com a lacuna do seu
              mapa como ponto de partida.
            </p>
            <Link href="/planos" style={botao}>
              Ver formas de acompanhamento
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- CAPTURA ---------------- */
  if (etapa === "captura") {
    return (
      <div style={{ width: "100%", maxWidth: 560 }}>
        <div style={cartao}>
          <p style={selo}>Última etapa</p>
          <h1 style={titulo}>Seu mapa está pronto</h1>
          <p style={{ ...paragrafo, marginBottom: "1.75rem" }}>
            Diga para quem é o resultado e ele aparece na tela.
          </p>

          <div style={{ display: "grid", gap: "1rem" }}>
            <input
              placeholder="Seu nome"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              style={campo}
            />
            <input
              type="email"
              placeholder="Seu e-mail"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              style={campo}
            />
          </div>

          <div style={{ display: "grid", gap: "0.9rem", marginTop: "1.5rem" }}>
            <label style={marcar}>
              <input
                type="checkbox"
                checked={form.consenteDados}
                onChange={(e) => setForm({ ...form, consenteDados: e.target.checked })}
                style={checkbox}
              />
              <span style={sub}>
                Concordo que minhas respostas sejam tratadas para gerar a devolutiva,
                conforme a <Link href="/privacidade" style={{ color: "var(--accent-peach)" }}>Política de Privacidade</Link>.
              </span>
            </label>
            <label style={marcar}>
              <input
                type="checkbox"
                checked={form.consenteMarketing}
                onChange={(e) => setForm({ ...form, consenteMarketing: e.target.checked })}
                style={checkbox}
              />
              <span style={sub}>Quero receber conteúdo do Garden por e-mail. (opcional)</span>
            </label>
          </div>

          {erro && <p style={{ color: "#ff8b8b", margin: "1.1rem 0 0", fontSize: "0.9rem" }}>{erro}</p>}

          <button
            onClick={verResultado}
            disabled={enviando}
            style={{ ...botao, width: "100%", marginTop: "1.75rem", opacity: enviando ? 0.6 : 1 }}
          >
            {enviando ? "Gerando…" : "Ver meu mapa"}
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- PERGUNTAS ---------------- */
  const pergunta = PERGUNTAS[indice];
  return (
    <div style={{ width: "100%", maxWidth: 640 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.9rem" }}>
        <span style={{ ...sub, textTransform: "uppercase", letterSpacing: "0.14em", fontSize: "0.72rem" }}>
          {PILAR_INFO[pergunta.pilar].icone} {PILAR_INFO[pergunta.pilar].nome}
        </span>
        <span style={sub}>{indice + 1}/{PERGUNTAS.length}</span>
      </div>
      <div style={{ height: 3, background: "rgba(255,255,255,0.08)", borderRadius: 2, marginBottom: "2rem" }}>
        <div
          style={{
            height: "100%",
            width: `${((indice + 1) / PERGUNTAS.length) * 100}%`,
            background: "var(--accent-orange)",
            borderRadius: 2,
            transition: "width 0.35s ease",
          }}
        />
      </div>

      <div style={cartao}>
        <h1 style={{ ...titulo, marginBottom: "1.75rem" }}>{pergunta.texto}</h1>
        <div style={{ display: "grid", gap: "0.8rem" }}>
          {pergunta.opcoes.map((o) => (
            <button key={o.rotulo} onClick={() => responder(o.pontos)} style={opcao}>
              {o.rotulo}
            </button>
          ))}
        </div>
        {indice > 0 && (
          <button
            onClick={() => setIndice(indice - 1)}
            style={{ marginTop: "1.5rem", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontFamily: "inherit", fontSize: "0.88rem", padding: 0 }}
          >
            ← Voltar
          </button>
        )}
      </div>
    </div>
  );
}

/* ---- estilos ---- */
const cartao: React.CSSProperties = {
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: "var(--radius-card)",
  padding: "2.5rem",
  backdropFilter: "var(--glass-blur)",
};
const selo: React.CSSProperties = {
  color: "var(--accent-teal-light)",
  fontSize: "0.72rem",
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  fontWeight: 600,
  margin: "0 0 1rem",
};
const titulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "clamp(1.5rem, 3.5vw, 2rem)",
  fontWeight: 400,
  lineHeight: 1.25,
  margin: "0 0 0.75rem",
};
const paragrafo: React.CSSProperties = {
  color: "var(--text-secondary)",
  lineHeight: 1.7,
  margin: 0,
};
const sub: React.CSSProperties = { color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.55 };
const opcao: React.CSSProperties = {
  width: "100%",
  textAlign: "left",
  padding: "1.05rem 1.25rem",
  borderRadius: 14,
  border: "1px solid var(--glass-border)",
  background: "rgba(0,0,0,0.3)",
  color: "var(--text-primary)",
  fontSize: "0.98rem",
  fontFamily: "inherit",
  cursor: "pointer",
  lineHeight: 1.5,
};
const campo: React.CSSProperties = {
  width: "100%",
  padding: "0.9rem 1rem",
  borderRadius: 12,
  border: "1px solid var(--glass-border)",
  background: "rgba(0,0,0,0.35)",
  color: "var(--text-primary)",
  fontSize: "1rem",
  fontFamily: "inherit",
};
const marcar: React.CSSProperties = { display: "flex", gap: "0.7rem", alignItems: "flex-start", cursor: "pointer" };
const checkbox: React.CSSProperties = { marginTop: 3, width: 17, height: 17, accentColor: "#FF8B45", flexShrink: 0 };
const botao: React.CSSProperties = {
  display: "inline-block",
  padding: "0.95rem 1.75rem",
  borderRadius: "var(--radius-pill)",
  border: "none",
  background: "var(--accent-orange)",
  color: "#1a0d04",
  fontWeight: 700,
  fontSize: "0.98rem",
  fontFamily: "inherit",
  cursor: "pointer",
  textDecoration: "none",
  textAlign: "center",
};
const caixaConvite: React.CSSProperties = {
  background: "rgba(90,155,147,0.08)",
  border: "1px solid rgba(90,155,147,0.3)",
  borderRadius: 14,
  padding: "1.4rem 1.5rem",
  color: "var(--text-secondary)",
  fontSize: "0.95rem",
};
