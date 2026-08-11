import { redirect } from "next/navigation";
import { sessaoAtual } from "@/lib/auth";
import PatientShell from "./PatientShell";

/**
 * O portal do paciente ainda mostra dados FICTÍCIOS (protótipo de
 * abril). Até a Fase 3 ligá-lo ao banco real, ele fica atrás de
 * login — decisão de 11/08/2026: um paciente real não pode cair no
 * prontuário de uma pessoa inventada achando que o sistema é isso.
 *
 * Hoje só o médico tem login, então na prática esta área virou
 * pré-visualização interna.
 */
export default async function PatientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/entrar?de=/dashboard");
  return <PatientShell>{children}</PatientShell>;
}
