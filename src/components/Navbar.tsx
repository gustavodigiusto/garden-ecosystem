"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// "Acompanhamento" em vez de "Planos": além de descrever o produto,
// evita a leitura de "plano de saúde" — sensível dado o terreno ANS
// (04-juridico §6). O acesso do médico é por /entrar, fora do menu.
const links = [
  { href: "/", label: "Início" },
  { href: "/planos", label: "Acompanhamento" },
  { href: "/mapa", label: "Mapa de Estilo de Vida" },
  { href: "/visao-e-missao", label: "A Garden" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav style={{
      position: 'fixed',
      top: '1.25rem',
      left: '50%',
      transform: 'translateX(-50%)',
      width: '95%',
      maxWidth: '1200px',
      zIndex: 1000,
      background: 'rgba(8,14,22,0.88)',
      backdropFilter: 'blur(28px) saturate(200%)',
      WebkitBackdropFilter: 'blur(28px) saturate(200%)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: '100px',
      padding: '0.65rem 1.75rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}>
      {/* Logo */}
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none' }}>
        <div style={{
          width: '16px',
          height: '24px',
          borderRadius: '100px',
          border: '1.5px solid rgba(255,255,255,0.55)',
          transform: 'rotate(-12deg)',
        }} />
        <span style={{
          fontFamily: 'var(--font-playfair), serif',
          fontSize: '1.1rem',
          fontWeight: 300,
          letterSpacing: '0.06em',
          color: 'white',
        }}>Garden</span>
      </Link>
      
      {/* Nav Links */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem', fontSize: '0.875rem' }}>
        {links.map(link => {
          const isActive = link.href !== "#" && (link.href === "/" ? pathname === "/" : pathname.startsWith(link.href));
          return (
            <Link key={link.href} href={link.href} style={{
              color: isActive ? 'white' : 'rgba(255,255,255,0.6)',
              textDecoration: 'none',
              fontWeight: isActive ? 600 : 400,
              fontSize: '0.85rem',
              fontFamily: 'var(--font-jakarta), sans-serif',
              transition: 'color 0.2s ease',
              position: 'relative',
              paddingBottom: isActive ? '2px' : undefined,
              borderBottom: isActive ? '2px solid #FF8B45' : undefined,
            }}>
              {link.label}
            </Link>
          );
        })}
      </div>

      {/* CTA */}
      <Link href="/planos" style={{
        background: 'white',
        color: '#050a0f',
        fontSize: '0.8rem',
        padding: '0.5rem 1.25rem',
        borderRadius: '100px',
        fontWeight: 700,
        textDecoration: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        fontFamily: 'var(--font-jakarta), sans-serif',
      }}>Agendar ↗</Link>
    </nav>
  );
}
