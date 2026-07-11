import { NextRequest, NextResponse } from 'next/server';

// Proteção simples por senha (HTTP Basic Auth) para o site publicado.
// Defina APP_PASSWORD nas variáveis de ambiente do Netlify; sem ela o app
// fica aberto (ok para rodar localmente).
export function middleware(req: NextRequest) {
  const senha = process.env.APP_PASSWORD;
  if (!senha) return NextResponse.next();

  const auth = req.headers.get('authorization');
  if (auth?.startsWith('Basic ')) {
    try {
      const decodificado = atob(auth.slice(6));
      const dois_pontos = decodificado.indexOf(':');
      const passe = decodificado.slice(dois_pontos + 1);
      if (passe === senha) return NextResponse.next();
    } catch {
      // header malformado — cai no 401 abaixo
    }
  }

  return new NextResponse('Autenticação necessária.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Atas de Reuniao", charset="UTF-8"',
    },
  });
}

export const config = {
  // Tudo protegido, exceto o webhook da ElevenLabs (que não sabe a senha)
  // e os assets estáticos do Next.
  matcher: ['/((?!api/webhooks/|_next/static|_next/image|favicon.ico).*)'],
};
