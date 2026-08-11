import { serverDb } from "@/lib/supabase";

/**
 * Recebe as respostas da anamnese pré-consulta.
 *
 * O token é a única credencial: quem tem o link responde. Por isso ele
 * é aleatório, de uso único e expira. Não há sessão nem senha — pedir
 * cadastro antes da primeira consulta é atrito que ninguém atravessa.
 */
export async function POST(request: Request) {
  let c: { token?: string; respostas?: Record<string, string> };
  try {
    c = await request.json();
  } catch {
    return Response.json({ erro: "Corpo inválido." }, { status: 400 });
  }

  if (!c.token || typeof c.token !== "string")
    return Response.json({ erro: "Link inválido." }, { status: 400 });
  if (!c.respostas || typeof c.respostas !== "object")
    return Response.json({ erro: "Respostas inválidas." }, { status: 400 });

  const db = serverDb();
  const clinical = db.schema("clinical");

  const { data: form, error: eBusca } = await clinical
    .from("intake_form")
    .select("id, person_id, submitted_at, expires_at")
    .eq("token", c.token)
    .maybeSingle();

  if (eBusca) {
    console.error("pre-consulta:", eBusca.message);
    return Response.json({ erro: "Erro ao localizar o formulário." }, { status: 500 });
  }
  if (!form) return Response.json({ erro: "Link inválido." }, { status: 404 });
  if (form.submitted_at)
    return Response.json({ erro: "Este formulário já foi respondido." }, { status: 409 });
  if (new Date(form.expires_at) < new Date())
    return Response.json({ erro: "Este link expirou." }, { status: 410 });

  // Guarda o que a pessoa escreveu, sem interpretar nada.
  const limpas = Object.fromEntries(
    Object.entries(c.respostas)
      .filter(([, v]) => typeof v === "string" && v.trim().length > 0)
      .map(([k, v]) => [k, String(v).trim().slice(0, 4000)])
  );

  const { error: eGrava } = await clinical
    .from("intake_form")
    .update({ answers: limpas, submitted_at: new Date().toISOString() })
    .eq("id", form.id);

  if (eGrava) {
    console.error("pre-consulta:", eGrava.message);
    return Response.json({ erro: "Não foi possível salvar." }, { status: 500 });
  }

  await db.schema("core").from("domain_events").insert({
    event_type: "pre_consulta.respondida",
    person_id: form.person_id,
    actor: "paciente",
    payload: { intake_form_id: form.id, campos: Object.keys(limpas).length },
  });

  return Response.json({ ok: true });
}
