import { redirect } from "next/navigation";

/**
 * O quiz de onboarding de abril foi aposentado em 11/08/2026.
 *
 * Ele gravava em localStorage e não alimentava nada. Seus dois papéis
 * foram assumidos por páginas reais:
 *   - captação  → /mapa (o mapa rápido de estilo de vida, com lead
 *                 identificado e devolutiva que nomeia a lacuna)
 *   - anamnese  → /pre-consulta/[token], enviada por e-mail após o
 *                 agendamento, gravando em clinical.intake_form
 *
 * A rota permanece como redirect porque há links antigos apontando
 * para cá (navbar de abril, materiais já divulgados).
 */
export default function Onboarding() {
  redirect("/mapa");
}
