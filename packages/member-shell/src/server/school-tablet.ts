import 'server-only'
import { cookies } from 'next/headers'
import { expireCookieOptions } from '../lib/cookies'
import { isProd } from '../lib/env'
import {
  decodeSchoolNickname,
  encodeSchoolNickname,
  SCHOOL_DEVICE_TOKEN,
  type SchoolTabletDeviceView,
  schoolTabletCookieNames,
} from '../lib/school-tablet'
import { bearerGatewayFetch, type CallOpts, type GatewayResponse, publicAuthPost } from './gateway'
import { type SchoolTabletClaims, verifySchoolAccessToken } from './session'

/** O teto do cookie da sessão do crachá: a sessão nunca passa de 4 horas no Auth. */
const SCHOOL_ACCESS_COOKIE_MAX_AGE = 4 * 60 * 60
/** O cookie do aparelho fica um ano (o tablet preparado vale um ano no Auth). */
const SCHOOL_DEVICE_COOKIE_MAX_AGE = 365 * 86_400

/**
 * Lote K (Sistema Zero Escola): o tablet da escola no BFF do Kids. Os dois cookies próprios (o
 * aparelho e a sessão do crachá), a leitura da sessão (só a claim `school`, pela porta
 * `verifySchoolAccessToken`) e as chamadas à borda com o Bearer do tablet. A sessão do Kids
 * (`<base>_access`) nunca é lida nem escrita aqui, e a do crachá nunca vira sessão do app.
 */
export function createSchoolTabletModule(cookieBase: string) {
  const names = schoolTabletCookieNames(cookieBase, process.env.NODE_ENV === 'production')
  const base = () => ({ httpOnly: true, sameSite: 'lax' as const, secure: isProd(), path: '/' })

  async function getDeviceToken(): Promise<string | null> {
    const value = (await cookies()).get(names.deviceCookie)?.value
    return value && SCHOOL_DEVICE_TOKEN.test(value) ? value : null
  }
  async function setDeviceToken(token: string): Promise<void> {
    ;(await cookies()).set(names.deviceCookie, token, {
      ...base(),
      maxAge: SCHOOL_DEVICE_COOKIE_MAX_AGE,
    })
  }
  async function clearDevice(): Promise<void> {
    ;(await cookies()).set(names.deviceCookie, '', expireCookieOptions(isProd()))
  }
  async function getAccessToken(): Promise<string | null> {
    return (await cookies()).get(names.accessCookie)?.value ?? null
  }
  async function setAccess(token: string): Promise<void> {
    ;(await cookies()).set(names.accessCookie, token, {
      ...base(),
      maxAge: SCHOOL_ACCESS_COOKIE_MAX_AGE,
    })
  }
  async function clearAccess(): Promise<void> {
    const store = await cookies()
    store.set(names.accessCookie, '', expireCookieOptions(isProd()))
    store.set(names.nicknameCookie, '', expireCookieOptions(isProd()))
  }
  /** Só para a tela: o apelido do crachá desta sessão (o token não leva nome). */
  async function setNickname(sessionId: string, nickname: string): Promise<void> {
    ;(await cookies()).set(names.nicknameCookie, encodeSchoolNickname(sessionId, nickname), {
      ...base(),
      maxAge: SCHOOL_ACCESS_COOKIE_MAX_AGE,
    })
  }
  async function readNickname(sessionId: string): Promise<string | null> {
    return decodeSchoolNickname((await cookies()).get(names.nicknameCookie)?.value, sessionId)
  }

  /**
   * A sessão do crachá deste tablet, conferida localmente (assinatura, prazo e forma). `null` sem o
   * cookie, com o token vencido (10 minutos parado) ou torto. A borda confere no Auth de novo.
   */
  async function readSession(): Promise<SchoolTabletClaims | null> {
    const access = await getAccessToken()
    if (!access) return null
    const verdict = await verifySchoolAccessToken(access)
    return verdict.ok ? verdict.claims : null
  }

  /**
   * Chamada à borda com o Bearer da sessão do crachá. Sem sessão válida, 401 sem sair daqui. O 401
   * da borda (a sessão encerrada no Auth) apaga o cookie quando dá (Route Handler); numa página do
   * servidor (`readonly`), só devolve o 401 (o Next não deixa escrever cookie no render).
   */
  async function gatewayFetch<T = unknown>(
    path: string,
    opts: CallOpts = {},
    options: { readonly?: boolean; signed?: boolean } = {},
  ): Promise<GatewayResponse<T>> {
    const access = await getAccessToken()
    const verdict = access ? await verifySchoolAccessToken(access) : null
    if (!access || !verdict?.ok)
      return {
        status: 401,
        body: { error: { code: 'SCHOOL_SESSION_REQUIRED' } } as T,
      }
    const response = await bearerGatewayFetch<T>(path, opts, access, options.signed === true)
    if (response.status === 401 && !options.readonly) {
      try {
        await clearAccess()
      } catch {
        // Fora de um Route Handler: o cookie vencido some na próxima ação.
      }
    }
    return response
  }

  /**
   * O tablet deste navegador no Auth (o nome, o lugar e a escola), sem abrir sessão. `null` quando
   * o tablet ainda não foi preparado, foi desligado ou venceu; `'unavailable'` sem resposta do Auth.
   */
  async function recognize(): Promise<SchoolTabletDeviceView | null | 'unavailable'> {
    const deviceToken = await getDeviceToken()
    if (!deviceToken) return null
    const response = await publicAuthPost<{ device?: SchoolTabletDeviceView }>(
      '/auth/school/device',
      { deviceToken },
    )
    if (response.status === 200 && response.body?.device) return response.body.device
    if (response.status === 401 || response.status === 403 || response.status === 404) return null
    return 'unavailable'
  }

  return {
    names,
    getDeviceToken,
    setDeviceToken,
    clearDevice,
    getAccessToken,
    setAccess,
    clearAccess,
    setNickname,
    readNickname,
    readSession,
    gatewayFetch,
    recognize,
  }
}

export type SchoolTabletModule = ReturnType<typeof createSchoolTabletModule>
