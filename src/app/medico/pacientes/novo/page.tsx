import type { Metadata } from "next";
import { exigirMedico } from "@/lib/auth";
import FormularioPaciente from "./FormularioPaciente";

export const metadata: Metadata = {
  title: "Novo paciente · Garden",
  robots: { index: false, follow: false },
};

export default async function NovoPaciente() {
  await exigirMedico();
  return <FormularioPaciente />;
}
