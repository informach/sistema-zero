/**
 * Nomes dos cookies de sessão DESTE app (fonte única: o `server/shell.ts` escreve, o `proxy.ts`
 * lê e regrava): `sz_escola_*`, com o prefixo `__Host-` em produção. Os helpers vivem no
 * `@sistemazero/member-shell`. Compile-time de propósito: cookies não escopam por porta em dev, e
 * o Escola (3018) roda ao lado do Família (3007, `sz_member_*`) com jars independentes. Quem também
 * é pai ou mãe usa o mesmo e-mail nos dois apps, com sessões separadas.
 */
import { sessionCookieNames } from '@sistemazero/member-shell/lib/cookies'

const PROD = process.env.NODE_ENV === 'production'

export const ESCOLA_COOKIE_BASE = 'sz_escola'

const names = sessionCookieNames(ESCOLA_COOKIE_BASE, PROD)
export const ACCESS_COOKIE = names.accessCookie
export const REFRESH_COOKIE = names.refreshCookie
