import { agendamentoAberto, respostaAgendamentoFechado } from "@/lib/agendamento";
import { serverDb } from "@/lib/supabase";
import {
  googleConfigurado,
  periodosOcupados,
  removerColisoes,
} from "@/lib/googleCalendar";

/**
 * Horários livres para o calendário público.
 *
 * Usa scheduling.free_slots(), que é SECURITY DEFINER e devolve apenas
 * instantes — nunca quem reservou. Por isso é seguro expor sem sessão.
 *
 * A camada do Google Calendar entra aqui, entre o banco e a resposta.
 * Três modos, e a diferença importa:
 *   - não configurado  → horários saem sem o filtro (integração off)
 *   - configurado e ok → colisões com compromissos pessoais somem
 *   - configurado e FALHANDO → 500, nenhum horário exibido. Falha
 *     fechada: melhor não mostrar nada do que vender um horário em
 *     que você tem médico marcado (03-agenda.md §5).
 */
export async function GET(request: Request) {
  // Standby de 28/09: nao exibir agenda. Antes de qualquer consulta ao
  // banco — nem o formato dos horarios deve vazar enquanto esta fechado.
  if (!agendamentoAberto()) return respostaAgendamentoFechado();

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
  let horarios = ((data ?? []) as Slot[]).map((s) => ({
    inicio: s.slot_start,
    fim: s.slot_end,
  }));

  if (googleConfigurado() && horarios.length > 0) {
    try {
      const ocupado = await periodosOcupados(
        `${de}T00:00:00-03:00`,
        `${ate}T23:59:59-03:00`
      );
      horarios = removerColisoes(horarios, ocupado);
    } catch (e) {
      console.error(
        "google free/busy:",
        e instanceof Error ? e.message : String(e)
      );
      return Response.json(
        { erro: "Não foi possível carregar os horários." },
        { status: 500 }
      );
    }
  }

  return Response.json({ horarios });
}
