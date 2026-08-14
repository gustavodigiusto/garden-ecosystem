/**
 * Leitura free/busy do Google Calendar — uma direção só.
 *
 * Este é o único ponto onde agendas caseiras quebram confiança: você
 * tem um compromisso pessoal às 15h de terça, o site não sabe, e vende
 * o horário (03-agenda.md §5). A solução: antes de exibir as vagas,
 * consultamos os períodos OCUPADOS dos seus calendários e removemos
 * qualquer vaga que colida.
 *
 * O Garden nunca escreve no Google — escopo calendar.readonly, e
 * mesmo assim só o endpoint freeBusy, que devolve intervalos sem
 * título nem detalhe do compromisso.
 *
 * Sem dependência: OAuth por HTTP direto, como o e-mail (email.ts).
 */

const CLIENT_ID = process.env.GOOGLE_CALENDAR_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.GOOGLE_CALENDAR_REFRESH_TOKEN;
// Vários calendários separados por vírgula; 'primary' é o principal.
const CALENDARIOS = (process.env.GOOGLE_CALENDAR_IDS ?? "primary")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

/**
 * Integração desligada = variáveis ausentes. Nesse caso os horários
 * saem sem o filtro (comportamento anterior à integração). Ligada e
 * FALHANDO é outra história: quem chama deve esconder os horários.
 */
export function googleConfigurado(): boolean {
  return !!(CLIENT_ID && CLIENT_SECRET && REFRESH_TOKEN);
}

/* ---------------- access token ---------------- */

let tokenCache: { token: string; expiraEm: number } | null = null;

async function accessToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiraEm) return tokenCache.token;

  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: CLIENT_ID!,
      client_secret: CLIENT_SECRET!,
      refresh_token: REFRESH_TOKEN!,
      grant_type: "refresh_token",
    }),
  });

  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    throw new Error(
      `Google OAuth falhou (HTTP ${r.status}): ${j.error ?? "sem detalhe"} ${j.error_description ?? ""}`
    );
  }

  // 60s de folga para não usar um token à beira de expirar
  tokenCache = {
    token: j.access_token,
    expiraEm: Date.now() + (Number(j.expires_in ?? 3600) - 60) * 1000,
  };
  return tokenCache.token;
}

/* ---------------- free/busy ---------------- */

export type Ocupado = { inicio: number; fim: number };

// Cache de 5 minutos por janela consultada (03-agenda §5). Em
// serverless o cache é por instância — ainda assim corta a maior
// parte das chamadas repetidas do calendário público.
let busyCache: { chave: string; ate: number; ocupado: Ocupado[] } | null = null;

export async function periodosOcupados(
  timeMinIso: string,
  timeMaxIso: string
): Promise<Ocupado[]> {
  const chave = `${timeMinIso}|${timeMaxIso}`;
  if (busyCache && busyCache.chave === chave && Date.now() < busyCache.ate) {
    return busyCache.ocupado;
  }

  const token = await accessToken();
  const r = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      timeMin: timeMinIso,
      timeMax: timeMaxIso,
      items: CALENDARIOS.map((id) => ({ id })),
    }),
  });

  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`freeBusy HTTP ${r.status}: ${j.error?.message ?? ""}`);

  const ocupado: Ocupado[] = [];
  for (const id of CALENDARIOS) {
    const cal = j.calendars?.[id];
    // Calendário inacessível não é "livre" — é erro. Falha fechada.
    if (!cal || cal.errors?.length) {
      throw new Error(`freeBusy: calendário "${id}" inacessível`);
    }
    for (const b of cal.busy ?? []) {
      ocupado.push({ inicio: Date.parse(b.start), fim: Date.parse(b.end) });
    }
  }

  busyCache = { chave, ate: Date.now() + 5 * 60_000, ocupado };
  return ocupado;
}

/** Remove os horários que colidem com qualquer período ocupado. */
export function removerColisoes<T extends { inicio: string; fim: string }>(
  horarios: T[],
  ocupado: Ocupado[]
): T[] {
  if (ocupado.length === 0) return horarios;
  return horarios.filter((h) => {
    const ini = Date.parse(h.inicio);
    const fim = Date.parse(h.fim);
    return !ocupado.some((o) => ini < o.fim && o.inicio < fim);
  });
}
