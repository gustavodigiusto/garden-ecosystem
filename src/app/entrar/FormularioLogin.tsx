"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

export default function FormularioLogin({ destino }: { destino: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEntrando(true);
    setErro(null);

    const db = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { error } = await db.auth.signInWithPassword({ email, password: senha });

    if (error) {
      setEntrando(false);
      // Mensagem genérica de propósito: dizer "esse e-mail não existe"
      // conta a um estranho quais endereços têm conta.
      setErro("E-mail ou senha incorretos.");
      return;
    }

    router.replace(destino);
    router.refresh();
  }

  return (
    <form onSubmit={entrar} style={cartao}>
      <h1
        style={{
          fontFamily: "var(--font-playfair), serif",
          fontSize: "1.8rem",
          fontWeight: 400,
          margin: "0 0 0.5rem",
        }}
      >
        Entrar
      </h1>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: "0 0 2rem" }}>
        Área restrita do Garden.
      </p>

      <div style={{ display: "grid", gap: "1rem" }}>
        <label>
          <span style={rotulo}>E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            style={campo}
          />
        </label>
        <label>
          <span style={rotulo}>Senha</span>
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="current-password"
            required
            style={campo}
          />
        </label>
      </div>

      {erro && (
        <p style={{ color: "#ff8b8b", fontSize: "0.9rem", margin: "1rem 0 0" }}>{erro}</p>
      )}

      <button
        type="submit"
        disabled={entrando}
        style={{
          width: "100%",
          marginTop: "1.75rem",
          padding: "0.95rem",
          borderRadius: "var(--radius-pill)",
          border: "none",
          background: "var(--accent-orange)",
          color: "#1a0d04",
          fontWeight: 700,
          fontSize: "1rem",
          fontFamily: "inherit",
          cursor: entrando ? "wait" : "pointer",
          opacity: entrando ? 0.6 : 1,
        }}
      >
        {entrando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

const cartao: React.CSSProperties = {
  width: "100%",
  maxWidth: 420,
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: "var(--radius-card)",
  padding: "2.5rem",
  backdropFilter: "var(--glass-blur)",
};

const rotulo: React.CSSProperties = {
  display: "block",
  fontSize: "0.85rem",
  color: "var(--text-muted)",
  marginBottom: "0.45rem",
};

const campo: React.CSSProperties = {
  width: "100%",
  padding: "0.85rem 1rem",
  borderRadius: 12,
  border: "1px solid var(--glass-border)",
  background: "rgba(0,0,0,0.35)",
  color: "var(--text-primary)",
  fontSize: "1rem",
  fontFamily: "inherit",
};
