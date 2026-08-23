"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// "Acompanhamento" em vez de "Planos": além de descrever o produto,
// evita a leitura de "plano de saúde" — sensível dado o terreno ANS
// (04-juridico §6). O acesso do médico é por /entrar, fora do menu.
const links = [
  { href: "/", label: "Início" },
  { href: "/planos", label: "Acompanhamento" },
  { href: "/mapa", label: "Mapa de Estilo de Vida" },
  { href: "/visao-e-missao", label: "A Garden" },
];

/**
 * Barra superior.
 *
 * No celular a pílula guarda só marca e "Agendar": os links vão para
 * um painel que abre por baixo. Antes eles ficavam na pílula e
 * quebravam em três linhas — a barra ocupava um terço da tela e
 * empurrava o conteúdo para fora.
 *
 * O layout mora em globals.css (`.navbar*`) porque style inline não
 * aceita media query.
 */
export default function Navbar() {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);

  // Navegar fecha o menu. Sem isto o painel fica aberto por cima da
  // página nova, já que o componente não é remontado entre rotas.
  useEffect(() => setAberto(false), [pathname]);

  const ativo = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const lista = (
    <div className="navbar-links">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="navbar-link"
          aria-current={ativo(link.href) ? "page" : undefined}
        >
          {link.label}
        </Link>
      ))}
    </div>
  );

  return (
    <nav className="navbar">
      <div className="navbar-pill">
        <Link href="/" className="navbar-marca">
          <Image 
            src="/logo-garden.png" 
            alt="Garden OS" 
            width={110} 
            height={28} 
            style={{ objectFit: "contain", width: "auto", height: "24px" }}
            priority
          />
        </Link>

        {lista}

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Link href="/planos" className="navbar-cta">
            Agendar ↗
          </Link>

          <button
            type="button"
            className="navbar-menu-botao"
            onClick={() => setAberto((a) => !a)}
            aria-expanded={aberto}
            aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
              {aberto ? (
                <>
                  <path d="M6 6l12 12" />
                  <path d="M18 6L6 18" />
                </>
              ) : (
                <>
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {aberto && <div className="navbar-painel">{lista}</div>}
    </nav>
  );
}
