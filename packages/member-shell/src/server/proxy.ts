import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import { parseKidsSessionClaim } from '@sistemazero/core/security'
import { decodeJwt } from 'jose'
import { type NextRequest, NextResponse } from 'next/server'
import { expireCookieOptions, type SessionCookieNames } from '../lib/cookies'
import { isSameOriginRequest, requiresOriginCheck } from '../lib/csrf'
import { isProd } from '../lib/env'
import { kidsBffRouteSkipsSessionProof, kidsMayUseBff } from '../lib/kids-bff-policy'
import { learningProfileSelectionFromRequest } from '../lib/learning-profile-selection'
import {
  decodePaletteCookie,
  encodePaletteCookie,
  PALETTE_COOKIE_MAX_AGE,
  PALETTE_COOKIE_UNAVAILABLE_MAX_AGE,
} from '../lib/palette-cookie'
import { fetchPaletteOnce } from './palette'
import { refreshTokens } from './refresh'
import { hasLiveStudyDevice } from './study-device-probe'

export interface MemberProxyConfig {
  learningProfileSelection?: true
  kidsAccess?: boolean
  /** Nomes dos cookies de sessão do app (mesmos do `createShell`). */
  cookies: SessionCookieNames
  /** Prefixos da área logada (ex.: `['/cursos', '/perfil', '/compras']`). */
  protectedPrefixes: string[]
  /** A raiz `/` exige sessão? (home dos apps de aluno é a própria raiz). */
  isRootProtected: boolean
  /**
   * Fora do Kids, a página protegida sem sessão vai para `/login` levando o destino INTERNO em
   * `next` (o mesmo `loginRedirect` do Kids). O Escola usa; o Família segue indo ao `/login` puro.
   * Quem consome o `next` confere de novo se ele é um caminho do próprio app.
   */
  loginNext?: boolean
  /**
   * Caminhos PÚBLICOS dentro de um prefixo protegido (ex.: `/ajuda/entrar`, a ajuda de quem não
   * consegue entrar, debaixo do `/ajuda` logado do adulto). Vale o caminho exato e as subrotas.
   */
  publicPaths?: string[]
  /**
   * Caminhos da área logada que voltam depois do login: sem sessão, o proxy leva a
   * `/login?next=<caminho e consulta>` em vez do `/login` puro (ex.: `/conta/assinar`, a entrada
   * das portas do funil no Família). Quem lê o `next` confere de novo (lista fechada no app).
   * Vale o caminho exato e as subrotas; só fora do Kids.
   */
  loginReturnPaths?: string[]
  /**
   * Gate de PERFIL (estilo Netflix — só o kids usa). Quando setado (ex.: `/perfis`),
   * uma sessão da CONTA (sem a claim `pfl`) acessando a área de aprender é
   * redirecionada para ESTA rota (escolher um perfil); a própria rota e suas
   * subrotas são isentas. Ausente = sem gate (community adulto).
   */
  requireProfileSelectPath?: string
  /**
   * Nome do cookie que espelha a cor escolhida. Setado, o proxy o hidrata ANTES do render, e o
   * layout raiz emite `data-sz-palette` no `<html>` sem nenhum salto do cliente.
   */
  paletteCookie?: string
}

/**
 * Gate de borda da área do aluno (convenção `proxy` do Next 16), parametrizado
 * por app. ⚠️ O `export const config = { matcher }` fica no `proxy.ts` de CADA
 * app (precisa ser literal estaticamente analisável pelo Next) — aqui vive só a
 * função.
 *
 *  1. **Anti-CSRF (defesa em profundidade):** mutação em `/api/*` precisa ser
 *     same-origin — o `SameSite=Lax` dos cookies não barra um subdomínio IRMÃO
 *     (same-site) no domínio definitivo. (`/api/me/avatar` fica fora do matcher
 *     — o proxy buffeia o corpo e estrangularia o multipart — e tem a MESMA
 *     checagem dentro do `requireUploadSession`.)
 *  2. **Fast-path de UI:** bloqueia a área logada sem cookie de sessão (a
 *     checagem REAL de assinatura acontece no layout via `getSession`) e RENOVA
 *     o access token expirado ANTES do render — páginas/layouts são Server
 *     Components e NÃO podem escrever cookies; o proxy é o único lugar do
 *     caminho de página que pode.
 *
 * Os **security headers** (XFO/CSP/HSTS/…) NÃO ficam aqui — vivem no
 * `next.config.ts` de cada app (`headers()`), que cobre TODAS as respostas,
 * inclusive as fora do matcher (espelha o admin).
 */
export function createMemberProxy(cfg: MemberProxyConfig) {
  const { accessCookie, refreshCookie } = cfg.cookies

  return async function proxy(req: NextRequest) {
    const { pathname } = req.nextUrl

    if (pathname.startsWith('/api/') && requiresOriginCheck(req.method) && !isSameOrigin(req)) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Origem não permitida.' } },
        { status: 403 },
      )
    }

    if (cfg.learningProfileSelection) {
      const selected = learningProfileSelectionFromRequest(req)
      if (selected.state === 'invalid')
        return NextResponse.json({ error: { code: 'INVALID_LEARNING_PROFILE' } }, { status: 400 })
      if (selected.profileId === null) req.headers.delete(OWNED_LEARNING_PROFILE_HEADER)
      else req.headers.set(OWNED_LEARNING_PROFILE_HEADER, selected.profileId)
    }
    const next = () =>
      cfg.learningProfileSelection
        ? NextResponse.next({ request: { headers: req.headers } })
        : NextResponse.next()

    const isPublic = (cfg.publicPaths ?? []).some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    )
    const isProtected =
      !isPublic &&
      ((cfg.isRootProtected && pathname === '/') ||
        cfg.protectedPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`)))
    const isApi = pathname.startsWith('/api/')
    if (
      !isProtected &&
      !(
        cfg.kidsAccess &&
        isApi &&
        (req.cookies.get(refreshCookie)?.value || req.cookies.get(accessCookie)?.value)
      )
    )
      return next()

    const refresh = req.cookies.get(refreshCookie)?.value
    if (!refresh && !isApi) return redirectWithoutSession(req)

    const currentAccess = req.cookies.get(accessCookie)?.value
    // O token VÁLIDO após esta etapa (do cookie ou recém-rotacionado) — alimenta o
    // gate de perfil abaixo.
    let validAccess = currentAccess
    let response = next()

    // Access expirado → rotaciona AQUI (single-flight em globalThis, compartilhado
    // com o BFF — bundles separados, mesmo processo). Propaga a prova de origem
    // (rate limit por IP + auditoria do auth enxergam o aluno, não o host).
    if (isAccessExpired(currentAccess)) {
      if (!refresh) return next()
      const result = await refreshTokens(refresh, forwardHeadersFrom(req))
      if (result === 'invalid') {
        // Sessão morta (refresh rejeitado) → limpa e manda logar de novo. A limpeza
        // usa `set('', maxAge: 0)` com os atributos da escrita — `delete()` pelado
        // (sem `Secure`) é REJEITADO pelo browser p/ `__Host-*` em prod e os cookies
        // mortos sobreviveriam (loop /login ⇄ / até expirarem).
        const res = isApi ? next() : await redirectWithoutSession(req)
        if (isApi) {
          req.cookies.delete(accessCookie)
          req.cookies.delete(refreshCookie)
        }
        res.cookies.set(accessCookie, '', expireCookieOptions(isProd()))
        res.cookies.set(refreshCookie, '', expireCookieOptions(isProd()))
        // O espelho da cor é do dono da sessão morta — sai junto, como no logout.
        if (cfg.paletteCookie) res.cookies.set(cfg.paletteCookie, '', expireCookieOptions(isProd()))
        return isApi ? nextResponseWithCookies(req, res) : res
      }
      // Gateway/rede fora: degrada (páginas usam fallbacks) em vez de deslogar.
      if (result === 'unavailable') return next()

      // Tokens novos: reescreve o cookie da REQUEST (o render já os enxerga via
      // `cookies()`) e grava na RESPONSE (o browser persiste).
      req.cookies.set(accessCookie, result.accessToken)
      req.cookies.set(refreshCookie, result.refreshToken)
      validAccess = result.accessToken
      response = nextResponseWithCookies(req, response)
      // `__Host-` (prod) exige Secure + Path=/ + sem Domain — este `base` cumpre.
      const base = {
        httpOnly: true,
        sameSite: 'lax' as const,
        secure: isProd(),
        path: '/',
        maxAge: result.refreshExpiresIn,
      }
      response.cookies.set(accessCookie, result.accessToken, base)
      response.cookies.set(refreshCookie, result.refreshToken, base)
    }

    // ⭐ Espelho da COR do perfil, hidratado ANTES do render.
    //
    // ⚠️⚠️ É aqui que o flash morre. O tema antigo vivia no `localStorage` (por APARELHO)
    // enquanto a preferência é do PERFIL: o servidor pintava uma cor e um script do cliente
    // trocava depois — o `padrão → pink` medido em todo F5 —, e existia uma chave extra só para
    // decidir "de quem é este valor". Com o dono dentro do cookie, quem reconcilia é o servidor,
    // e a correção de um irmão que acabou de entrar acontece ANTES do primeiro byte de HTML.
    let parentArea = false
    if (cfg.kidsAccess && isApi && validAccess) {
      const payload = decodeJwt(validAccess)
      const kids = parseKidsSessionClaim(payload.kids)
      // Também protege handlers S2S/HMAC, que não passam pelo fetch autenticado do Gateway.
      // As entradas públicas e transições conferem seus próprios contratos no handler.
      // Lote K: `/api/escola/*` é do tablet da escola, com a sessão do crachá e a prova próprias
      // (cookies fora da sessão do Kids); a prova da sessão do Kids não vale lá.
      if (
        kids &&
        !pathname.startsWith('/api/auth/') &&
        !pathname.startsWith('/api/study/') &&
        !pathname.startsWith('/api/escola/') &&
        !kidsBffRouteSkipsSessionProof(pathname, req.method)
      ) {
        const expected = req.headers.get('x-sz-session')
        if (
          (expected && expected !== kids.sessionId) ||
          (requiresOriginCheck(req.method) && expected !== kids.sessionId)
        ) {
          return copyResponseCookies(
            response,
            NextResponse.json({ error: { code: 'SESSION_CHANGED' } }, { status: 409 }),
          )
        }
      }
      if (kids && !kidsMayUseBff(kids, pathname, req.method, payload.sub ?? '')) {
        return copyResponseCookies(
          response,
          NextResponse.json({ error: { code: 'KIDS_CONTEXT_FORBIDDEN' } }, { status: 403 }),
        )
      }
    }
    if (cfg.kidsAccess && !isApi) {
      const claims = validAccess ? decodeJwt(validAccess) : null
      const kids = parseKidsSessionClaim(claims?.kids)
      parentArea = isParentArea(pathname)
      // ⚠️ Sessão SEM contexto Kids (a de um adulto, inclusive a claim `kids.parent` antiga, que o
      // Core não lê mais) vai para a ESCOLHA "Quem vai entrar?": mandá-la ao código da criança
      // prendia o adulto ali.
      if (!kids && !claims?.act) return copyResponseCookies(response, loginRedirect(req, '/login'))
      // A área dos pais saiu do Kids (os endereços antigos levam ao Família): a sessão da criança
      // passa pela entrada do responsável, que encaminha ao login do Família.
      if (kids && parentArea)
        return copyResponseCookies(response, loginRedirect(req, '/login/responsavel'))
      // O suporte na área da criança (`kids.support`, só leitura) vê as mesmas páginas da criança.
      if (kids && !parentArea && kids.kind !== 'student' && kids.kind !== 'support') {
        const url = req.nextUrl.clone()
        url.pathname = '/pais'
        url.search = ''
        return copyResponseCookies(response, NextResponse.redirect(url))
      }
    }
    if (cfg.paletteCookie && !parentArea && !pathname.startsWith('/api/') && validAccess) {
      const owner = subjectOf(validAccess)
      const mirror = decodePaletteCookie(req.cookies.get(cfg.paletteCookie)?.value, owner ?? '')
      if (owner && !mirror.known) {
        const fetched = await fetchPaletteOnce(validAccess, forwardHeadersFrom(req))
        const unavailable = fetched === 'unavailable'
        const value = encodePaletteCookie(owner, unavailable ? null : fetched)
        // A request enxerga o valor no MESMO ciclo — é o que o render vai ler.
        req.cookies.set(cfg.paletteCookie, value)
        // Não descarte os cookies de sessão que podem ter sido rotacionados logo acima. Uma
        // request que renova token E hidrata a paleta precisa devolver os três cookies.
        response = nextResponseWithCookies(req, response)
        response.cookies.set(cfg.paletteCookie, value, {
          httpOnly: true,
          sameSite: 'lax' as const,
          secure: isProd(),
          path: '/',
          // Gateway fora: grava um cookie CURTO e se auto-cura, em vez de congelar a cor da
          // casa por seis horas. ⚠️ 5 min, não 1: com 60s uma indisponibilidade de meia hora
          // rende 30 tentativas POR APARELHO, cada uma segurando o render até o timeout.
          maxAge: unavailable ? PALETTE_COOKIE_UNAVAILABLE_MAX_AGE : PALETTE_COOKIE_MAX_AGE,
        })
      }
    }

    // Gate de PERFIL (kids): a conta logada SEM perfil selecionado (token sem a
    // claim `pfl`) acessando a área de aprender → vai escolher um perfil. A rota de
    // seleção e suas subrotas são isentas (e o `/api/*` segue livre — não é página).
    if (
      cfg.requireProfileSelectPath &&
      !pathname.startsWith('/api/') &&
      !pathname.startsWith(cfg.requireProfileSelectPath) &&
      !hasProfileClaim(validAccess)
    ) {
      const url = req.nextUrl.clone()
      url.pathname = cfg.requireProfileSelectPath
      return copyResponseCookies(response, NextResponse.redirect(url))
    }

    return response
  }

  /**
   * Página protegida SEM sessão válida. No Kids: a raiz vai para a escolha "Quem vai
   * entrar?", a não ser que o navegador já seja de aluno com uma autorização viva (aí a
   * entrada do aluno); a área dos pais vai para a entrada do responsável e as páginas de
   * estudo para a do aluno, as duas com o `next` interno preservado.
   */
  async function redirectWithoutSession(req: NextRequest): Promise<NextResponse> {
    const { pathname } = req.nextUrl
    // `loginNext` (app Escola) leva o destino em toda entrada; `loginReturnPaths` (Família), só nesses.
    if (!cfg.kidsAccess)
      return cfg.loginNext ||
        cfg.loginReturnPaths?.some((path) => pathname === path || pathname.startsWith(`${path}/`))
        ? loginRedirect(req, '/login')
        : redirectToLogin(req)
    if (pathname === '/') {
      const device = req.cookies.get(studyDeviceCookieOf(accessCookie))?.value
      const student = await hasLiveStudyDevice(device, forwardHeadersFrom(req))
      return loginRedirect(req, student ? '/login/aluno' : '/login')
    }
    return loginRedirect(req, isParentArea(pathname) ? '/login/responsavel' : '/login/aluno')
  }
}

/**
 * Recria a continuação com os cookies atuais da REQUEST sem perder cookies já destinados ao
 * browser. Isso importa quando duas reconciliações acontecem no mesmo ciclo (sessão + paleta).
 */
function nextResponseWithCookies(req: NextRequest, previous: NextResponse): NextResponse {
  return copyResponseCookies(previous, NextResponse.next({ request: { headers: req.headers } }))
}

/** Preserva nome, valor e atributos (`Secure`, `HttpOnly`, `Max-Age`, `Path`, ...). */
function copyResponseCookies(from: NextResponse, to: NextResponse): NextResponse {
  for (const cookie of from.cookies.getAll()) to.cookies.set(cookie)
  return to
}

/** O dono da sessão (`sub` do JWT já validado). É a chave do espelho da cor. */
function subjectOf(token: string | undefined): string | undefined {
  if (!token) return undefined
  try {
    const sub = decodeJwt(token).sub
    return typeof sub === 'string' && sub ? sub : undefined
  } catch {
    return undefined
  }
}

/** A sessão tem a claim `pfl` (sessão de perfil ativo)? Lê o JWT sem verificar (já validado). */
function hasProfileClaim(token: string | undefined): boolean {
  if (!token) return false
  try {
    const pfl = decodeJwt(token).pfl
    return (
      typeof pfl === 'object' &&
      pfl !== null &&
      typeof (pfl as Record<string, unknown>).accountId === 'string'
    )
  } catch {
    return false
  }
}

/** Same-origin por `Sec-Fetch-Site` (não-forjável) com fallback de `Origin`×host. */
function isSameOrigin(req: NextRequest): boolean {
  return isSameOriginRequest({
    secFetchSite: req.headers.get('sec-fetch-site'),
    origin: req.headers.get('origin'),
    host: req.headers.get('x-forwarded-host') ?? req.headers.get('host'),
  })
}

/** Prova de origem repassada ao gateway no refresh (`x-forwarded-for`/`x-request-id`). */
function forwardHeadersFrom(req: NextRequest): Record<string, string> {
  const out: Record<string, string> = {}
  const xff = req.headers.get('x-forwarded-for')
  if (xff) out['x-forwarded-for'] = xff
  const rid = req.headers.get('x-request-id')
  if (rid) out['x-request-id'] = rid
  return out
}

/** Expirado (ou ilegível) com folga de 30s — evita 401 no meio do render. */
function isAccessExpired(token: string | undefined): boolean {
  if (!token) return true
  try {
    const { exp } = decodeJwt(token)
    return typeof exp !== 'number' || exp * 1000 <= Date.now() + 30_000
  } catch {
    return true
  }
}

function redirectToLogin(req: NextRequest): NextResponse {
  const url = req.nextUrl.clone()
  url.pathname = '/login'
  return NextResponse.redirect(url)
}

function isParentArea(pathname: string): boolean {
  return /^\/(pais|responsavel)(\/|$)/.test(pathname)
}

/**
 * Redireciona a uma entrada do Kids (ou ao `/login` de um app com `loginNext`) levando o destino
 * INTERNO em `next` (também na área dos pais, que antes perdia o destino). Quem consome o `next`
 * confere de novo o público dele.
 */
function loginRedirect(req: NextRequest, target: string): NextResponse {
  const url = req.nextUrl.clone()
  const next = `${url.pathname}${url.search}`
  url.pathname = target
  url.search = ''
  if (next !== '/' && next !== target) url.searchParams.set('next', next)
  return NextResponse.redirect(url)
}

/** O cookie do aparelho mora ao lado do access (`<base>_access` → `<base>_device`). */
function studyDeviceCookieOf(accessCookie: string): string {
  return accessCookie.replace(/_access$/, '_device')
}
