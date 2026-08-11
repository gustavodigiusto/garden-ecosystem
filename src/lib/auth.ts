import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Sessão do lado do servidor.
 *
 * O papel NÃO vem do JWT: vem de core.app_user, consultado a cada
 * verificação. Assim, revogar o acesso de alguém é apagar uma linha
 * no banco — não esperar um token expirar.
 */

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function clienteServidor() {
  const jar = await cookies();
  return createServerClient(URL, ANON, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (aDefinir) => {
        try {
          for (const { name, value, options } of aDefinir) {
            jar.set(name, value, options);
          }
        } catch {
          // Componente de servidor não pode escrever cookie. A
          // renovação do token acontece no proxy, que pode.
        }
      },
    },
  });
}

export type Sessao = {
  userId: string;
  email: string | null;
  papel: "medico" | "paciente";
  personId: string | null;
};

export async function sessaoAtual(): Promise<Sessao | null> {
  const db = await clienteServidor();

  // getUser() valida o token contra o servidor do Supabase.
  // getSession() apenas lê o cookie e é falsificável — não usar
  // para decidir acesso.
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;

  const { data: appUser } = await db
    .schema("core")
    .from("app_user")
    .select("role, person_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!appUser) return null;

  return {
    userId: user.id,
    email: user.email ?? null,
    papel: appUser.role as "medico" | "paciente",
    personId: appUser.person_id,
  };
}

/** Interrompe a renderização e redireciona se não for o médico. */
export async function exigirMedico(): Promise<Sessao> {
  const s = await sessaoAtual();
  if (!s) redirect("/entrar?de=/medico");
  if (s.papel !== "medico") redirect("/");
  return s;
}
