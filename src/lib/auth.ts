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

const configuracaoValida = () => /^https?:\/\/.+/.test(URL ?? "") && !!ANON;

export async function clienteServidor() {
  if (!configuracaoValida()) {
    throw new Error(
      "Supabase mal configurado: NEXT_PUBLIC_SUPABASE_URL precisa ser uma URL http(s)."
    );
  }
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

/**
 * Devolve null em QUALQUER problema — configuração torta, rede fora,
 * token inválido. Nunca estoura.
 *
 * Falhar para "sem sessão" é falhar fechado: quem chama é
 * exigirMedico(), que redireciona para o login. Uma exceção aqui
 * viraria erro 500 numa página protegida, o que é feio e não é mais
 * seguro do que mandar para o login.
 */
export async function sessaoAtual(): Promise<Sessao | null> {
  try {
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
  } catch (e) {
    console.error("[auth] sessão indisponível:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Interrompe a renderização e redireciona se não for o médico. */
export async function exigirMedico(): Promise<Sessao> {
  const s = await sessaoAtual();
  if (!s) redirect("/entrar?de=/medico");
  if (s.papel !== "medico") redirect("/");
  return s;
}

/**
 * Guarda para ROTA DE API. Devolve a resposta de recusa, ou null
 * quando pode seguir:
 *
 *   const recusa = await recusarSeNaoMedico();
 *   if (recusa) return recusa;
 *
 * Por que não reaproveitar exigirMedico(): ele chama redirect(), que
 * numa rota de API devolveria 307 com HTML para um fetch() que espera
 * JSON. Aqui a recusa é 401 com corpo JSON.
 *
 * Vale para /api/gemini e /api/transcribe, que carregam a
 * GEMINI_API_KEY: sem guarda, qualquer pessoa na internet usa a chave
 * do projeto — o repositório é público, o formato do payload não é
 * segredo. O proxy não cobre isto: ele só redireciona /medico/*.
 */
export async function recusarSeNaoMedico(): Promise<Response | null> {
  const s = await sessaoAtual();
  if (!s || s.papel !== "medico") {
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  }
  return null;
}
