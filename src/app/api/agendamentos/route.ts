import { agendamentoAberto, respostaAgendamentoFechado } from "@/lib/agendamento";
import { randomUUID } from "node:crypto";
import { serverDb, CONFLITO_DE_HORARIO } from "@/lib/supabase";
import { acharOferta } from "@/lib/ofertas";
import {
  enviarConfirmacao,
  enviarFormularioPreConsulta,
  type ResultadoEnvio,
} from "@/lib/email";

const VERSAO_DO_TEXTO_DE_CONSENTIMENTO = "2026-08-01";

type Corpo = {
  ofertaId?: string;
  modalidade?: string;
  inicio?: string;
  nome?: string;
  email?: string;
  telefone?: string;
  nascimento?: string;
  observacao?: string;
  consenteDadosSaude?: boolean;
  consenteMarketing?: boolean;
};

export async function POST(request: Request) {
  // Standby de 28/09. A recusa fica aqui, no servidor: esconder o botao
  // na tela nao impede um POST direto, e o repositorio e publico.
  if (!agendamentoAberto()) return respostaAgendamentoFechado();

  let c: Corpo;
  try {
    c = await request.json();
  } catch {
    return Response.json({ erro: "Corpo inválido." }, { status: 400 });
  }

  // ---- validação -------------------------------------------------
  const oferta = c.ofertaId ? acharOferta(c.ofertaId) : undefined;
  if (!oferta) return erro("Oferta inválida.");
  if (c.modalidade !== "online" && c.modalidade !== "presencial")
    return erro("Modalidade inválida.");
  if (!c.inicio || Number.isNaN(Date.parse(c.inicio)))
    return erro("Horário inválido.");
  if (!c.nome?.trim() || c.nome.trim().length < 3)
    return erro("Informe seu nome completo.");
  if (!c.email?.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(c.email))
    return erro("Informe um e-mail válido.");
  if (!c.telefone?.replace(/\D/g, "") || c.telefone.replace(/\D/g, "").length < 10)
    return erro("Informe um telefone com DDD.");

  // O consentimento de dados de saúde é a base do atendimento e não é
  // opcional. O de marketing é separado de propósito: consentimento
  // agrupado é frágil (04-juridico-conformidade.md §5).
  if (c.consenteDadosSaude !== true)
    return erro("É necessário concordar com o tratamento dos seus dados para atendimento.");

  const inicio = new Date(c.inicio);
  const fim = new Date(inicio.getTime() + oferta.duracaoMin * 60_000);

  if (inicio.getTime() < Date.now() + 12 * 3600_000)
    return erro("Esse horário não está mais disponível para agendamento.");

  const email = c.email.trim().toLowerCase();
  const db = serverDb();
  const core = db.schema("core");
  const scheduling = db.schema("scheduling");
  const crm = db.schema("crm");

  try {
    // ---- pessoa: reaproveita se já existe ------------------------
    const { data: existente, error: eBusca } = await core
      .from("person")
      .select("id, stage")
      .eq("email", email)
      .maybeSingle();
    if (eBusca) throw eBusca;

    let personId = existente?.id as string | undefined;
    let primeiraVez = true;

    if (personId) {
      const { count } = await scheduling
        .from("appointment")
        .select("*", { count: "exact", head: true })
        .eq("person_id", personId)
        .in("status", ["confirmado", "realizado"]);
      primeiraVez = (count ?? 0) === 0;

      await core
        .from("person")
        .update({
          phone: c.telefone!.trim(),
          birth_date: c.nascimento || null,
          stage: existente!.stage === "lead" ? "agendado" : existente!.stage,
        })
        .eq("id", personId);
    } else {
      const { data: nova, error: eNova } = await core
        .from("person")
        .insert({
          full_name: c.nome!.trim(),
          email,
          phone: c.telefone!.trim(),
          birth_date: c.nascimento || null,
          // Nasce como 'lead' e só vira 'agendado' depois que o
          // agendamento entra. Sem isso, quem tenta e esbarra num
          // horário já tomado fica na base marcado como agendado
          // sem nunca ter agendado.
          stage: "lead",
          source: "site",
          // Origem descritiva, não chave. O índice único de
          // `source_detail` vale só para chaves de importação
          // com prefixo 'caretracker:' — ver migração 0009.
          source_detail: "agendar",
        })
        .select("id")
        .single();
      if (eNova) throw eNova;
      personId = nova.id;
    }

    // ---- consentimentos: um registro por finalidade --------------
    const consentimentos = [
      { person_id: personId, purpose: "dados_saude", granted: true },
      { person_id: personId, purpose: "termos_de_uso", granted: true },
      {
        person_id: personId,
        purpose: "comunicacao_marketing",
        granted: c.consenteMarketing === true,
      },
    ].map((x) => ({ ...x, text_version: VERSAO_DO_TEXTO_DE_CONSENTIMENTO }));

    const { error: eCons } = await core.from("consent").insert(consentimentos);
    if (eCons) throw eCons;

    // ---- agendamento --------------------------------------------
    const { data: ag, error: eAg } = await scheduling
      .from("appointment")
      .insert({
        person_id: personId,
        starts_at: inicio.toISOString(),
        ends_at: fim.toISOString(),
        modality: c.modalidade,
        offer_id: oferta.id,
        price_cents: oferta.preco * 100,
        payment_status: "nao_aplicavel", // pagamento na consulta (v1)
        status: "confirmado",
        is_first_visit: primeiraVez,
        patient_note: c.observacao?.trim() || null,
      })
      .select("id")
      .single();

    if (eAg) {
      // A restrição de exclusão do banco é quem garante que dois
      // cliques simultâneos não reservem o mesmo horário.
      if (eAg.code === CONFLITO_DE_HORARIO) {
        return Response.json(
          {
            erro: "Esse horário acabou de ser reservado por outra pessoa. Escolha outro.",
            conflito: true,
          },
          { status: 409 }
        );
      }
      throw eAg;
    }

    // Agendamento entrou: agora sim a pessoa está agendada.
    await core.from("person").update({ stage: "agendado" }).eq("id", personId);

    // ---- cadência de follow-up ----------------------------------
    await crm
      .from("relationship")
      .upsert({ person_id: personId, frequency_days: 15 }, { onConflict: "person_id" });

    await core.from("domain_events").insert({
      event_type: "agendamento.criado",
      person_id: personId,
      actor: "site",
      payload: {
        appointment_id: ag.id,
        oferta: oferta.id,
        modalidade: c.modalidade,
        inicio: inicio.toISOString(),
        primeira_vez: primeiraVez,
      },
    });

    // ---- e-mails -------------------------------------------------
    // A consulta JÁ está gravada. Daqui para baixo, nada pode
    // derrubar a resposta de sucesso: o e-mail é entrega, não
    // transação. Se falhar, fica registrado no log de eventos e
    // você reenvia — o paciente já tem a tela de confirmação.
    const confirmacao = await enviarConfirmacao({
      nome: c.nome!.trim(),
      email,
      inicio,
      fim,
      modalidade: c.modalidade,
      ofertaNome: oferta.nome,
      preco: oferta.preco,
      agendamentoId: ag.id,
    });

    let preConsulta: ResultadoEnvio | null = null;
    if (primeiraVez) {
      const token = randomUUID().replace(/-/g, "");
      // Expira no dia seguinte à consulta, não em prazo fixo: quem
      // agenda com 60 dias de antecedência precisa do link válido
      // até lá.
      const expira = new Date(fim.getTime() + 86_400_000);

      const { error: eForm } = await db.schema("clinical").from("intake_form").insert({
        person_id: personId,
        appointment_id: ag.id,
        token,
        expires_at: expira.toISOString(),
      });

      if (eForm) {
        console.error("intake_form:", descreverErro(eForm));
      } else {
        preConsulta = await enviarFormularioPreConsulta({
          nome: c.nome!.trim(),
          email,
          token,
          inicio,
        });
      }
    }

    await core.from("domain_events").insert({
      event_type: "agendamento.email_enviado",
      person_id: personId,
      actor: "sistema",
      payload: {
        appointment_id: ag.id,
        confirmacao,
        pre_consulta: preConsulta,
      },
    });

    return Response.json({
      ok: true,
      agendamentoId: ag.id,
      primeiraVez,
      inicio: inicio.toISOString(),
    });
  } catch (e) {
    // O erro do Supabase é um objeto simples, não um Error: `String(e)`
    // devolvia "[object Object]" e engolia o diagnóstico.
    console.error("agendamento:", descreverErro(e));
    return Response.json(
      { erro: "Não foi possível concluir o agendamento. Tente novamente." },
      { status: 500 }
    );
  }
}

function descreverErro(e: unknown): string {
  if (e instanceof Error) return `${e.name}: ${e.message}`;
  if (e && typeof e === "object") {
    const o = e as Record<string, unknown>;
    return [o.code && `[${o.code}]`, o.message, o.details, o.hint]
      .filter(Boolean)
      .join(" | ");
  }
  return String(e);
}

function erro(mensagem: string) {
  return Response.json({ erro: mensagem }, { status: 400 });
}
