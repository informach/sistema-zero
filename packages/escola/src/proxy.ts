import { createMemberProxy } from '@sistemazero/member-shell/server/proxy'
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/cookies'
import { ESCOLA_PROTECTED_PREFIXES } from '@/lib/escola-menu'

/**
 * Portão de borda do Escola (convenção `proxy` do Next 16). A lógica vive no member-shell
 * (`createMemberProxy`): anti-CSRF same-origin nas mutações `/api/*`, caminho rápido de sessão e
 * renovação do access vencido ANTES do render (o Auth confere de novo o vínculo de equipe a cada
 * renovação de uma sessão do Escola). O portão de verdade é o layout do grupo `(escola)`.
 * Sem cookie da cor: o Escola fixa a paleta azul.
 */
export const proxy = createMemberProxy({
  cookies: { accessCookie: ACCESS_COOKIE, refreshCookie: REFRESH_COOKIE },
  protectedPrefixes: [...ESCOLA_PROTECTED_PREFIXES],
  isRootProtected: true,
  // Sem sessão, o `/login` recebe a página pedida em `next` (validada de novo em `safeEscolaNext`).
  loginNext: true,
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|marca/).*)'],
}
