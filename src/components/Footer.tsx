import Link from "next/link";

/**
 * O rodapé carrega a identificação exigida pela CFM 2.336/2023 em
 * TODAS as páginas — nome, CRM e responsabilidade técnica — não só
 * na página de ofertas.
 */
export default function Footer() {
  return (
    <footer style={{
      borderTop: '1px solid rgba(255,255,255,0.05)',
      padding: '3rem 0 1.5rem',
      marginTop: '2rem',
    }}>
      <div style={{
        maxWidth: '1300px',
        margin: '0 auto',
        padding: '0 clamp(1.5rem, 6vw, 5rem)',
      }}>
        {/* Main Footer Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '2.5rem',
          marginBottom: '2.5rem',
        }}>
          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <div style={{
                width: '14px', height: '22px', borderRadius: '100px',
                border: '1.5px solid rgba(255,255,255,0.4)', transform: 'rotate(-12deg)',
              }} />
              <span style={{
                fontFamily: 'var(--font-playfair), serif',
                fontSize: '1rem', fontWeight: 300, letterSpacing: '0.06em', color: 'white',
              }}>Garden</span>
            </div>
            <p style={{
              fontSize: '0.8rem', color: 'rgba(255,255,255,0.35)', lineHeight: 1.6,
              fontFamily: 'var(--font-jakarta), sans-serif', maxWidth: '240px',
            }}>
              Medicina integrativa com método: avaliação, plano por escrito e
              acompanhamento de verdade.
            </p>
          </div>

          {/* Acompanhamento */}
          <div>
            <p style={colTitle}>Acompanhamento</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[
                { href: "/planos", label: "Formas de acompanhamento" },
                { href: "/agendar", label: "Agendar consulta" },
                { href: "/mapa", label: "Mapa de estilo de vida" },
              ].map(l => (
                <Link key={l.href} href={l.href} style={colLink}>{l.label}</Link>
              ))}
            </div>
          </div>

          {/* Institucional */}
          <div>
            <p style={colTitle}>Institucional</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[
                { href: "/visao-e-missao", label: "A Garden" },
                { href: "/privacidade", label: "Política de Privacidade" },
                { href: "/termos", label: "Termos de Uso" },
              ].map(l => (
                <Link key={l.href} href={l.href} style={colLink}>{l.label}</Link>
              ))}
            </div>
          </div>

          {/* Contato */}
          <div>
            <p style={colTitle}>Contato</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <p style={{ ...colLink, cursor: 'default' } as React.CSSProperties}>São Paulo, Brasil</p>
              <a href="https://www.instagram.com/gustavodigiusto/" target="_blank" rel="noopener" style={colLink}>Instagram</a>
              <a href="https://www.linkedin.com/in/gustavo-di-giusto-022272195/" target="_blank" rel="noopener" style={colLink}>LinkedIn</a>
              <Link href="/planos" style={{
                fontSize: '0.8rem', color: '#FF8B45', textDecoration: 'none',
                fontFamily: 'var(--font-jakarta), sans-serif', fontWeight: 600,
              }}>Agendar consulta ↗</Link>
            </div>
          </div>
        </div>

        {/* Bottom bar — identificação CFM */}
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.05)',
          paddingTop: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}>
          <p style={{
            fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)', lineHeight: 1.7,
            fontFamily: 'var(--font-jakarta), sans-serif',
          }}>
            Responsável técnico: Dr. Gustavo Di Giusto — CRM SP 215157.<br />
            © 2026 Garden. Este site não substitui consulta médica e não é canal de urgência.
          </p>
          <Link href="/entrar" style={{
            fontSize: '0.7rem', color: 'rgba(255,255,255,0.25)', textDecoration: 'none',
            fontFamily: 'var(--font-jakarta), sans-serif',
          }}>Área restrita</Link>
        </div>
      </div>
    </footer>
  );
}

const colTitle: React.CSSProperties = {
  fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
  letterSpacing: '0.1em', color: 'rgba(255,255,255,0.4)', marginBottom: '0.75rem',
  fontFamily: 'var(--font-jakarta), sans-serif',
};

const colLink: React.CSSProperties = {
  fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', textDecoration: 'none',
  fontFamily: 'var(--font-jakarta), sans-serif', transition: 'color 0.2s',
};
