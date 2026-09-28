/**
 * Interruptor do agendamento público.
 *
 * Decisão de 28/09/2026: o agendamento online entra em standby. Por
 * enquanto, marcar consulta acontece **só por contato direto** com o
 * Dr. Gustavo ou a equipe — o visitante não agenda e não vê a agenda.
 *
 * Isto NÃO é o mesmo que a falha do Google Calendar (achado A1 da
 * auditoria, `docs/14-auditoria-garden-os.md`). Lá o site escondia
 * horários por defeito e dizia "tente de novo em alguns minutos";
 * aqui ele fecha de propósito e diz para onde ir. A diferença é o
 * que o visitante entende — e se ele volta.
 *
 * FECHADO É O PADRÃO. Sem a variável, o agendamento fica fechado:
 * um ambiente novo, um `.env` esquecido ou um build sem configuração
 * não reabre a agenda sozinho. Para reabrir é preciso dizer
 * explicitamente `NEXT_PUBLIC_AGENDAMENTO_ABERTO=true` e publicar —
 * variável só entra em vigor no build seguinte.
 *
 * É `NEXT_PUBLIC_` porque a interface precisa do mesmo valor que o
 * servidor: não é segredo, é estado de negócio. Mas a recusa de
 * verdade mora nas rotas de API — quem tenta um POST direto tem que
 * ser barrado no servidor, não pela tela.
 */
export function agendamentoAberto(): boolean {
  return process.env.NEXT_PUBLIC_AGENDAMENTO_ABERTO === "true";
}

/** Resposta padrão das rotas de API quando o agendamento está fechado. */
export function respostaAgendamentoFechado(): Response {
  return Response.json(
    {
      erro:
        "O agendamento online está temporariamente fechado. " +
        "Para marcar uma consulta, fale direto com a nossa equipe.",
      agendamentoFechado: true,
    },
    { status: 503 }
  );
}
