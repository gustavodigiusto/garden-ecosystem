"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  OFERTAS,
  MEDICO,
  EXIBIR_PRECO,
  precoEmReais,
  horaLocal,
  dataLocal,
  FUSO,
  type Modalidade,
  type Oferta,
} from "@/lib/ofertas";

type Slot = { inicio: string; fim: string };

/** aaaa-mm-dd no fuso da operação, não no fuso do navegador do paciente */
function diaISO(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(d);
}

export default function FluxoAgendamento({ ofertaInicial }: { ofertaInicial?: string }) {
  const [passo, setPasso] = useState(ofertaInicial ? 1 : 0);
  const [oferta, setOferta] = useState<Oferta | undefined>(
    OFERTAS.find((o) => o.id === ofertaInicial)
  );
  const [modalidade, setModalidade] = useState<Modalidade | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [falhaHorarios, setFalhaHorarios] = useState(false);
  const [dia, setDia] = useState<string | null>(null);
  const [escolhido, setEscolhido] = useState<Slot | null>(null);

  const [form, setForm] = useState({
    nome: "",
    email: "",
    telefone: "",
    nascimento: "",
    observacao: "",
    consenteDadosSaude: false,
    consenteMarketing: false,
  });

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState<{ primeiraVez: boolean; inicio: string } | null>(
    null
  );

  // ---- horários ---------------------------------------------------
  useEffect(() => {
    if (passo !== 2 || !modalidade) return;
    let cancelado = false;
    setCarregando(true);
    setFalhaHorarios(false);

    const de = diaISO(new Date());
    const ate = diaISO(new Date(Date.now() + 60 * 86400_000));

    fetch(`/api/horarios?de=${de}&ate=${ate}&modalidade=${modalidade}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("falha"))))
      .then((d) => {
        if (cancelado) return;
        setSlots(d.horarios ?? []);
      })
      .catch(() => !cancelado && setFalhaHorarios(true))
      .finally(() => !cancelado && setCarregando(false));

    return () => {
      cancelado = true;
    };
  }, [passo, modalidade]);

  const porDia = useMemo(() => {
    const m = new Map<string, Slot[]>();
    for (const s of slots ?? []) {
      const k = diaISO(new Date(s.inicio));
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [slots]);

  const dias = useMemo(() => [...porDia.keys()].sort(), [porDia]);

  async function enviar() {
    if (!oferta || !modalidade || !escolhido) return;
    setEnviando(true);
    setErro(null);

    const r = await fetch("/api/agendamentos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ofertaId: oferta.id,
        modalidade,
        inicio: escolhido.inicio,
        ...form,
      }),
    });
    const d = await r.json();
    setEnviando(false);

    if (!r.ok) {
      setErro(d.erro ?? "Não foi possível concluir.");
      // Horário tomado entre a escolha e a confirmação: volta e recarrega.
      if (d.conflito) {
        setEscolhido(null);
        setSlots(null);
        setPasso(2);
      }
      return;
    }
    setPronto({ primeiraVez: d.primeiraVez, inicio: d.inicio });
    setPasso(4);
  }

  // ---- confirmação ------------------------------------------------
  if (passo === 4 && pronto) {
    return (
      <div style={cartao}>
        <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>🌿</div>
        <h1 style={titulo}>Agendamento confirmado</h1>
        <p style={{ ...paragrafo, marginBottom: "2rem" }}>
          {dataLocal(pronto.inicio)}, às {horaLocal(pronto.inicio)}.
        </p>
        <div style={caixaInfo}>
          <p style={{ margin: "0 0 0.9rem" }}>
            Você vai receber um e-mail com os detalhes e um convite para adicionar ao
            seu calendário.
          </p>
          {pronto.primeiraVez && (
            <p style={{ margin: "0 0 0.9rem" }}>
              Como é o seu primeiro atendimento, o e-mail traz também um formulário
              curto para preencher antes da consulta. Ele economiza tempo do nosso
              encontro.
            </p>
          )}
          <p style={{ margin: 0 }}>
            O pagamento de {oferta && EXIBIR_PRECO ? precoEmReais(oferta.preco) : "sua consulta"} é
            feito no momento da consulta.
          </p>
        </div>
        <Link href="/" style={{ ...botao, display: "inline-block", marginTop: "2rem" }}>
          Voltar ao início
        </Link>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", maxWidth: 720 }}>
      <Passos atual={passo} />

      {/* ---- 0 · oferta ---- */}
      {passo === 0 && (
        <section style={cartao}>
          <h1 style={titulo}>O que você procura?</h1>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {OFERTAS.map((o) => (
              <button
                key={o.id}
                onClick={() => {
                  setOferta(o);
                  setPasso(1);
                }}
                style={opcao}
              >
                <span style={{ fontWeight: 600 }}>{o.nome}</span>
                {EXIBIR_PRECO && (
                  <span style={{ color: "var(--text-muted)" }}>
                    {precoEmReais(o.preco)}
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ---- 1 · modalidade ---- */}
      {passo === 1 && (
        <section style={cartao}>
          <h1 style={titulo}>Como prefere ser atendido?</h1>
          <p style={paragrafo}>{oferta?.nome}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", marginTop: "1.75rem" }}>
            <button
              onClick={() => {
                setModalidade("online");
                setPasso(2);
              }}
              style={opcao}
            >
              <span>
                <strong>Online</strong>
                <br />
                <span style={sub}>Por videochamada, de qualquer lugar do Brasil</span>
              </span>
            </button>
            <button
              onClick={() => {
                setModalidade("presencial");
                setPasso(2);
              }}
              style={opcao}
            >
              <span>
                <strong>Presencial</strong>
                <br />
                <span style={sub}>Em São Paulo — horários mais restritos</span>
              </span>
            </button>
          </div>
          <Voltar onClick={() => setPasso(0)} />
        </section>
      )}

      {/* ---- 2 · data e horário ---- */}
      {passo === 2 && (
        <section style={cartao}>
          <h1 style={titulo}>Escolha o horário</h1>

          {carregando && <p style={paragrafo}>Carregando horários…</p>}

          {falhaHorarios && (
            <div style={caixaInfo}>
              <p style={{ margin: 0 }}>
                Não conseguimos carregar a agenda agora. Para não correr o risco de
                marcar um horário já ocupado, preferimos não exibir nada. Tente de
                novo em alguns minutos.
              </p>
            </div>
          )}

          {!carregando && !falhaHorarios && dias.length === 0 && (
            <ListaDeEspera oferta={oferta} modalidade={modalidade} />
          )}

          {!carregando && dias.length > 0 && (
            <>
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", marginBottom: "1.75rem" }}>
                {dias.map((d) => {
                  const dt = new Date(`${d}T12:00:00-03:00`);
                  const ativo = dia === d;
                  return (
                    <button
                      key={d}
                      onClick={() => {
                        setDia(d);
                        setEscolhido(null);
                      }}
                      style={{
                        ...chip,
                        borderColor: ativo ? "var(--accent-orange)" : "var(--glass-border)",
                        background: ativo ? "rgba(255,139,69,0.12)" : "transparent",
                      }}
                    >
                      <span style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)" }}>
                        {dt.toLocaleDateString("pt-BR", { weekday: "short", timeZone: FUSO })}
                      </span>
                      <strong>
                        {dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: FUSO })}
                      </strong>
                    </button>
                  );
                })}
              </div>

              {dia && (
                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  {(porDia.get(dia) ?? []).map((s) => {
                    const ativo = escolhido?.inicio === s.inicio;
                    return (
                      <button
                        key={s.inicio}
                        onClick={() => setEscolhido(s)}
                        style={{
                          ...chip,
                          minWidth: 92,
                          borderColor: ativo ? "var(--accent-orange)" : "var(--glass-border)",
                          background: ativo ? "var(--accent-orange)" : "transparent",
                          color: ativo ? "#1a0d04" : "var(--text-primary)",
                          fontWeight: ativo ? 700 : 500,
                        }}
                      >
                        {horaLocal(s.inicio)}
                      </button>
                    );
                  })}
                </div>
              )}

              {escolhido && (
                <button onClick={() => setPasso(3)} style={{ ...botao, marginTop: "2rem" }}>
                  Continuar
                </button>
              )}
            </>
          )}

          <Voltar onClick={() => setPasso(1)} />
        </section>
      )}

      {/* ---- 3 · dados ---- */}
      {passo === 3 && escolhido && (
        <section style={cartao}>
          <h1 style={titulo}>Seus dados</h1>
          <p style={paragrafo}>
            {dataLocal(escolhido.inicio)}, às {horaLocal(escolhido.inicio)} —{" "}
            {modalidade === "online" ? "online" : "presencial, São Paulo"}
          </p>

          <div style={{ display: "grid", gap: "1rem", marginTop: "1.75rem" }}>
            <Campo rotulo="Nome completo" valor={form.nome} onChange={(v) => setForm({ ...form, nome: v })} />
            <Campo rotulo="E-mail" tipo="email" valor={form.email} onChange={(v) => setForm({ ...form, email: v })} />
            <Campo rotulo="Telefone com DDD" valor={form.telefone} onChange={(v) => setForm({ ...form, telefone: v })} />
            <Campo rotulo="Data de nascimento" tipo="date" valor={form.nascimento} onChange={(v) => setForm({ ...form, nascimento: v })} />
            <Campo rotulo="Algo que eu deva saber antes? (opcional)" valor={form.observacao} onChange={(v) => setForm({ ...form, observacao: v })} multilinha />
          </div>

          {/* Consentimentos separados. Agrupar os dois num aceite só
              enfraquece a base legal de cada um. */}
          <div style={{ marginTop: "1.75rem", display: "grid", gap: "1rem" }}>
            <Marcar
              marcado={form.consenteDadosSaude}
              onChange={(v) => setForm({ ...form, consenteDadosSaude: v })}
              texto="Concordo que meus dados pessoais e de saúde sejam tratados para a finalidade do meu atendimento médico, conforme a Política de Privacidade."
            />
            <Marcar
              marcado={form.consenteMarketing}
              onChange={(v) => setForm({ ...form, consenteMarketing: v })}
              texto="Quero receber conteúdo educativo do Garden por e-mail. (opcional)"
            />
          </div>

          {erro && <p style={{ color: "#ff8b8b", marginTop: "1.25rem" }}>{erro}</p>}

          <button
            onClick={enviar}
            disabled={enviando || !form.consenteDadosSaude}
            style={{
              ...botao,
              marginTop: "2rem",
              opacity: enviando || !form.consenteDadosSaude ? 0.5 : 1,
              cursor: enviando || !form.consenteDadosSaude ? "not-allowed" : "pointer",
            }}
          >
            {enviando ? "Confirmando…" : "Confirmar agendamento"}
          </button>

          <p style={{ ...sub, marginTop: "1rem" }}>
            O pagamento é feito no momento da consulta. Cancelamentos com até 24h de
            antecedência podem ser feitos pelo link do e-mail de confirmação.
          </p>

          <Voltar onClick={() => setPasso(2)} />
        </section>
      )}

      <p style={{ ...sub, marginTop: "2rem", textAlign: "center" }}>
        {MEDICO.nome} — {MEDICO.crm}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function ListaDeEspera({
  oferta,
  modalidade,
}: {
  oferta?: Oferta;
  modalidade: Modalidade | null;
}) {
  const [enviado, setEnviado] = useState(false);
  const [dados, setDados] = useState({ nome: "", email: "", preferencia: "" });

  if (enviado) {
    return (
      <div style={caixaInfo}>
        <p style={{ margin: 0 }}>
          Pronto. Você está na lista — assim que abrir um horário, entro em contato
          pessoalmente.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={caixaInfo}>
        <p style={{ margin: 0 }}>
          A agenda está cheia no momento. Deixe seu contato e eu aviso assim que
          abrir um horário — quem está na lista tem prioridade.
        </p>
      </div>
      <div style={{ display: "grid", gap: "1rem", marginTop: "1.5rem" }}>
        <Campo rotulo="Nome" valor={dados.nome} onChange={(v) => setDados({ ...dados, nome: v })} />
        <Campo rotulo="E-mail" tipo="email" valor={dados.email} onChange={(v) => setDados({ ...dados, email: v })} />
        <Campo
          rotulo="Prefere algum período? (opcional)"
          valor={dados.preferencia}
          onChange={(v) => setDados({ ...dados, preferencia: v })}
        />
      </div>
      <button
        onClick={async () => {
          await fetch("/api/lista-de-espera", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...dados, ofertaId: oferta?.id, modalidade }),
          });
          setEnviado(true);
        }}
        disabled={!dados.nome || !dados.email}
        style={{ ...botao, marginTop: "1.5rem", opacity: !dados.nome || !dados.email ? 0.5 : 1 }}
      >
        Entrar na lista de espera
      </button>
    </div>
  );
}

function Passos({ atual }: { atual: number }) {
  const nomes = ["Formato", "Modalidade", "Horário", "Seus dados"];
  return (
    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem" }}>
      {nomes.map((n, i) => (
        <div key={n} style={{ flex: 1 }}>
          <div
            style={{
              height: 3,
              borderRadius: 2,
              background: i <= atual ? "var(--accent-orange)" : "rgba(255,255,255,0.12)",
              transition: "background 0.3s",
            }}
          />
          <span
            style={{
              fontSize: "0.7rem",
              color: i <= atual ? "var(--text-secondary)" : "var(--text-muted)",
              marginTop: "0.5rem",
              display: "block",
            }}
          >
            {n}
          </span>
        </div>
      ))}
    </div>
  );
}

function Campo({
  rotulo,
  valor,
  onChange,
  tipo = "text",
  multilinha = false,
}: {
  rotulo: string;
  valor: string;
  onChange: (v: string) => void;
  tipo?: string;
  multilinha?: boolean;
}) {
  const comum: React.CSSProperties = {
    width: "100%",
    padding: "0.85rem 1rem",
    borderRadius: 12,
    border: "1px solid var(--glass-border)",
    background: "rgba(0,0,0,0.35)",
    color: "var(--text-primary)",
    fontSize: "1rem",
    fontFamily: "inherit",
  };
  return (
    <label style={{ display: "block" }}>
      <span style={{ ...sub, display: "block", marginBottom: "0.45rem" }}>{rotulo}</span>
      {multilinha ? (
        <textarea rows={3} value={valor} onChange={(e) => onChange(e.target.value)} style={{ ...comum, resize: "vertical" }} />
      ) : (
        <input type={tipo} value={valor} onChange={(e) => onChange(e.target.value)} style={comum} />
      )}
    </label>
  );
}

function Marcar({
  marcado,
  onChange,
  texto,
}: {
  marcado: boolean;
  onChange: (v: boolean) => void;
  texto: string;
}) {
  return (
    <label style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", cursor: "pointer" }}>
      <input
        type="checkbox"
        checked={marcado}
        onChange={(e) => onChange(e.target.checked)}
        style={{ marginTop: 3, width: 18, height: 18, accentColor: "#FF8B45", flexShrink: 0 }}
      />
      <span style={{ ...sub, lineHeight: 1.55 }}>{texto}</span>
    </label>
  );
}

function Voltar({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        marginTop: "1.75rem",
        background: "none",
        border: "none",
        color: "var(--text-muted)",
        cursor: "pointer",
        fontSize: "0.9rem",
        padding: 0,
        fontFamily: "inherit",
      }}
    >
      ← Voltar
    </button>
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

const titulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "1.9rem",
  fontWeight: 400,
  margin: "0 0 0.75rem",
  lineHeight: 1.2,
};

const paragrafo: React.CSSProperties = {
  color: "var(--text-secondary)",
  margin: 0,
  lineHeight: 1.6,
};

const sub: React.CSSProperties = {
  color: "var(--text-muted)",
  fontSize: "0.88rem",
};

const opcao: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "1rem",
  width: "100%",
  textAlign: "left",
  padding: "1.15rem 1.35rem",
  borderRadius: 14,
  border: "1px solid var(--glass-border)",
  background: "rgba(0,0,0,0.3)",
  color: "var(--text-primary)",
  fontSize: "1rem",
  fontFamily: "inherit",
  cursor: "pointer",
  lineHeight: 1.5,
};

const chip: React.CSSProperties = {
  padding: "0.7rem 1rem",
  borderRadius: 12,
  border: "1px solid var(--glass-border)",
  background: "transparent",
  color: "var(--text-primary)",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.95rem",
  textAlign: "center",
};

const botao: React.CSSProperties = {
  width: "100%",
  padding: "1rem 1.5rem",
  borderRadius: "var(--radius-pill)",
  border: "none",
  background: "var(--accent-orange)",
  color: "#1a0d04",
  fontWeight: 700,
  fontSize: "1rem",
  fontFamily: "inherit",
  cursor: "pointer",
  textDecoration: "none",
  textAlign: "center",
};

const caixaInfo: React.CSSProperties = {
  background: "rgba(90,155,147,0.08)",
  border: "1px solid rgba(90,155,147,0.3)",
  borderRadius: 14,
  padding: "1.25rem 1.4rem",
  color: "var(--text-secondary)",
  fontSize: "0.94rem",
  lineHeight: 1.6,
  marginTop: "1.5rem",
};
