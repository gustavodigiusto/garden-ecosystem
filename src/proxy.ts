import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (era Middleware até o Next 15).
 *
 * Faz DUAS coisas, e nenhuma delas é autorização de verdade:
 *   1. renova o token do Supabase, porque componente de servidor
 *      não consegue escrever cookie;
 *   2. redireciona quem claramente não tem sessão, para evitar
 *      carregar a página à toa.
 *
 * A autorização real está em `exigirMedico()`, no layout — que
 * consulta core.app_user no servidor. A própria documentação do
 * Next avisa que o proxy não deve ser a solução de autorização.
 */
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });

  const db = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (aDefinir) => {
          for (const { name, value } of aDefinir) {
            request.cookies.set(name, value);
          }
          resposta = NextResponse.next({ request });
          for (const { name, value, options } of aDefinir) {
            resposta.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  const {
    data: { user },
  } = await db.auth.getUser();

  if (!user && request.nextUrl.pathname.startsWith("/medico")) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.searchParams.set("de", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return resposta;
}

export const config = {
  matcher: [
    // Tudo, menos arquivos estáticos e imagens
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
