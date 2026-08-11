/**
 * Geração de convite de calendário (RFC 5545).
 *
 * É o que faz a experiência parecer profissional: o compromisso cai
 * direto no calendário do paciente e reduz falta mais que qualquer
 * lembrete (03-agenda.md §4.3).
 *
 * Tudo em UTC (sufixo Z) de propósito — assim nenhum cliente de
 * e-mail precisa interpretar VTIMEZONE, que é a fonte mais comum de
 * evento aparecendo na hora errada.
 */

type Evento = {
  uid: string;
  inicio: Date;
  fim: Date;
  titulo: string;
  descricao: string;
  local: string;
  organizadorNome: string;
  organizadorEmail: string;
  participanteNome: string;
  participanteEmail: string;
};

function utc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Escapa os caracteres com significado no formato (RFC 5545 §3.3.11). */
function esc(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * Dobra linhas em 75 octetos. Contamos BYTES, não caracteres: acento
 * ocupa dois em UTF-8, e cortar no meio de um deles corrompe o arquivo.
 */
function dobrar(linha: string): string {
  const bytes = Buffer.from(linha, "utf8");
  if (bytes.length <= 75) return linha;

  const partes: string[] = [];
  let atual = Buffer.alloc(0);

  for (const ch of linha) {
    const b = Buffer.from(ch, "utf8");
    const limite = partes.length === 0 ? 75 : 74; // continuação leva 1 espaço
    if (atual.length + b.length > limite) {
      partes.push(atual.toString("utf8"));
      atual = Buffer.alloc(0);
    }
    atual = Buffer.concat([atual, b]);
  }
  if (atual.length) partes.push(atual.toString("utf8"));

  return partes.map((p, i) => (i === 0 ? p : " " + p)).join("\r\n");
}

export function gerarIcs(e: Evento): string {
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Garden OS//Agendamento//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${utc(new Date())}`,
    `DTSTART:${utc(e.inicio)}`,
    `DTEND:${utc(e.fim)}`,
    `SUMMARY:${esc(e.titulo)}`,
    `DESCRIPTION:${esc(e.descricao)}`,
    `LOCATION:${esc(e.local)}`,
    `ORGANIZER;CN=${esc(e.organizadorNome)}:mailto:${e.organizadorEmail}`,
    `ATTENDEE;CN=${esc(e.participanteNome)};RSVP=FALSE:mailto:${e.participanteEmail}`,
    "STATUS:CONFIRMED",
    "SEQUENCE:0",
    "TRANSP:OPAQUE",
    // Lembrete 24h antes, dentro do próprio convite
    "BEGIN:VALARM",
    "TRIGGER:-PT24H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc("Lembrete: " + e.titulo)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  // CRLF é exigência do formato, não preferência de estilo.
  return linhas.map(dobrar).join("\r\n") + "\r\n";
}
