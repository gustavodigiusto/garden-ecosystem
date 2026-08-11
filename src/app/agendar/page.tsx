import type { Metadata } from "next";
import FluxoAgendamento from "./FluxoAgendamento";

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
  return (
    <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
      <FluxoAgendamento ofertaInicial={oferta} />
    </div>
  );
}
