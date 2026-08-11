import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Privacidade · Garden",
};

/**
 * Escrita com base no que o sistema FAZ, não em modelo genérico:
 * consentimentos versionados em core.consent, guarda de prontuário
 * por 20 anos (CFM 1.821/2007), banco em São Paulo, e-mail via
 * Resend. Rascunho para revisão jurídica — mas verdadeiro desde já.
 */
export default function Privacidade() {
  return (
    <article style={artigo}>
      <p style={selo}>Política de Privacidade</p>
      <h1 style={h1}>Como tratamos os seus dados</h1>
      <p style={{ ...p, color: "var(--text-muted)", fontSize: "0.85rem" }}>
        Versão 1.0 — 11 de agosto de 2026
      </p>

      <h2 style={h2}>1. Quem é o responsável</h2>
      <p style={p}>
        O controlador dos dados tratados neste site é o <strong>Dr. Gustavo Di
        Giusto</strong> (CRM SP 215157), que também atua como encarregado pelo
        tratamento de dados pessoais (LGPD, art. 41). Contato:{" "}
        <a href="mailto:consulta@saude.garden" style={link}>consulta@saude.garden</a>.
      </p>

      <h2 style={h2}>2. Quais dados coletamos e por quê</h2>
      <p style={p}><strong>No agendamento:</strong> nome, e-mail, telefone e data de
        nascimento — necessários para marcar, confirmar e conduzir a sua consulta
        (LGPD, art. 7º, V e art. 11, II, "f": tutela da saúde).</p>
      <p style={p}><strong>No formulário pré-consulta:</strong> respostas sobre sua
        saúde, hábitos e histórico, que passam a integrar o seu prontuário.</p>
      <p style={p}><strong>No mapa de estilo de vida:</strong> respostas sobre
        hábitos (sono, movimento, alimentação, estresse), usadas para gerar a sua
        devolutiva na tela. O mapa é um retrato de hábitos, não um diagnóstico.</p>
      <p style={p}><strong>Comunicações de conteúdo:</strong> somente se você marcar
        a opção correspondente — consentimento específico, separado do atendimento,
        e revogável a qualquer momento.</p>

      <h2 style={h2}>3. Registro de consentimento</h2>
      <p style={p}>
        Cada consentimento que você dá é registrado com data, finalidade e a versão
        do texto aceito. Revogar um consentimento não apaga o registro de que ele
        existiu — apaga a autorização dali em diante.
      </p>

      <h2 style={h2}>4. Por quanto tempo guardamos</h2>
      <p style={p}>
        <strong>Prontuário médico:</strong> a Resolução CFM 1.821/2007 exige guarda
        mínima de <strong>20 anos</strong> a partir do último registro. Por isso,
        pedidos de eliminação não alcançam o prontuário — é limite legal, não
        escolha nossa.
      </p>
      <p style={p}>
        <strong>Dados de contato e de funil</strong> (como o mapa de estilo de
        vida): mantidos enquanto houver relação ativa ou interesse legítimo, e
        eliminados mediante pedido.
      </p>

      <h2 style={h2}>5. Onde os dados ficam</h2>
      <p style={p}>
        Os dados são armazenados em banco gerenciado (Supabase) hospedado na região
        de <strong>São Paulo, Brasil</strong>. E-mails transacionais são enviados
        pela Resend, com infraestrutura de envio também em São Paulo (AWS SES
        sa-east-1). O site é servido pela Vercel. Não vendemos nem compartilhamos
        seus dados com terceiros para fins comerciais.
      </p>

      <h2 style={h2}>6. Segurança</h2>
      <p style={p}>
        Acesso ao prontuário é restrito ao médico, com controle de permissão em
        nível de banco de dados (row-level security), registro de auditoria de
        acesso e criptografia em trânsito e em repouso. O paciente não acessa dados
        de outros pacientes — a restrição é estrutural, não apenas de tela.
      </p>

      <h2 style={h2}>7. Seus direitos</h2>
      <p style={p}>
        Você pode solicitar confirmação de tratamento, acesso, correção,
        portabilidade, informação sobre compartilhamentos, revogação de
        consentimento e eliminação (com a ressalva do prontuário, item 4). Basta
        escrever para{" "}
        <a href="mailto:consulta@saude.garden" style={link}>consulta@saude.garden</a>.
        Respondemos em até 15 dias.
      </p>

      <h2 style={h2}>8. Cookies</h2>
      <p style={p}>
        Usamos apenas cookies estritamente necessários à sessão de login da área
        restrita. Não usamos cookies de publicidade nem rastreadores de terceiros.
      </p>

      <h2 style={h2}>9. Alterações</h2>
      <p style={p}>
        Esta política pode ser atualizada; a versão e a data no topo sempre
        refletem o texto vigente. Alterações relevantes serão comunicadas a quem
        tiver relação ativa conosco.
      </p>

      <p style={{ ...p, marginTop: "2.5rem" }}>
        <Link href="/termos" style={link}>Ver também os Termos de Uso →</Link>
      </p>
    </article>
  );
}

const artigo: React.CSSProperties = { maxWidth: 720, margin: "0 auto", width: "100%" };
const selo: React.CSSProperties = {
  color: "var(--accent-teal-light)", fontSize: "0.72rem", letterSpacing: "0.18em",
  textTransform: "uppercase", fontWeight: 600, margin: "0 0 1rem",
};
const h1: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif", fontSize: "clamp(2rem, 4vw, 2.8rem)",
  fontWeight: 400, lineHeight: 1.15, margin: "0 0 0.75rem",
};
const h2: React.CSSProperties = {
  fontFamily: "var(--font-playfair), serif", fontSize: "1.35rem", fontWeight: 500,
  margin: "2.25rem 0 0.75rem",
};
const p: React.CSSProperties = { color: "var(--text-secondary)", lineHeight: 1.75, margin: "0 0 1rem" };
const link: React.CSSProperties = { color: "var(--accent-peach)", textDecoration: "none" };
