import { agendamentoAberto, respostaAgendamentoFechado } from "@/lib/agendamento";
import { serverDb } from "@/lib/supabase";

/**
 * Lista de espera — o que aparece quando a agenda está cheia.
 *
 * A notificação de vaga é DISPARADA POR VOCÊ, nunca automaticamente:
 * quem está na fila há duas semanas merece um contato seu, não um
 * e-mail robótico (03-agenda.md §4.4).
 */
export async function POST(request: Request) {
  // Standby de 28/09: sem agenda no site, nao ha vaga para esperar.
  // Entrar numa lista e uma promessa de retorno que nao vamos cumprir
  // por enquanto — melhor mandar a pessoa conversar.
  if (!agendamentoAberto()) return respostaAgendamentoFechado();

  let c: { nome?: string; email?: string; preferencia?: string; ofertaId?: string; modalidade?: string };
  try {
    c = await request.json();
  } catch {
    return Response.json({ erro: "Corpo inválido." }, { status: 400 });
  }

  if (!c.nome?.trim() || !c.email?.trim())
    return Response.json({ erro: "Nome e e-mail são obrigatórios." }, { status: 400 });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(c.email))
    return Response.json({ erro: "E-mail inválido." }, { status: 400 });

  const email = c.email.trim().toLowerCase();
  const db = serverDb();
  const core = db.schema("core");

  try {
    const { data: existente } = await core
      .from("person")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    let personId = existente?.id as string | undefined;

    if (!personId) {
      const { data: nova, error } = await core
        .from("person")
        .insert({
          full_name: c.nome.trim(),
          email,
          stage: "lead",
          source: "site",
          source_detail: "lista-de-espera",
        })
        .select("id")
        .single();
      if (error) throw error;
      personId = nova.id;
    }

    const { error: eFila } = await db.schema("scheduling").from("waitlist").insert({
      person_id: personId,
      offer_id: c.ofertaId ?? "indefinido",
      modality: c.modalidade ?? null,
      preference: c.preferencia?.trim() || null,
    });
    if (eFila) throw eFila;

    await core.from("domain_events").insert({
      event_type: "lista_de_espera.entrou",
      person_id: personId,
      actor: "site",
      payload: { oferta: c.ofertaId, modalidade: c.modalidade },
    });

    return Response.json({ ok: true });
  } catch (e) {
    console.error("lista-de-espera:", e instanceof Error ? e.message : e);
    return Response.json({ erro: "Não foi possível registrar." }, { status: 500 });
  }
}
