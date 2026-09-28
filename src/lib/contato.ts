/**
 * Contato direto — o canal que substitui o agendamento online enquanto
 * ele está em standby (ver `agendamento.ts` e
 * `docs/14-auditoria-garden-os.md`).
 *
 * O número é o mesmo já publicado no linktree, para não existir duas
 * versões do WhatsApp da clínica circulando.
 */
export const WHATSAPP_NUMERO = "5511989390110";

/**
 * Monta o link do WhatsApp com mensagem pronta. A mensagem já
 * preenchida serve à triagem: chega dizendo o que a pessoa quer, em
 * vez de um "oi" solto.
 */
export function linkWhatsApp(mensagem: string): string {
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;
}

/** Mensagem pronta para quem veio de uma oferta específica em /planos. */
export function mensagemSobreOferta(nomeDaOferta?: string): string {
  return nomeDaOferta
    ? `Olá! Vim pelo site e gostaria de marcar a ${nomeDaOferta}.`
    : "Olá! Vim pelo site e gostaria de marcar uma consulta.";
}
