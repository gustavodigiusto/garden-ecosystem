import type { Metadata } from "next";
import FluxoAgendamento from "./FluxoAgendamento";
import EmStandby from "./EmStandby";
import { agendamentoAberto } from "@/lib/agendamento";

export const metadata: Metadata = {
  title: "Agendar consulta · Garden",
  description: "Agende sua consulta com o Dr. Gustavo Di Giusto.",
};

export default async function Agendar({
  searchParams,
}: {
  searchParams: Promise<{ oferta?: string }>;
}) {
  const { oferta } = await searchParams;

  // Standby de 28/09: o fluxo não roda. Decidir aqui, no servidor,
  // evita o flash do primeiro passo antes do /api/horarios recusar.
  if (!agendamentoAberto()) return <EmStandby oferta={oferta} />;

  return (
    <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
      <FluxoAgendamento ofertaInicial={oferta} />
    </div>
  );
}
