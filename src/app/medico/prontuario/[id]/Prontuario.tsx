"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { FUSO } from "@/lib/ofertas";
import { textoDaPergunta } from "@/lib/preConsulta";
import { idade, iniciais, type Prontuario as Dados, type Encontro } from "@/lib/prontuario";
import {
  criarEncontro,
  atualizarEncontro,
  assinarEncontro,
  adicionarAdendo,
  salvarResumoCompartilhado,
  adicionarExame,
  anexarArquivoDeExame,
  urlDoExame,
  adicionarPrescricao,
  encerrarPrescricao,
  registrarInteracao,
  type CamposEncontro,
} from "./acoes";

/**
 * Prontuário do paciente.
 *
 * O que este componente deliberadamente NÃO tem, e o protótipo de
 * abril tinha: health score, classificação de status por cor,
 * "insight clínico" gerado por IA sobre o quadro. Índice e alerta
 * automático são justamente o que empurra software para a categoria
 * de dispositivo médico (04-juridico-conformidade.md §7). O sistema
 * mostra medida e texto; a leitura é do médico.
 */

type Aba = "encontros" | "exames" | "prescricoes" | "anamnese" | "relacionamento";

const ABAS: { chave: Aba; rotulo: string }[] = [
  { chave: "encontros", rotulo: "Encontros" },
  { chave: "exames", rotulo: "Exames" },
  { chave: "prescricoes", rotulo: "Prescrições" },
  { chave: "anamnese", rotulo: "Pré-consulta" },
  { chave: "relacionamento", rotulo: "Relacionamento" },
];

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    timeZone: FUSO,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const dataCurta = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "short", year: "numeric" });

/** `date` do Postgres vem sem fuso: tratar como local evita voltar um dia. */
const dataSimples = (d: string) => {
  const [a, m, dia] = d.split("-").map(Number);
  return new Date(a, m - 1, dia).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const hojeISO = () => new Date().toISOString().slice(0, 10);

const paraInputLocal = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const encontroVazio = (): CamposEncontro => ({
  occurred_at: new Date().toISOString(),
  modality: "presencial",
  duration_min: 60,
  subjective: "",
  objective: "",
  assessment: "",
  plan: "",
  tags: [],
  shared_summary: "",
  appointment_id: null,
});

export default function Prontuario({ dados }: { dados: Dados }) {
  const { pessoa, encontros, exames, prescricoes, consultas, anamneses, interacoes, cadencia } =
    dados;

  const [aba, setAba] = useState<Aba>("encontros");
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const rodar = (fn: () => Promise<{ ok: boolean; erro?: string }>, sucesso?: string) =>
    iniciar(async () => {
      setErro(null);
      setAviso(null);
      const r = await fn();
      if (!r.ok) setErro(r.erro ?? "Não deu certo.");
      else if (sucesso) setAviso(sucesso);
    });

  const anos = idade(pessoa.birth_date);
  const rascunhos = encontros.filter((e) => !e.signed_at).length;

  return (
    <div style={{ width: "100%", paddingBottom: "4rem" }}>
      <Link href="/medico/pacientes" style={{ ...miudo, textDecoration: "none" }}>
        ← Pacientes
      </Link>

      {/* ─────────── Cabeçalho ─────────── */}
      <header style={{ ...cartao, marginTop: "0.8rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", gap: "1.2rem", alignItems: "center", flexWrap: "wrap" }}>
          <div style={avatar}>{iniciais(pessoa.full_name)}</div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={titulo}>{pessoa.full_name}</h1>
            <p style={{ ...miudo, margin: 0 }}>
              {[
                anos !== null ? `${anos} anos` : null,
                pessoa.birth_date ? dataSimples(pessoa.birth_date) : "sem data de nascimento",
                `paciente desde ${dataCurta(pessoa.created_at)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p style={{ ...miudo, margin: "0.3rem 0 0" }}>
              {[pessoa.email ?? "sem e-mail", pessoa.phone ?? "sem telefone"].join(" · ")}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <span style={etiqueta(pessoa.stage)}>{pessoa.stage}</span>
            {cadencia?.status && (
              <p style={{ ...miudo, margin: "0.5rem 0 0" }}>
                cadência: {cadencia.status.toLowerCase().replace("_", " ")}
              </p>
            )}
          </div>
        </div>

        {rascunhos > 0 && (
          <p style={{ ...caixaAlerta, marginTop: "1.2rem" }}>
            {rascunhos === 1
              ? "Há 1 registro em rascunho — enquanto não for assinado, ele não conta como prontuário."
              : `Há ${rascunhos} registros em rascunho — enquanto não forem assinados, não contam como prontuário.`}
          </p>
        )}
      </header>

      {/* ─────────── Abas ─────────── */}
      <nav style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
        {ABAS.map((a) => (
          <button
            key={a.chave}
            onClick={() => setAba(a.chave)}
            style={{
              ...pilula,
              background: aba === a.chave ? "rgba(90,155,147,0.18)" : "transparent",
              borderColor: aba === a.chave ? "var(--accent-teal-light)" : "var(--glass-border)",
            }}
          >
            {a.rotulo}
            {a.chave === "encontros" && encontros.length > 0 && ` (${encontros.length})`}
            {a.chave === "exames" && exames.length > 0 && ` (${exames.length})`}
          </button>
        ))}
      </nav>

      {erro && <p style={{ ...caixaErro, marginBottom: "1rem" }}>{erro}</p>}
      {aviso && <p style={{ ...caixaOk, marginBottom: "1rem" }}>{aviso}</p>}

      {aba === "encontros" && (
        <AbaEncontros
          personId={pessoa.id}
          encontros={encontros}
          consultas={consultas}
          pendente={pendente}
          rodar={rodar}
        />
      )}

      {aba === "exames" && (
        <AbaExames personId={pessoa.id} exames={exames} pendente={pendente} rodar={rodar} />
      )}

      {aba === "prescricoes" && (
        <AbaPrescricoes
          personId={pessoa.id}
          prescricoes={prescricoes}
          pendente={pendente}
          rodar={rodar}
        />
      )}

      {aba === "anamnese" && <AbaAnamnese anamneses={anamneses} />}

      {aba === "relacionamento" && (
        <AbaRelacionamento
          personId={pessoa.id}
          interacoes={interacoes}
          consultas={consultas}
          cadencia={cadencia}
          pendente={pendente}
          rodar={rodar}
        />
      )}
    </div>
  );
}

/* ══════════════════════════ Encontros ══════════════════════════ */

type Rodar = (
  fn: () => Promise<{ ok: boolean; erro?: string }>,
  sucesso?: string
) => void;

function AbaEncontros({
  personId,
  encontros,
  consultas,
  pendente,
  rodar,
}: {
  personId: string;
  encontros: Encontro[];
  consultas: Dados["consultas"];
  pendente: boolean;
  rodar: Rodar;
}) {
  const [novo, setNovo] = useState<CamposEncontro | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [aberto, setAberto] = useState<string | null>(encontros[0]?.id ?? null);

  const consultasSemRegistro = consultas.filter(
    (c) =>
      (c.status === "realizado" || c.status === "confirmado") &&
      !encontros.some((e) => e.appointment_id === c.id)
  );

  return (
    <div style={{ display: "grid", gap: "1.2rem" }}>
      {!novo && (
        <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap" }}>
          <button style={botaoPrimario} onClick={() => setNovo(encontroVazio())}>
            Novo registro
          </button>
          {consultasSemRegistro.slice(0, 3).map((c) => (
            <button
              key={c.id}
              style={pilula}
              onClick={() =>
                setNovo({
                  ...encontroVazio(),
                  occurred_at: c.starts_at,
                  modality: c.modality as "online" | "presencial",
                  duration_min: Math.round(
                    (new Date(c.ends_at).getTime() - new Date(c.starts_at).getTime()) / 60000
                  ),
                  appointment_id: c.id,
                })
              }
            >
              Registrar a consulta de {dataCurta(c.starts_at)}
            </button>
          ))}
        </div>
      )}

      {novo && (
        <FormularioEncontro
          valor={novo}
          onChange={setNovo}
          pendente={pendente}
          onCancelar={() => setNovo(null)}
          onSalvar={() =>
            rodar(async () => {
              const r = await criarEncontro(personId, novo);
              if (r.ok) setNovo(null);
              return r;
            }, "Rascunho salvo. Assine quando estiver conferido.")
          }
        />
      )}

      {encontros.length === 0 && !novo && (
        <p style={vazio}>Nenhum encontro registrado ainda.</p>
      )}

      {encontros.map((e) => (
        <article key={e.id} style={cartao}>
          <header
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.8rem",
              flexWrap: "wrap",
              cursor: "pointer",
            }}
            onClick={() => setAberto(aberto === e.id ? null : e.id)}
          >
            <strong style={{ fontSize: "1rem" }}>{dataHora(e.occurred_at)}</strong>
            <span style={tag}>{e.modality}</span>
            {e.duration_min && <span style={miudo}>{e.duration_min} min</span>}
            <span style={{ marginLeft: "auto" }}>
              {e.signed_at ? (
                <span style={{ ...miudo, color: "var(--accent-teal-light)" }}>
                  assinado em {dataCurta(e.signed_at)}
                </span>
              ) : (
                <span style={{ ...miudo, color: "var(--accent-peach)" }}>rascunho</span>
              )}
            </span>
          </header>

          {aberto === e.id && (
            <div style={{ marginTop: "1.2rem" }}>
              {editando === e.id ? (
                <EdicaoDeRascunho
                  personId={personId}
                  encontro={e}
                  pendente={pendente}
                  rodar={rodar}
                  onFechar={() => setEditando(null)}
                />
              ) : (
                <>
                  <div style={{ display: "grid", gap: "1rem" }}>
                    {(
                      [
                        ["S", "Subjetivo", e.subjective],
                        ["O", "Objetivo", e.objective],
                        ["A", "Avaliação", e.assessment],
                        ["P", "Plano", e.plan],
                      ] as const
                    ).map(([letra, rotuloTexto, conteudo]) => (
                      <div key={letra} style={{ display: "flex", gap: "0.8rem" }}>
                        <span style={selo}>{letra}</span>
                        <div style={{ flex: 1 }}>
                          <p style={{ ...miudo, margin: "0 0 0.2rem" }}>{rotuloTexto}</p>
                          <p style={{ margin: 0, whiteSpace: "pre-line", lineHeight: 1.6 }}>
                            {conteudo || <span style={miudo}>—</span>}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {e.adendos.length > 0 && (
                    <div style={{ marginTop: "1.4rem" }}>
                      <p style={{ ...miudo, marginBottom: "0.4rem" }}>Adendos</p>
                      {e.adendos.map((a) => (
                        <p key={a.id} style={adendoBox}>
                          <span style={miudo}>{dataHora(a.created_at)}</span>
                          <br />
                          {a.text}
                        </p>
                      ))}
                    </div>
                  )}

                  <ResumoCompartilhado
                    personId={personId}
                    encontro={e}
                    pendente={pendente}
                    rodar={rodar}
                  />

                  <div style={{ display: "flex", gap: "0.8rem", marginTop: "1.2rem", flexWrap: "wrap" }}>
                    {!e.signed_at && (
                      <>
                        <button style={pilula} onClick={() => setEditando(e.id)}>
                          Editar rascunho
                        </button>
                        <button
                          style={botaoPrimario}
                          disabled={pendente}
                          onClick={() => {
                            if (
                              !confirm(
                                "Assinar torna este registro imutável. Correções depois disso só por adendo. Confirma?"
                              )
                            )
                              return;
                            rodar(() => assinarEncontro(personId, e.id), "Registro assinado.");
                          }}
                        >
                          Assinar
                        </button>
                      </>
                    )}
                    {e.signed_at && (
                      <NovoAdendo
                        personId={personId}
                        encounterId={e.id}
                        pendente={pendente}
                        rodar={rodar}
                      />
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

function EdicaoDeRascunho({
  personId,
  encontro,
  pendente,
  rodar,
  onFechar,
}: {
  personId: string;
  encontro: Encontro;
  pendente: boolean;
  rodar: Rodar;
  onFechar: () => void;
}) {
  const [valor, setValor] = useState<CamposEncontro>({
    occurred_at: encontro.occurred_at,
    modality: encontro.modality,
    duration_min: encontro.duration_min,
    subjective: encontro.subjective ?? "",
    objective: encontro.objective ?? "",
    assessment: encontro.assessment ?? "",
    plan: encontro.plan ?? "",
    tags: encontro.tags ?? [],
    shared_summary: encontro.shared_summary ?? "",
    appointment_id: encontro.appointment_id,
  });

  return (
    <FormularioEncontro
      valor={valor}
      onChange={setValor}
      pendente={pendente}
      onCancelar={onFechar}
      onSalvar={() =>
        rodar(async () => {
          const r = await atualizarEncontro(personId, encontro.id, valor);
          if (r.ok) onFechar();
          return r;
        }, "Rascunho atualizado.")
      }
    />
  );
}

function FormularioEncontro({
  valor,
  onChange,
  pendente,
  onSalvar,
  onCancelar,
}: {
  valor: CamposEncontro;
  onChange: (v: CamposEncontro) => void;
  pendente: boolean;
  onSalvar: () => void;
  onCancelar: () => void;
}) {
  const set = <K extends keyof CamposEncontro>(k: K, v: CamposEncontro[K]) =>
    onChange({ ...valor, [k]: v });

  return (
    <div style={{ ...cartao, borderColor: "rgba(90,155,147,0.35)" }}>
      <h2 style={subtitulo}>Registro em SOAP</h2>

      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        <label>
          <span style={rotulo}>Quando</span>
          <input
            type="datetime-local"
            style={campo}
            value={paraInputLocal(valor.occurred_at)}
            onChange={(ev) => set("occurred_at", new Date(ev.target.value).toISOString())}
          />
        </label>
        <label>
          <span style={rotulo}>Modalidade</span>
          <select
            style={campo}
            value={valor.modality}
            onChange={(ev) => set("modality", ev.target.value as "online" | "presencial")}
          >
            <option value="presencial">presencial</option>
            <option value="online">online</option>
          </select>
        </label>
        <label>
          <span style={rotulo}>Duração (min)</span>
          <input
            type="number"
            min={1}
            style={{ ...campo, width: 110 }}
            value={valor.duration_min ?? ""}
            onChange={(ev) => set("duration_min", ev.target.value ? +ev.target.value : null)}
          />
        </label>
        <label style={{ flex: 1, minWidth: 200 }}>
          <span style={rotulo}>Etiquetas (separadas por vírgula)</span>
          <input
            style={{ ...campo, width: "100%" }}
            value={valor.tags.join(", ")}
            onChange={(ev) =>
              set(
                "tags",
                ev.target.value
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean)
              )
            }
          />
        </label>
      </div>

      {(
        [
          ["subjective", "S · Subjetivo", "O que a pessoa relata, nas palavras dela."],
          ["objective", "O · Objetivo", "Exame físico, sinais, medidas."],
          ["assessment", "A · Avaliação", "Sua leitura clínica."],
          ["plan", "P · Plano", "Conduta, prescrição, retorno."],
        ] as const
      ).map(([chave, rotuloTexto, dica]) => (
        <label key={chave} style={{ display: "block", marginBottom: "1rem" }}>
          <span style={rotulo}>
            {rotuloTexto} — <span style={{ opacity: 0.7 }}>{dica}</span>
          </span>
          <textarea
            style={{ ...campo, width: "100%", minHeight: 90, resize: "vertical" }}
            value={valor[chave]}
            onChange={(ev) => set(chave, ev.target.value)}
          />
        </label>
      ))}

      <label style={{ display: "block", marginBottom: "1rem" }}>
        <span style={rotulo}>
          Resumo para o paciente —{" "}
          <span style={{ opacity: 0.7 }}>
            aparece no portal depois da assinatura. Deixe vazio para não compartilhar nada.
          </span>
        </span>
        <textarea
          style={{ ...campo, width: "100%", minHeight: 70, resize: "vertical" }}
          value={valor.shared_summary}
          onChange={(ev) => set("shared_summary", ev.target.value)}
        />
      </label>

      <div style={{ display: "flex", gap: "0.8rem" }}>
        <button style={botaoPrimario} disabled={pendente} onClick={onSalvar}>
          Salvar rascunho
        </button>
        <button style={pilula} disabled={pendente} onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function ResumoCompartilhado({
  personId,
  encontro,
  pendente,
  rodar,
}: {
  personId: string;
  encontro: Encontro;
  pendente: boolean;
  rodar: Rodar;
}) {
  const [texto, setTexto] = useState(encontro.shared_summary ?? "");
  const mudou = texto !== (encontro.shared_summary ?? "");

  return (
    <div style={{ marginTop: "1.4rem", paddingTop: "1rem", borderTop: "1px solid var(--glass-border)" }}>
      <p style={{ ...miudo, marginBottom: "0.4rem" }}>
        Resumo que o paciente lê no portal
        {!encontro.signed_at && " (só aparece depois da assinatura)"}
      </p>
      <textarea
        style={{ ...campo, width: "100%", minHeight: 60, resize: "vertical" }}
        value={texto}
        onChange={(ev) => setTexto(ev.target.value)}
      />
      {mudou && (
        <button
          style={{ ...pilula, marginTop: "0.6rem" }}
          disabled={pendente}
          onClick={() =>
            rodar(
              () => salvarResumoCompartilhado(personId, encontro.id, texto),
              "Resumo atualizado."
            )
          }
        >
          Salvar resumo
        </button>
      )}
    </div>
  );
}

function NovoAdendo({
  personId,
  encounterId,
  pendente,
  rodar,
}: {
  personId: string;
  encounterId: string;
  pendente: boolean;
  rodar: Rodar;
}) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");

  if (!aberto)
    return (
      <button style={pilula} onClick={() => setAberto(true)}>
        Acrescentar adendo
      </button>
    );

  return (
    <div style={{ width: "100%" }}>
      <p style={{ ...miudo, marginBottom: "0.4rem" }}>
        O registro assinado não muda. O adendo entra ao lado dele, datado.
      </p>
      <textarea
        style={{ ...campo, width: "100%", minHeight: 70, resize: "vertical" }}
        value={texto}
        onChange={(ev) => setTexto(ev.target.value)}
      />
      <div style={{ display: "flex", gap: "0.8rem", marginTop: "0.6rem" }}>
        <button
          style={botaoPrimario}
          disabled={pendente || !texto.trim()}
          onClick={() =>
            rodar(async () => {
              const r = await adicionarAdendo(personId, encounterId, texto);
              if (r.ok) {
                setTexto("");
                setAberto(false);
              }
              return r;
            }, "Adendo registrado.")
          }
        >
          Gravar adendo
        </button>
        <button style={pilula} onClick={() => setAberto(false)}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

/* ══════════════════════════ Exames ══════════════════════════ */

function AbaExames({
  personId,
  exames,
  pendente,
  rodar,
}: {
  personId: string;
  exames: Dados["exames"];
  pendente: boolean;
  rodar: Rodar;
}) {
  const [f, setF] = useState({
    collected_on: hojeISO(),
    name: "",
    value: "",
    unit: "",
    ref_range: "",
  });

  // Agrupado por exame para que a evolução de um marcador fique junta.
  const porNome = new Map<string, Dados["exames"]>();
  for (const e of exames) porNome.set(e.name, [...(porNome.get(e.name) ?? []), e]);

  return (
    <div style={{ display: "grid", gap: "1.2rem" }}>
      <div style={cartao}>
        <h2 style={subtitulo}>Lançar resultado</h2>
        <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <label>
            <span style={rotulo}>Coleta</span>
            <input
              type="date"
              style={campo}
              value={f.collected_on}
              onChange={(ev) => setF({ ...f, collected_on: ev.target.value })}
            />
          </label>
          <label style={{ flex: 1, minWidth: 180 }}>
            <span style={rotulo}>Exame</span>
            <input
              style={{ ...campo, width: "100%" }}
              placeholder="TSH, Ferritina, HbA1c…"
              value={f.name}
              onChange={(ev) => setF({ ...f, name: ev.target.value })}
            />
          </label>
          <label>
            <span style={rotulo}>Resultado</span>
            <input
              style={{ ...campo, width: 120 }}
              value={f.value}
              onChange={(ev) => setF({ ...f, value: ev.target.value })}
            />
          </label>
          <label>
            <span style={rotulo}>Unidade</span>
            <input
              style={{ ...campo, width: 100 }}
              value={f.unit}
              onChange={(ev) => setF({ ...f, unit: ev.target.value })}
            />
          </label>
          <label>
            <span style={rotulo}>Referência</span>
            <input
              style={{ ...campo, width: 140 }}
              placeholder="0,4 – 4,0"
              value={f.ref_range}
              onChange={(ev) => setF({ ...f, ref_range: ev.target.value })}
            />
          </label>
          <button
            style={botaoPrimario}
            disabled={pendente}
            onClick={() =>
              rodar(async () => {
                const r = await adicionarExame(personId, f);
                if (r.ok) setF({ ...f, name: "", value: "", unit: "", ref_range: "" });
                return r;
              }, "Resultado lançado.")
            }
          >
            Lançar
          </button>
        </div>
        <p style={{ ...miudo, marginTop: "0.8rem", marginBottom: 0 }}>
          O sistema guarda a medida e a faixa de referência. Ele não classifica, não pontua e
          não gera alerta — a leitura é sua.
        </p>
      </div>

      {exames.length === 0 && <p style={vazio}>Nenhum exame lançado.</p>}

      {[...porNome.entries()].map(([nome, lista]) => (
        <div key={nome} style={cartao}>
          <h3 style={{ ...subtitulo, marginBottom: "0.8rem" }}>{nome}</h3>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              {lista.map((e) => (
                <tr key={e.id} style={{ borderTop: "1px solid var(--glass-border)" }}>
                  <td style={celula}>{dataSimples(e.collected_on)}</td>
                  <td style={{ ...celula, fontSize: "1.05rem" }}>
                    {e.value ?? e.value_text ?? "—"}
                    {e.unit && <span style={miudo}> {e.unit}</span>}
                  </td>
                  <td style={{ ...celula, ...miudo }}>{e.ref_range ?? ""}</td>
                  <td style={{ ...celula, textAlign: "right" }}>
                    <ArquivoDoExame
                      personId={personId}
                      exameId={e.id}
                      caminho={e.source_file}
                      pendente={pendente}
                      rodar={rodar}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

function ArquivoDoExame({
  personId,
  exameId,
  caminho,
  pendente,
  rodar,
}: {
  personId: string;
  exameId: string;
  caminho: string | null;
  pendente: boolean;
  rodar: Rodar;
}) {
  const [enviando, setEnviando] = useState(false);

  if (caminho)
    return (
      <button
        style={linkBotao}
        disabled={pendente}
        onClick={() =>
          rodar(async () => {
            const r = await urlDoExame(personId, caminho);
            if (r.ok) window.open(r.url, "_blank", "noopener");
            return r;
          })
        }
      >
        ver arquivo
      </button>
    );

  return (
    <label style={{ ...linkBotao, cursor: "pointer" }}>
      {enviando ? "enviando…" : "anexar"}
      <input
        type="file"
        accept="application/pdf,image/*"
        hidden
        onChange={(ev) => {
          const arquivo = ev.target.files?.[0];
          if (!arquivo) return;
          const fd = new FormData();
          fd.set("arquivo", arquivo);
          fd.set("exameId", exameId);
          setEnviando(true);
          rodar(async () => {
            const r = await anexarArquivoDeExame(personId, fd);
            setEnviando(false);
            return r;
          }, "Arquivo anexado.");
        }}
      />
    </label>
  );
}

/* ══════════════════════════ Prescrições ══════════════════════════ */

function AbaPrescricoes({
  personId,
  prescricoes,
  pendente,
  rodar,
}: {
  personId: string;
  prescricoes: Dados["prescricoes"];
  pendente: boolean;
  rodar: Rodar;
}) {
  const [f, setF] = useState({ name: "", dose: "", frequency: "", started_on: hojeISO() });
  const ativas = prescricoes.filter((p) => p.active);
  const encerradas = prescricoes.filter((p) => !p.active);

  return (
    <div style={{ display: "grid", gap: "1.2rem" }}>
      <div style={cartao}>
        <h2 style={subtitulo}>Nova prescrição</h2>
        <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <label style={{ flex: 1, minWidth: 180 }}>
            <span style={rotulo}>Nome</span>
            <input
              style={{ ...campo, width: "100%" }}
              value={f.name}
              onChange={(ev) => setF({ ...f, name: ev.target.value })}
            />
          </label>
          <label>
            <span style={rotulo}>Dose</span>
            <input
              style={{ ...campo, width: 120 }}
              value={f.dose}
              onChange={(ev) => setF({ ...f, dose: ev.target.value })}
            />
          </label>
          <label>
            <span style={rotulo}>Frequência</span>
            <input
              style={{ ...campo, width: 160 }}
              placeholder="1x ao dia, à noite"
              value={f.frequency}
              onChange={(ev) => setF({ ...f, frequency: ev.target.value })}
            />
          </label>
          <label>
            <span style={rotulo}>Início</span>
            <input
              type="date"
              style={campo}
              value={f.started_on}
              onChange={(ev) => setF({ ...f, started_on: ev.target.value })}
            />
          </label>
          <button
            style={botaoPrimario}
            disabled={pendente}
            onClick={() =>
              rodar(async () => {
                const r = await adicionarPrescricao(personId, f);
                if (r.ok) setF({ name: "", dose: "", frequency: "", started_on: hojeISO() });
                return r;
              }, "Prescrição registrada.")
            }
          >
            Registrar
          </button>
        </div>
      </div>

      <div style={cartao}>
        <h3 style={subtitulo}>Em uso ({ativas.length})</h3>
        {ativas.length === 0 && <p style={vazio}>Nada em uso.</p>}
        {ativas.map((p) => (
          <div key={p.id} style={linha}>
            <div style={{ flex: 1 }}>
              <strong>{p.name}</strong>
              <p style={{ ...miudo, margin: 0 }}>
                {[p.dose, p.frequency].filter(Boolean).join(" · ") || "sem posologia registrada"}
                {p.started_on && ` · desde ${dataSimples(p.started_on)}`}
              </p>
            </div>
            <button
              style={linkBotao}
              disabled={pendente}
              onClick={() =>
                rodar(() => encerrarPrescricao(personId, p.id), "Prescrição encerrada.")
              }
            >
              encerrar
            </button>
          </div>
        ))}
      </div>

      {encerradas.length > 0 && (
        <div style={cartao}>
          <h3 style={subtitulo}>Encerradas</h3>
          {encerradas.map((p) => (
            <div key={p.id} style={linha}>
              <div style={{ flex: 1 }}>
                <span>{p.name}</span>
                <p style={{ ...miudo, margin: 0 }}>
                  {[p.dose, p.frequency].filter(Boolean).join(" · ")}
                  {p.ended_on && ` · até ${dataSimples(p.ended_on)}`}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════ Pré-consulta ══════════════════════════ */

function AbaAnamnese({ anamneses }: { anamneses: Dados["anamneses"] }) {
  if (anamneses.length === 0)
    return (
      <p style={vazio}>
        Nenhum formulário pré-consulta respondido. Ele é enviado por e-mail na primeira visita.
      </p>
    );

  return (
    <div style={{ display: "grid", gap: "1.2rem" }}>
      {anamneses.map((a) => (
        <div key={a.id} style={cartao}>
          <p style={{ ...miudo, marginTop: 0 }}>
            respondido em {a.submitted_at ? dataHora(a.submitted_at) : "—"}
          </p>
          {Object.entries(a.answers ?? {}).map(([id, resposta]) => (
            <div key={id} style={{ marginBottom: "1rem" }}>
              <p style={{ ...miudo, margin: "0 0 0.2rem" }}>{textoDaPergunta(id)}</p>
              <p style={{ margin: 0, whiteSpace: "pre-line", lineHeight: 1.6 }}>{resposta}</p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* ══════════════════════════ Relacionamento ══════════════════════════ */

function AbaRelacionamento({
  personId,
  interacoes,
  consultas,
  cadencia,
  pendente,
  rodar,
}: {
  personId: string;
  interacoes: Dados["interacoes"];
  consultas: Dados["consultas"];
  cadencia: Dados["cadencia"];
  pendente: boolean;
  rodar: Rodar;
}) {
  const [f, setF] = useState({
    type: "WHATSAPP",
    occurred_at: new Date().toISOString().slice(0, 16),
    notes: "",
  });

  return (
    <div style={{ display: "grid", gap: "1.2rem" }}>
      <div style={cartao}>
        <h2 style={subtitulo}>Cadência</h2>
        {cadencia ? (
          <p style={{ margin: 0 }}>
            {cadencia.frequency_days
              ? `a cada ${cadencia.frequency_days} dias`
              : "sem frequência definida"}
            {" · "}
            {cadencia.last_contact_at
              ? `último contato em ${dataCurta(cadencia.last_contact_at)}`
              : "sem contato registrado"}
            {cadencia.next_contact_at && ` · próximo em ${dataCurta(cadencia.next_contact_at)}`}
            {cadencia.status && (
              <>
                {" · "}
                <strong>{cadencia.status.toLowerCase().replace("_", " ")}</strong>
              </>
            )}
          </p>
        ) : (
          <p style={{ ...miudo, margin: 0 }}>
            Sem cadência. Ela nasce sozinha no primeiro contato registrado.
          </p>
        )}
      </div>

      <div style={cartao}>
        <h2 style={subtitulo}>Registrar contato</h2>
        <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <label>
            <span style={rotulo}>Tipo</span>
            <select
              style={campo}
              value={f.type}
              onChange={(ev) => setF({ ...f, type: ev.target.value })}
            >
              {["CONSULTA", "WHATSAPP", "EXAME", "LIGACAO", "EMAIL"].map((t) => (
                <option key={t} value={t}>
                  {t.toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span style={rotulo}>Quando</span>
            <input
              type="datetime-local"
              style={campo}
              value={f.occurred_at}
              onChange={(ev) => setF({ ...f, occurred_at: ev.target.value })}
            />
          </label>
          <label style={{ flex: 1, minWidth: 200 }}>
            <span style={rotulo}>Nota</span>
            <input
              style={{ ...campo, width: "100%" }}
              value={f.notes}
              onChange={(ev) => setF({ ...f, notes: ev.target.value })}
            />
          </label>
          <button
            style={botaoPrimario}
            disabled={pendente}
            onClick={() =>
              rodar(async () => {
                const r = await registrarInteracao(personId, {
                  ...f,
                  occurred_at: new Date(f.occurred_at).toISOString(),
                });
                if (r.ok) setF({ ...f, notes: "" });
                return r;
              }, "Contato registrado.")
            }
          >
            Registrar
          </button>
        </div>
      </div>

      <div style={cartao}>
        <h2 style={subtitulo}>Consultas</h2>
        {consultas.length === 0 && <p style={vazio}>Nenhuma consulta agendada até hoje.</p>}
        {consultas.map((c) => (
          <div key={c.id} style={linha}>
            <div style={{ flex: 1 }}>
              <strong>{dataHora(c.starts_at)}</strong>
              <p style={{ ...miudo, margin: 0 }}>
                {c.offer_id} · {c.modality} · {c.status}
                {c.is_first_visit && " · primeira visita"}
              </p>
              {c.patient_note && <p style={{ ...miudo, margin: "0.3rem 0 0" }}>“{c.patient_note}”</p>}
            </div>
          </div>
        ))}
      </div>

      <div style={cartao}>
        <h2 style={subtitulo}>Histórico de contato</h2>
        {interacoes.length === 0 && <p style={vazio}>Nada registrado.</p>}
        {interacoes.map((i) => (
          <div key={i.id} style={linha}>
            <div style={{ flex: 1 }}>
              <span style={tag}>{i.type.toLowerCase()}</span>{" "}
              <span style={miudo}>{dataCurta(i.occurred_at)}</span>
              {i.notes && <p style={{ margin: "0.3rem 0 0" }}>{i.notes}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════════ Estilos ══════════════════════════ */

const titulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "1.9rem",
  fontWeight: 400,
  margin: "0 0 0.3rem",
};
const subtitulo: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif",
  fontSize: "1.15rem",
  fontWeight: 400,
  margin: "0 0 1rem",
};
const cartao: React.CSSProperties = {
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 16,
  padding: "1.4rem 1.6rem",
  backdropFilter: "var(--glass-blur)",
};
const pilula: React.CSSProperties = {
  padding: "0.55rem 1.1rem",
  borderRadius: "var(--radius-pill)",
  border: "1px solid var(--glass-border)",
  background: "transparent",
  color: "var(--text-primary)",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.9rem",
};
const botaoPrimario: React.CSSProperties = {
  ...pilula,
  background: "rgba(90,155,147,0.22)",
  borderColor: "var(--accent-teal-light)",
  fontWeight: 600,
};
const campo: React.CSSProperties = {
  padding: "0.6rem 0.8rem",
  borderRadius: 10,
  border: "1px solid var(--glass-border)",
  background: "rgba(0,0,0,0.35)",
  color: "var(--text-primary)",
  fontSize: "0.95rem",
  fontFamily: "inherit",
};
const rotulo: React.CSSProperties = {
  display: "block",
  fontSize: "0.78rem",
  color: "var(--text-muted)",
  marginBottom: "0.35rem",
};
const miudo: React.CSSProperties = { fontSize: "0.84rem", color: "var(--text-muted)" };
const tag: React.CSSProperties = {
  padding: "0.15rem 0.55rem",
  borderRadius: "var(--radius-pill)",
  background: "rgba(90,155,147,0.2)",
  color: "var(--accent-teal-light)",
  fontSize: "0.7rem",
  fontWeight: 600,
};
const selo: React.CSSProperties = {
  width: 30,
  height: 30,
  flexShrink: 0,
  borderRadius: 9,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(255,255,255,0.06)",
  border: "1px solid var(--glass-border)",
  fontWeight: 700,
  fontSize: "0.85rem",
};
const avatar: React.CSSProperties = {
  width: 64,
  height: 64,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "linear-gradient(135deg, rgba(0,95,106,0.6), rgba(90,155,147,0.3))",
  border: "1px solid var(--glass-border)",
  fontFamily: "var(--font-playfair), serif",
  fontSize: "1.3rem",
};
const linha: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "1rem",
  padding: "0.8rem 0",
  borderTop: "1px solid var(--glass-border)",
};
const celula: React.CSSProperties = { padding: "0.6rem 0.4rem", textAlign: "left" };
const vazio: React.CSSProperties = { color: "var(--text-muted)", padding: "1.4rem 0" };
const linkBotao: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "var(--accent-orange)",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "0.85rem",
  textDecoration: "underline",
  padding: 0,
};
const adendoBox: React.CSSProperties = {
  background: "rgba(255,196,106,0.06)",
  border: "1px solid rgba(255,196,106,0.25)",
  borderRadius: 10,
  padding: "0.7rem 0.9rem",
  margin: "0 0 0.6rem",
  lineHeight: 1.6,
};
const caixaAlerta: React.CSSProperties = {
  background: "rgba(255,196,106,0.08)",
  border: "1px solid rgba(255,196,106,0.35)",
  borderRadius: 12,
  padding: "0.8rem 1rem",
  fontSize: "0.9rem",
  margin: 0,
};
const caixaErro: React.CSSProperties = {
  background: "rgba(224,85,85,0.1)",
  border: "1px solid rgba(224,85,85,0.4)",
  borderRadius: 12,
  padding: "0.8rem 1rem",
  fontSize: "0.9rem",
};
const caixaOk: React.CSSProperties = {
  background: "rgba(90,155,147,0.1)",
  border: "1px solid rgba(90,155,147,0.4)",
  borderRadius: 12,
  padding: "0.8rem 1rem",
  fontSize: "0.9rem",
};
const etiqueta = (estagio: string): React.CSSProperties => ({
  padding: "0.25rem 0.7rem",
  borderRadius: "var(--radius-pill)",
  fontSize: "0.75rem",
  fontWeight: 600,
  border: "1px solid var(--glass-border)",
  background:
    estagio === "ativo"
      ? "rgba(90,155,147,0.2)"
      : estagio === "agendado"
        ? "rgba(255,196,106,0.15)"
        : "rgba(255,255,255,0.06)",
  color: estagio === "ativo" ? "var(--accent-teal-light)" : "var(--text-secondary)",
});
