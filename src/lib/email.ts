import { gerarIcs } from "./ics";
import { MEDICO, FUSO } from "./ofertas";

/**
 * Envio transacional via Resend, por HTTP direto — sem dependência.
 *
 * REGRA QUE GOVERNA ESTE ARQUIVO: falha de e-mail NUNCA derruba o
 * agendamento. Quando estas funções são chamadas, a consulta já está
 * gravada no banco. O e-mail é entrega, não transação: se falhar,
 * registramos e seguimos. O paciente tem a tela de confirmação.
 */

const API = "https://api.resend.com/emails";
const CHAVE = process.env.RESEND_API_KEY;
const REMETENTE =
  process.env.EMAIL_REMETENTE ?? "Garden <onboarding@resend.dev>";
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export type ResultadoEnvio =
  | { enviado: true; id: string }
  | { enviado: false; motivo: string };

type Anexo = { filename: string; content: string };

async function enviar(
  para: string,
  assunto: string,
  html: string,
  anexos?: Anexo[]
): Promise<ResultadoEnvio> {
  if (!CHAVE) {
    // Sem chave configurada o sistema continua funcionando: o
    // agendamento entra e o e-mail fica registrado como pendente.
    console.warn(`[email] RESEND_API_KEY ausente — não enviado: "${assunto}" para ${para}`);
    return { enviado: false, motivo: "RESEND_API_KEY não configurada" };
  }

  try {
    const r = await fetch(API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CHAVE}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: REMETENTE,
        to: [para],
        subject: assunto,
        html,
        ...(anexos?.length ? { attachments: anexos } : {}),
      }),
    });

    const corpo = await r.json().catch(() => ({}));
    if (!r.ok) {
      const motivo = corpo?.message ?? `HTTP ${r.status}`;
      console.error(`[email] falha ao enviar "${assunto}":`, motivo);
      return { enviado: false, motivo };
    }
    return { enviado: true, id: corpo.id };
  } catch (e) {
    const motivo = e instanceof Error ? e.message : String(e);
    console.error(`[email] erro de rede em "${assunto}":`, motivo);
    return { enviado: false, motivo };
  }
}

/* ---------------------------------------------------------------- */

function fmtData(d: Date): string {
  return d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: FUSO,
  });
}

function fmtHora(d: Date): string {
  return d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: FUSO,
  });
}

/** Molde claro de propósito: e-mail escuro quebra em vários clientes. */
function molde(titulo: string, corpo: string): string {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
  <tr><td style="height:4px;background:#FF8B45;"></td></tr>
  <tr><td style="padding:36px 36px 8px;">
    <p style="margin:0 0 24px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:#8a8a85;">Garden</p>
    <h1 style="margin:0 0 20px;font-size:24px;line-height:1.3;font-weight:600;color:#1a1a18;">${titulo}</h1>
    ${corpo}
  </td></tr>
  <tr><td style="padding:24px 36px 32px;border-top:1px solid #eeeeec;">
    <p style="margin:0;font-size:12px;line-height:1.7;color:#8a8a85;">
      ${MEDICO.nome} — ${MEDICO.crm}<br>
      Este e-mail foi enviado porque você agendou uma consulta no Garden.
    </p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const P = `style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#3a3a36;"`;

/* ---------------------------------------------------------------- */

export async function enviarConfirmacao(dados: {
  nome: string;
  email: string;
  inicio: Date;
  fim: Date;
  modalidade: "online" | "presencial";
  ofertaNome: string;
  preco: number;
  agendamentoId: string;
}): Promise<ResultadoEnvio> {
  const local =
    dados.modalidade === "online"
      ? "Online — o link da videochamada chega perto da data"
      : "Presencial — São Paulo. O endereço chega perto da data.";

  const ics = gerarIcs({
    uid: `${dados.agendamentoId}@garden`,
    inicio: dados.inicio,
    fim: dados.fim,
    titulo: `${dados.ofertaNome} — ${MEDICO.nome}`,
    descricao: `${dados.ofertaNome}\n${local}\n\nO pagamento é feito no momento da consulta.`,
    local,
    organizadorNome: MEDICO.nome,
    organizadorEmail: (REMETENTE.match(/<(.+)>/)?.[1] ?? REMETENTE).trim(),
    participanteNome: dados.nome,
    participanteEmail: dados.email,
  });

  const primeiroNome = dados.nome.trim().split(/\s+/)[0];

  const corpo = `
    <p ${P}>Olá, ${primeiroNome}. Sua consulta está confirmada.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
      style="margin:24px 0;background:#faf9f7;border-radius:12px;">
      <tr><td style="padding:20px 22px;">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#8a8a85;">Quando</p>
        <p style="margin:0 0 18px;font-size:17px;font-weight:600;color:#1a1a18;">
          ${fmtData(dados.inicio)}<br>às ${fmtHora(dados.inicio)}
        </p>
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#8a8a85;">O quê</p>
        <p style="margin:0 0 18px;font-size:15px;color:#3a3a36;">${dados.ofertaNome}</p>
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#8a8a85;">Onde</p>
        <p style="margin:0;font-size:15px;color:#3a3a36;">${local}</p>
      </td></tr>
    </table>
    <p ${P}>O convite em anexo adiciona o compromisso ao seu calendário, com lembrete
      automático 24 horas antes.</p>
    <p ${P}><strong>O pagamento é feito no momento da consulta.</strong></p>
    <p ${P} >Se precisar cancelar ou remarcar, responda este e-mail com pelo menos
      24 horas de antecedência.</p>`;

  return enviar(
    dados.email,
    `Consulta confirmada — ${fmtData(dados.inicio)}, ${fmtHora(dados.inicio)}`,
    molde("Sua consulta está confirmada", corpo),
    [
      {
        filename: "consulta-garden.ics",
        content: Buffer.from(ics, "utf8").toString("base64"),
      },
    ]
  );
}

export async function enviarFormularioPreConsulta(dados: {
  nome: string;
  email: string;
  token: string;
  inicio: Date;
}): Promise<ResultadoEnvio> {
  const link = `${SITE}/pre-consulta/${dados.token}`;
  const primeiroNome = dados.nome.trim().split(/\s+/)[0];

  const corpo = `
    <p ${P}>${primeiroNome}, como este é o nosso primeiro encontro, preparei um
      formulário curto para você preencher antes.</p>
    <p ${P}>São poucas perguntas sobre sono, rotina, alimentação e o que te trouxe
      até aqui. Leva menos de dez minutos — e economiza um bom pedaço da nossa
      consulta, que fica livre para o que importa.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0;">
      <tr><td style="border-radius:100px;background:#FF8B45;">
        <a href="${link}" style="display:inline-block;padding:14px 32px;font-size:15px;font-weight:700;color:#1a0d04;text-decoration:none;">
          Preencher o formulário
        </a>
      </td></tr>
    </table>
    <p ${P}>Não precisa terminar de uma vez, e não tem problema se não souber
      responder alguma coisa — a gente conversa sobre isso.</p>
    <p style="margin:0;font-size:13px;line-height:1.6;color:#8a8a85;">
      O link é pessoal e vale até o dia seguinte à sua consulta, marcada para
      ${fmtData(dados.inicio)}.
    </p>`;

  return enviar(
    dados.email,
    "Antes da nossa consulta — formulário rápido",
    molde("Um passo antes de conversarmos", corpo)
  );
}
