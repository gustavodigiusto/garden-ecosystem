import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Termos de Uso · Garden",
};

export default function Termos() {
  return (
    <article style={artigo}>
      <p style={selo}>Termos de Uso</p>
      <h1 style={h1}>As regras do uso deste site</h1>
      <p style={{ ...p, color: "var(--text-muted)", fontSize: "0.85rem" }}>
        Versão 1.0 — 11 de agosto de 2026
      </p>

      <h2 style={h2}>1. O que este site é</h2>
      <p style={p}>
        O saude.garden é o canal de agendamento e acompanhamento do consultório do
        <strong> Dr. Gustavo Di Giusto</strong> (CRM SP 215157). Por aqui você
        conhece as formas de acompanhamento, agenda consultas e — quando paciente —
        acessa materiais do seu processo.
      </p>

      <h2 style={h2}>2. O que este site não é</h2>
      <p style={p}>
        <strong>Este site não é canal de urgência.</strong> Em situação de
        emergência, procure um pronto-socorro ou ligue 192 (SAMU). O conteúdo
        publicado tem caráter educativo e não substitui consulta; o mapa de estilo
        de vida é um retrato de hábitos, não um diagnóstico. Nenhum conteúdo deste
        site promete resultado clínico — medicina séria não faz isso.
      </p>

      <h2 style={h2}>3. Agendamento e cancelamento</h2>
      <p style={p}>
        O agendamento reserva um horário exclusivo para você. Cancelamentos ou
        remarcações devem ser feitos com pelo menos <strong>24 horas de
        antecedência</strong>, respondendo ao e-mail de confirmação. O não
        comparecimento sem aviso é registrado.
      </p>

      <h2 style={h2}>4. Pagamento</h2>
      <p style={p}>
        Os valores estão descritos na página de{" "}
        <Link href="/planos" style={link}>formas de acompanhamento</Link> e o
        pagamento é feito no momento da consulta. Os valores descrevem o processo e
        os entregáveis do acompanhamento — duração, revisões, plano por escrito —
        e não constituem promessa de resultado.
      </p>

      <h2 style={h2}>5. Modalidades de atendimento</h2>
      <p style={p}>
        Atendimento online em todo o Brasil, conforme a regulamentação de
        telemedicina (Lei 14.510/2022 e Resolução CFM 2.314/2022), e presencial em
        São Paulo. O médico pode indicar a conversão de um atendimento online em
        presencial quando o caso exigir.
      </p>

      <h2 style={h2}>6. Sua conta e seus dados</h2>
      <p style={p}>
        O acesso a áreas restritas é pessoal e intransferível. O tratamento dos
        seus dados está descrito na{" "}
        <Link href="/privacidade" style={link}>Política de Privacidade</Link>, que
        integra estes termos.
      </p>

      <h2 style={h2}>7. Propriedade intelectual</h2>
      <p style={p}>
        Os textos, materiais educativos e a identidade do Garden pertencem ao seu
        autor. Uso pessoal é livre; reprodução comercial exige autorização.
      </p>

      <h2 style={h2}>8. Alterações e foro</h2>
      <p style={p}>
        Estes termos podem ser atualizados; versão e data no topo indicam o texto
        vigente. Fica eleito o foro da comarca de São Paulo/SP para qualquer
        controvérsia, com base na legislação brasileira.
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
