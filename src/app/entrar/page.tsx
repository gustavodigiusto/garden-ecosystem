import type { Metadata } from "next";
import FormularioLogin from "./FormularioLogin";

export const metadata: Metadata = {
  title: "Entrar · Garden",
  robots: { index: false, follow: false },
};

export default async function Entrar({
  searchParams,
}: {
  searchParams: Promise<{ de?: string }>;
}) {
  const { de } = await searchParams;
  return (
    <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
      <FormularioLogin destino={de ?? "/medico/agenda"} />
    </div>
  );
}
