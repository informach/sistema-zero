import { CreatorToolPreferencePatchSchema } from '@sistemazero/core/creator-tools'
import { KidsPlatformPreferencePatchSchema } from '@sistemazero/core/kids-platform'
import { PALETTES, readPalette } from '@sistemazero/core/palette'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import { isProd } from '../lib/env'
import { encodePaletteCookie, PALETTE_COOKIE_MAX_AGE } from '../lib/palette-cookie'
import type { GatewayModule } from '../server/gateway'
import type { SchoolTabletModule } from '../server/school-tablet'
import type { SchoolTabletClaims, SessionModule } from '../server/session'

/** Derivado do catálogo, nunca reescrito: cor nova entra no core e esta borda a aceita sozinha. */
const PaletteBody = z.object({ palette: z.union([z.enum(PALETTES), z.null()]) }).strict()
const PreferencesBody = z.union([
  PaletteBody,
  CreatorToolPreferencePatchSchema,
  KidsPlatformPreferencePatchSchema,
])

async function readPreferenceInput(req: Request) {
  const raw = await req.text().catch(() => null)
  if (raw === null || raw.length > 1000) return null
  try {
    const parsed = PreferencesBody.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
function invalidPreference() {
  return NextResponse.json(
    { error: { code: 'VALIDATION_ERROR', message: 'Preferência inválida.' } },
    { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
  )
}

export function createProfilePreferencesRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: Pick<GatewayModule, 'gatewayFetch'>,
  paletteCookie: string,
) {
  async function handle(req: Request) {
    const user = await session.getSession()
    if (!user)
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Sessão expirada.' } },
        { status: 401 },
      )
    if (user.status !== 'active' || (req.method === 'PUT' && isReadonlyImpersonation(user)))
      return NextResponse.json(
        {
          error: { code: 'FORBIDDEN', message: 'Não é possível alterar este perfil nesta sessão.' },
        },
        { status: 403 },
      )
    // O irmão que entrou no meio de um clique em voo: a escolha não pode cair no perfil errado.
    if (req.headers.get('x-sz-viewer') !== user.id)
      return NextResponse.json(
        { error: { code: 'VIEWER_CHANGED', message: 'O perfil mudou. Abra a página novamente.' } },
        { status: 409 },
      )

    let input: z.infer<typeof PreferencesBody> | undefined
    if (req.method === 'PUT') {
      const parsed = await readPreferenceInput(req)
      if (!parsed) return invalidPreference()
      input = parsed
    }

    const { status, body } = await gateway.gatewayFetch<{ palette?: unknown }>(
      '/members/preferences',
      { method: req.method === 'PUT' ? 'PUT' : 'GET', ...(input ? { body: input } : {}) },
    )

    const res = NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'private, no-store' },
    })
    // ⭐ O espelho em cookie é escrito AQUI, e é por isso que o seletor funciona sem recarregar:
    // um layout (Server Component) não pode gravar cookie; um route handler pode. O GET também
    // grava — é o auto-conserto de um espelho que ficou para trás.
    if (status >= 200 && status < 300) {
      res.cookies.set(paletteCookie, encodePaletteCookie(user.id, readPalette(body?.palette)), {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd(),
        path: '/',
        maxAge: PALETTE_COOKIE_MAX_AGE,
      })
    }
    return res
  }
  return { GET: handle, PUT: handle }
}

/**
 * O endpoint escolar é explícito e usa somente o cookie do crachá. O viewer do player escolar
 * é o SID, sem expor o profileId. Não lê sessão familiar nem grava seu espelho de cor.
 */
export function createSchoolProfilePreferencesRoutes(
  tablet?: Pick<SchoolTabletModule, 'readSession' | 'gatewayFetch'>,
) {
  const error = (status: number, code: string) =>
    NextResponse.json(
      { error: { code } },
      { status, headers: { 'Cache-Control': 'private, no-store' } },
    )
  async function handle(req: Request) {
    if (!tablet) return error(401, 'SCHOOL_SESSION_REQUIRED')
    let session: SchoolTabletClaims | null
    try {
      session = await tablet.readSession()
    } catch {
      return error(503, 'SCHOOL_SESSION_UNAVAILABLE')
    }
    if (!session) return error(401, 'SCHOOL_SESSION_REQUIRED')
    if (
      req.headers.get('x-sz-session') !== session.sessionId ||
      req.headers.get('x-sz-viewer') !== session.sessionId
    )
      return error(409, 'SESSION_CHANGED')
    let input: z.infer<typeof PreferencesBody> | undefined
    if (req.method === 'PUT') {
      const parsed = await readPreferenceInput(req)
      if (!parsed) return invalidPreference()
      input = parsed
    }
    const { status, body } = await tablet.gatewayFetch('/members/preferences', {
      method: req.method === 'PUT' ? 'PUT' : 'GET',
      ...(input ? { body: input } : {}),
      signal: req.signal,
    })
    return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
  }
  return { GET: handle, PUT: handle }
}
