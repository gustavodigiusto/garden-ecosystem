import { serverDb } from "@/lib/supabase";

const VERSAO_DO_TEXTO_DE_CONSENTIMENTO = "2026-08-11";

/**
 * Captura o lead do mapa de estilo de vida.
 *
 * A campanha c2 do garden-business existe para isto: converter
 * audiência acumulada em lead IDENTIFICADO, sem gastar mídia.
 * As respostas vão para core.domain_events (append-only) — não há
 * tabela própria porque isto é dado de funil, não registro clínico.
 */
export async function POST(request: Request) {
  let c: {
    nome?: string;
    email?: string;
    consenteMarketing?: boolean;
    respostas?: Record<string, number>;
    pilares?: Record<string, number>;
    lacuna?: string;
  };
  try {
    c = await request.json();
  } catch {
    return Response.json({ erro: "Corpo inválido." }, { status: 400 });
  }

  if (!c.nome?.trim() || c.nome.trim().length < 2)
    return Response.json({ erro: "Nome inválido." }, { status: 400 });
  if (!c.email || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(c.email))
    return Response.json({ erro: "E-mail inválido." }, { status: 400 });

  const email = c.email.trim().toLowerCase();
  const db = serverDb();
  const core = db.schema("core");

  try {
    const { data: existente, error: eBusca } = await core
      .from("person")
      .select("id, stage")
      .eq("email", email)
      .maybeSingle();
    if (eBusca) throw eBusca;

    let personId = existente?.id as string | undefined;

    if (!personId) {
      const { data: nova, error: eNova } = await core
        .from("person")
        .insert({
          full_name: c.nome.trim(),
          email,
          stage: "lead",
          source: "site",
          source_detail: "mapa",
        })
        .select("id")
        .single();
      if (eNova) throw eNova;
      personId = nova.id;
    }
    // Pessoa que já existe mantém o estágio: paciente ativo que faz
    // o mapa não vira lead de novo.

    await core.from("consent").insert(
      [
        { person_id: personId, purpose: "dados_saude", granted: true },
        {
          person_id: personId,
          purpose: "comunicacao_marketing",
          granted: c.consenteMarketing === true,
        },
      ].map((x) => ({ ...x, text_version: VERSAO_DO_TEXTO_DE_CONSENTIMENTO }))
    );

    await core.from("domain_events").insert({
      event_type: "mapa.respondido",
      person_id: personId,
      actor: "site",
      payload: {
        respostas: c.respostas ?? {},
        pilares: c.pilares ?? {},
        lacuna: c.lacuna ?? null,
      },
    });

    return Response.json({ ok: true });
  } catch (e) {
    const msg =
      e instanceof Error
        ? e.message
        : typeof e === "object" && e
          ? JSON.stringify(e)
          : String(e);
    console.error("mapa:", msg);
    // O cliente mostra a devolutiva mesmo assim — mas registramos.
    return Response.json({ erro: "Não foi possível registrar." }, { status: 500 });
  }
}
