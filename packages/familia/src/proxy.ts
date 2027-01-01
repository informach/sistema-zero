import {
  entradaDoDocumento,
  scriptsDoDocumento,
} from '@sistemazero/member-shell/server/document-scripts'
import { createMemberProxy } from '@sistemazero/member-shell/server/proxy'
import type { NextRequest } from 'next/server'
import { ACCESS_COOKIE, PALETTE_COOKIE, REFRESH_COOKIE } from '@/lib/cookies'
import { safeLoginNext } from '@/lib/login-next'

/**
 * Gate de borda da área do aluno (convenção `proxy` do Next 16) — a LÓGICA vive
 * no @sistemazero/member-shell (`createMemberProxy`: anti-CSRF same-origin nas
 * mutações `/api/*` + fast-path de sessão + rotação do access expirado ANTES do
 * render). Aqui ficam só a config deste app e o `matcher` (precisa ser literal
 * estaticamente analisável pelo Next). A HOME é a própria raiz `/` (sem rota
 * `/home`); o gate real é o layout do grupo `(app)`.
 */
const proteger = createMemberProxy({
  cookies: { accessCookie: ACCESS_COOKIE, refreshCookie: REFRESH_COOKIE },
  paletteCookie: PALETTE_COOKIE,
  // `/oficinas`: as oficinas ao vivo (cursos ao vivo, 14/10/2026) e a sala de cada encontro.
  // `/cursos` segue protegido: o detalhe do curso e as aulas (`/cursos/<slug>`) ficaram lá.
  protectedPrefixes: [
    '/mais',
    '/aprender',
    '/cursos',
    '/minha-familia',
    '/kids',
    '/oficinas',
    '/arquipelago',
    '/conta',
    '/comunidade',
    '/recados',
    '/ajuda',
    '/progresso',
    '/ranking',
    '/meu-avatar',
    '/quarto',
    '/desafios',
    '/criador',
    '/criar',
    '/estudio',
    '/pinta',
    '/sonora',
    '/meu-computador',
    // A sincronização continua com a página aberta, mesmo após vencer o acesso.
    '/api/meu-computador',
    '/molda',
    '/pensa',
    '/como-fazer',
    '/boas-vindas',
  ],
  isRootProtected: true,
  // A ajuda de quem não consegue entrar mora debaixo do `/ajuda` logado e é pública.
  publicPaths: ['/ajuda/entrar', '/lembrete-do-plano', '/lembrete-do-plano/parar'],
  // A mesma lista fechada na borda e no login, inclusive nos links antigos do Kids.
  loginNext: safeLoginNext,
})

export async function proxy(req: NextRequest) {
  const response = await proteger(req)
  if (
    req.method === 'GET' &&
    response.headers.get('x-middleware-next') === '1' &&
    entradaDoDocumento(req.nextUrl.pathname, req.headers) === 'sonora'
  ) {
    const links = await scriptsDoDocumento(
      'familia',
      'sonora',
      process.env.NEXT_PUBLIC_EDICAO_SONORA,
    )
    if (links) response.headers.append('Link', links)
  }
  return response
}

export const config = {
  // `api/me/avatar` e o upload de imagem do hub (`api/hub/uploads/image`) ficam
  // FORA do matcher: são multipart e o proxy copiaria o corpo à toa; ambas as
  // rotas têm guard próprio (sessão estrita + a MESMA checagem anti-CSRF dentro
  // do `requireUploadSession`). `api/certificates` (validação PÚBLICA por QR, sem
  // login) também fica de fora — sem gate de sessão. O cliente do Arquipélago
  // é público e serve módulos grandes sem passar pelo proxy. Os envios da aba Criações
  // (`api/familia/children/<id>/creations/<ferramenta>/drops`, 16/12/2026) também ficam de fora: o
  // corpo é o arquivo inteiro (até 64 MB) e o proxy só bufferiza 10 MB; a rota confere a sessão do
  // documento e a mesma origem dentro dela (`createParentCreationsRoutes`).
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/me/avatar|api/members/avatar/snapshot|api/studio/play|api/studio/publish|api/studio/cleanup|api/studio/reservation-cleanup|api/internal/studio-play|api/internal/studio-publication-cleanup|api/internal/studio-builder/execute|api/hub/uploads/image|api/certificates|api/arquipelago/cliente|api/familia/children/[^/]+/creations/[^/]+/drops).*)',
  ],
}
