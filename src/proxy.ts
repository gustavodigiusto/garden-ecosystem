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
const ehUrlValida = (u: string | undefined): u is string =>
  !!u && /^https?:\/\/.+/.test(u);

export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Configuração ausente ou torta não pode derrubar o site inteiro.
  // O proxy roda em TODA requisição: se ele estourar, até /planos
  // — que nem toca no banco — devolve 500. Já aconteceu uma vez,
  // com a URL do Supabase preenchida com a chave publicável.
  //
  // Aqui seguimos sem sessão. Quem protege /medico é exigirMedico(),
  // no servidor, e sem sessão ele redireciona para /entrar. Falha
  // fechada onde importa, aberta onde é público.
  if (!ehUrlValida(url) || !anon) {
    console.error(
      "[proxy] Supabase mal configurado — NEXT_PUBLIC_SUPABASE_URL precisa ser " +
        "uma URL http(s) e NEXT_PUBLIC_SUPABASE_ANON_KEY não pode estar vazia. " +
        "Seguindo sem sessão; /medico continua bloqueado pelo servidor."
    );
    return resposta;
  }

  const db = createServerClient(url, anon, {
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

  // Rede fora do ar também não pode derrubar página pública.
  let temSessao = false;
  try {
    const {
      data: { user },
    } = await db.auth.getUser();
    temSessao = !!user;
  } catch (e) {
    console.error("[proxy] falha ao validar sessão:", e instanceof Error ? e.message : e);
    // Segue sem sessão: /medico cai no guarda do servidor.
  }

  if (!temSessao && request.nextUrl.pathname.startsWith("/medico")) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.searchParams.set("de", request.nextUrl.pathname);
    return NextResponse.redirect(destino);
  }

  return resposta;
}

export const config = {
  matcher: [
    // Tudo, menos arquivos estáticos e imagens
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
