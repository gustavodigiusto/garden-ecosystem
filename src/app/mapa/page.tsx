import type { Metadata } from "next";
import { MEDICO } from "@/lib/ofertas";
import MapaEstiloDeVida from "./MapaEstiloDeVida";

export const metadata: Metadata = {
  title: "Mapa rápido de estilo de vida · Garden",
  description:
    "12 perguntas sobre sono, movimento, alimentação e estresse. Descubra qual pilar está cobrando mais da sua energia.",
};

export default function Mapa() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
      <MapaEstiloDeVida />
      <p
        style={{
          color: "var(--text-muted)",
          fontSize: "0.82rem",
          marginTop: "2.5rem",
          maxWidth: 640,
          textAlign: "center",
          lineHeight: 1.7,
        }}
      >
        O mapa é um retrato de hábitos, não um diagnóstico. Ele não substitui
        consulta médica. {MEDICO.nome} — {MEDICO.crm}.
      </p>
    </div>
  );
}
