import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * O que abre sem sessão.
 *
 * O site público inteiro entra aqui — landing, preços e as páginas de recursos,
 * soluções e empresa. Sem isso o middleware manda tudo para o login, e um site
 * de divulgação que exige conta para ser lido não divulga nada.
 */
const ROTAS_PUBLICAS = [
  "/",
  "/entrar",
  "/cadastrar",
  "/auth",
  "/manifest.webmanifest",
  "/precos",
  "/recursos",
  "/solucoes",
  "/empresa",
];

// Rotas sem usuário logado, que se autenticam por conta própria:
//   /api/telemetria  -> o firmware manda o device_token
//   /api/automacao   -> o cron do banco manda o segredo compartilhado
// Barrar aqui devolveria 401 sem nem olhar a credencial que elas usam.
const ROTAS_DE_DISPOSITIVO = ["/api/telemetria", "/api/automacao"];

export async function atualizarSessao(request: NextRequest) {
  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(lista) {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          resposta = NextResponse.next({ request });
          lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        },
      },
    },
  );

  // getUser revalida o token no servidor. Não troque por getSession aqui:
  // getSession só lê o cookie e aceitaria um token forjado.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const caminho = request.nextUrl.pathname;
  const publica = ROTAS_PUBLICAS.some((r) => caminho === r || caminho.startsWith(`${r}/`));

  if (ROTAS_DE_DISPOSITIVO.includes(caminho)) {
    return resposta;
  }

  // Chamada com token no header, que é como o app mobile se identifica: quem
  // valida é a própria rota, com clienteAutenticado. Barrar aqui devolveria 401
  // sem nem olhar o token.
  if (caminho.startsWith("/api/") && request.headers.has("authorization")) {
    return resposta;
  }

  if (!user && !publica) {
    // Cliente HTTP espera JSON, não uma página de login.
    if (caminho.startsWith("/api/")) {
      return NextResponse.json({ erro: "não autenticado" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.searchParams.set("proximo", caminho);
    return NextResponse.redirect(url);
  }

  if (user && (caminho === "/entrar" || caminho === "/cadastrar")) {
    const url = request.nextUrl.clone();
    url.pathname = "/painel";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return resposta;
}
