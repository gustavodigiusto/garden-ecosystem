import Link from "next/link";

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
              Medicina preventiva de precisão. Traduzindo ciência de ponta em autoconhecimento aplicável.
            </p>
          </div>

          {/* Plataforma */}
          <div>
            <p style={{
              fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.1em', color: 'rgba(255,255,255,0.4)', marginBottom: '0.75rem',
              fontFamily: 'var(--font-jakarta), sans-serif',
            }}>Plataforma</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[
                { href: "/onboarding", label: "Pré-Consulta" },
                { href: "/dashboard", label: "Portal do Paciente" },
                { href: "/dashboard/educacao", label: "Educação Continuada" },
              ].map(l => (
                <Link key={l.href} href={l.href} style={{
                  fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', textDecoration: 'none',
                  fontFamily: 'var(--font-jakarta), sans-serif', transition: 'color 0.2s',
                }}>{l.label}</Link>
              ))}
            </div>
          </div>

          {/* Institucional */}
          <div>
            <p style={{
              fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.1em', color: 'rgba(255,255,255,0.4)', marginBottom: '0.75rem',
              fontFamily: 'var(--font-jakarta), sans-serif',
            }}>Institucional</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[
                { href: "/visao-e-missao", label: "Visão e Missão" },
                { href: "#", label: "Dr. Gustavo Di Giusto" },
                { href: "#", label: "LGPD & Privacidade" },
              ].map(l => (
                <Link key={l.label} href={l.href} style={{
                  fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', textDecoration: 'none',
                  fontFamily: 'var(--font-jakarta), sans-serif', transition: 'color 0.2s',
                }}>{l.label}</Link>
              ))}
            </div>
          </div>

          {/* Contato */}
          <div>
            <p style={{
              fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.1em', color: 'rgba(255,255,255,0.4)', marginBottom: '0.75rem',
              fontFamily: 'var(--font-jakarta), sans-serif',
            }}>Contato</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <p style={{
                fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)',
                fontFamily: 'var(--font-jakarta), sans-serif',
              }}>São Paulo, Brasil</p>
              <Link href="/onboarding" style={{
                fontSize: '0.8rem', color: '#FF8B45', textDecoration: 'none',
                fontFamily: 'var(--font-jakarta), sans-serif', fontWeight: 600,
              }}>Agendar Avaliação ↗</Link>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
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
            fontSize: '0.7rem', color: 'rgba(255,255,255,0.25)',
            fontFamily: 'var(--font-jakarta), sans-serif',
          }}>© 2026 Garden Medical. Todos os direitos reservados.</p>
          <div style={{ display: 'flex', gap: '1.25rem' }}>
            {["Instagram", "LinkedIn"].map(s => (
              <span key={s} style={{
                fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)',
                fontFamily: 'var(--font-jakarta), sans-serif', cursor: 'pointer',
              }}>{s}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
