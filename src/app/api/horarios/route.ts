import { serverDb } from "@/lib/supabase";

/**
 * Horários livres para o calendário público.
 *
 * Usa scheduling.free_slots(), que é SECURITY DEFINER e devolve apenas
 * instantes — nunca quem reservou. Por isso é seguro expor sem sessão.
 *
 * A camada do Google Calendar entra aqui, entre o banco e a resposta:
 * se a consulta free/busy falhar, ESCONDEMOS os horários em vez de
 * arriscar vender um que já está ocupado (03-agenda.md §5).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const de = url.searchParams.get("de");
  const ate = url.searchParams.get("ate");
  const modalidade = url.searchParams.get("modalidade");

  if (!de || !ate || !modalidade) {
    return Response.json(
      { erro: "Parâmetros de, ate e modalidade são obrigatórios." },
      { status: 400 }
    );
  }
  if (modalidade !== "online" && modalidade !== "presencial") {
    return Response.json({ erro: "Modalidade inválida." }, { status: 400 });
  }

  const db = serverDb();
  const { data, error } = await db.schema("scheduling").rpc("free_slots", {
    p_from: de,
    p_to: ate,
    p_modality: modalidade,
  });

  if (error) {
    console.error("free_slots:", error.message);
    return Response.json(
      { erro: "Não foi possível carregar os horários." },
      { status: 500 }
    );
  }

  type Slot = { slot_start: string; slot_end: string };
  const horarios = ((data ?? []) as Slot[]).map((s) => ({
    inicio: s.slot_start,
    fim: s.slot_end,
  }));

  return Response.json({ horarios });
}
