import 'server-only'
import { createShellContext } from '@sistemazero/member-shell/server/shell-context'
import { ESCOLA_COOKIE_BASE } from '@/lib/cookies'

/**
 * Instância ÚNICA do shell deste app: o BFF compartilhado do member-shell (sessão, gateway,
 * renovação), com os cookies `sz_escola_*`, a vitrine adulta e o app `escola` no login.
 *
 * `app: 'escola'` (Jornada única, J4b): o login por senha e por código pede ao Auth uma sessão do
 * Escola. O Auth só a abre para quem tem vínculo de equipe ativo com uma escola (sem ele, 403
 * `SCHOOL_STAFF_REQUIRED`), grava `app: 'escola'` no token e confere o vínculo de novo a cada
 * renovação. O valor vem desta config estática, nunca do navegador.
 *
 * O Turbopack re-executa este wrapper em cada bundle com a MESMA config; o estado compartilhado
 * real (renovação única, JWKS) vive em `globalThis` dentro do shell.
 */
export const shell = createShellContext({
  cookieBase: ESCOLA_COOKIE_BASE,
  audience: 'adult',
  serviceName: '@sistemazero/escola',
  app: 'escola',
})
