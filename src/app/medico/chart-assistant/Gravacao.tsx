"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ChartAssistant from "@/components/ChartAssistant";
import { criarEncontro } from "../prontuario/[id]/acoes";

type Contexto = React.ComponentProps<typeof ChartAssistant>["patient"];

/**
 * Ponte entre o gravador e o banco.
 *
 * O SOAP gerado entra como RASCUNHO e o médico é levado ao prontuário
 * para conferir e assinar. Gravar já assinado seria deixar a IA
 * assinando registro clínico — que é exatamente o que não pode
 * acontecer.
 */
export default function Gravacao({
  personId,
  contexto,
}: {
  personId: string;
  contexto: Contexto;
}) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  return (
    <div style={{ width: "100%" }}>
      {erro && (
        <p
          style={{
            background: "rgba(224,85,85,0.1)",
            border: "1px solid rgba(224,85,85,0.4)",
            borderRadius: 12,
            padding: "0.8rem 1rem",
            fontSize: "0.9rem",
            marginBottom: "1rem",
          }}
        >
          {erro} — a transcrição continua na tela, não feche a página.
        </p>
      )}

      <ChartAssistant
        patient={contexto}
        isOpen
        isStandalone
        onClose={() => router.push(`/medico/prontuario/${personId}`)}
        onConsultationComplete={async (consulta) => {
          if (salvando) return;
          setSalvando(true);
          setErro(null);

          const minutos = parseInt(consulta.duration, 10);
          const r = await criarEncontro(personId, {
            occurred_at: new Date().toISOString(),
            modality: consulta.type.toLowerCase() === "online" ? "online" : "presencial",
            duration_min: Number.isFinite(minutos) && minutos > 0 ? minutos : null,
            subjective: consulta.subjective,
            objective: consulta.objective,
            assessment: consulta.assessment,
            plan: consulta.plan,
            tags: [...consulta.tags, "chart-assistant"],
            shared_summary: "",
            appointment_id: null,
          });

          setSalvando(false);
          if (!r.ok) {
            setErro(r.erro);
            return;
          }
          router.push(`/medico/prontuario/${personId}`);
        }}
      />
    </div>
  );
}
