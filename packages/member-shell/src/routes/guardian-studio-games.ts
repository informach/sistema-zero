import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { GuardianCreationItemIdSchema } from '@sistemazero/core/parent-controls/guardian-creations'
import {
  type GuardianGameTool,
  GuardianPensaIdeaDownloadSchema,
  GuardianStudioGameActionSchema,
  GuardianStudioGamesSchema,
  GuardianStudioRenameInputSchema,
  StudioGameMarkResolvedSchema,
  StudioGameMarkResolveInputSchema,
  StudioGameMarksSchema,
  type StudioGameMarkTool,
  StudioGameRemoveInputSchema,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import { isSameOriginRequest } from '../lib/csrf'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'
import { createParentReportRoute } from './parent-report-source'

type Gateway = (path: string, options: CallOpts) => Promise<GatewayResponse>
type ProfileParams = { id: string }
type GameParams = ProfileParams & { gameId: string }

/**
 * As palavras e os caminhos de cada ferramenta (19/12/2026): os jogos do Estúdio, os desenhos do
 * Pinta, os modelos do Molda, as ideias do Pensa e as músicas do Sonora seguem as mesmas regras e
 * as mesmas rotas do Members, cada uma no seu endereço.
 */
const FERRAMENTA = {
  studio: {
    parent: 'studio-games',
    marks: 'studio-game-marks',
    os: 'os jogos',
    dos: 'dos jogos',
    o: 'o jogo',
    este: 'Este jogo',
    tirado: 'O jogo tirado não foi registrado.',
  },
  pinta: {
    parent: 'pinta-drawings',
    marks: 'pinta-drawing-marks',
    os: 'os desenhos',
    dos: 'dos desenhos',
    o: 'o desenho',
    este: 'Este desenho',
    tirado: 'O desenho tirado não foi registrado.',
  },
  molda: {
    parent: 'molda-models',
    marks: 'molda-model-marks',
    os: 'os modelos',
    dos: 'dos modelos',
    o: 'o modelo',
    este: 'Este modelo',
    tirado: 'O modelo tirado não foi registrado.',
  },
  pensa: {
    parent: 'pensa-ideas',
    marks: 'pensa-idea-marks',
    os: 'as ideias',
    dos: 'das ideias',
    o: 'a ideia',
    este: 'Esta ideia',
    tirado: 'A ideia tirada não foi registrada.',
  },
  sonora: {
    parent: 'sonora-songs',
    marks: 'sonora-song-marks',
    os: 'as músicas',
    dos: 'das músicas',
    o: 'a música',
    este: 'Esta música',
    tirado: 'A música tirada não foi registrada.',
  },
} as const satisfies Record<StudioGameMarkTool, Record<string, string>>
type Palavras = (typeof FERRAMENTA)[StudioGameMarkTool]

const invalid = (p: Palavras = FERRAMENTA.studio) =>
  error('VALIDATION_ERROR', `O pedido ${p.dos} é inválido.`, 400)
const unavailable = () =>
  error('STUDIO_GAMES_UNAVAILABLE', 'Não conseguimos falar com a conta da criança agora.', 503)

/** A resposta do Members que não é 200, em palavras para o responsável. */
function upstreamFailure(result: GatewayResponse, p: Palavras) {
  const code = (result.body as { error?: { code?: unknown } } | null)?.error?.code
  if (result.status === 401)
    return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (result.status === 403)
    return error('FORBIDDEN', 'Esta ação não está disponível para a sua conta.', 403)
  if (code === 'STUDIO_GAME_NAME_INVALID')
    return error('STUDIO_GAME_NAME_INVALID', `Escreva um nome para ${p.o}.`, 400)
  if (code === 'STUDIO_GAME_MARK_NOT_FOUND')
    return error('STUDIO_GAME_MARK_NOT_FOUND', `${p.este} não está mais esperando aqui.`, 404)
  if (result.status === 404)
    return error('GUARDIAN_CREATION_NOT_FOUND', `${p.este} não está mais na conta da criança.`, 404)
  if (result.status === 400) return invalid(p)
  return unavailable()
}

function sameOrigin(request: Request) {
  return isSameOriginRequest({
    secFetchSite: request.headers.get('sec-fetch-site'),
    origin: request.headers.get('origin'),
    host:
      request.headers.get('x-forwarded-host') ??
      request.headers.get('host') ??
      new URL(request.url).host,
  })
}

function target(params: GameParams) {
  const profile = IdentityUuidSchema.safeParse(params.id)
  const game = GuardianCreationItemIdSchema.safeParse(params.gameId)
  return profile.success && game.success
    ? { profileId: profile.data.toLowerCase(), gameId: game.data }
    : null
}

/**
 * Os jogos do Estúdio na área do responsável (galeria do Estúdio da Faísca, 18/12/2026), para o
 * Família: a lista com os tirados (`list.GET`), trazer de volta (`restore.POST`) e o nome novo
 * (`name.PUT` com `{name}`, `name.DELETE` para desistir). O adulto nunca grava nas criações da
 * criança: o Members guarda uma marca, e o aparelho dela faz o resto.
 */
export function createParentStudioGamesRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: Gateway,
  /** Os desenhos do Pinta (19/12/2026) usam as mesmas rotas, com `pinta`. */
  tool: GuardianGameTool = 'studio',
) {
  const p = FERRAMENTA[tool]
  const base = (profileId: string) => `/members/parents/children/${profileId}/${p.parent}`

  const list = createParentReportRoute(session, gateway, (params: ProfileParams) => {
    const profile = IdentityUuidSchema.safeParse(params.id)
    if (!profile.success) return null
    const profileId = profile.data.toLowerCase()
    return {
      path: base(profileId),
      parse(body: unknown) {
        const parsed = GuardianStudioGamesSchema.safeParse(body)
        return parsed.success && parsed.data.profileId === profileId ? parsed.data : null
      },
    }
  })

  async function write(
    request: Request,
    context: { params: Promise<GameParams> },
    method: 'POST' | 'PUT' | 'DELETE',
    suffix: string,
    body?: unknown,
  ) {
    const parent = await readParentDocumentSession(session, request)
    if (parent instanceof Response) return parent
    if (!sameOrigin(request))
      return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
    const game = target(await context.params)
    if (!game || new URL(request.url).searchParams.size > 0) return invalid(p)
    let result: GatewayResponse
    try {
      result = await gateway(`${base(game.profileId)}/${game.gameId}/${suffix}`, {
        method,
        ...(body === undefined ? {} : { body }),
        signal: request.signal,
        timeoutMs: 10_000,
      })
    } catch {
      request.signal.throwIfAborted()
      return unavailable()
    }
    if (result.status !== 200) return upstreamFailure(result, p)
    const parsed = GuardianStudioGameActionSchema.safeParse(result.body)
    if (!parsed.success || parsed.data.id !== game.gameId) return unavailable()
    if (suffix === 'remove' && parsed.data.removed?.id !== game.gameId) return unavailable()
    return response(parsed.data)
  }

  // A baixa de uma ideia do Pensa (19/12/2026): o quadro e o nome do arquivo, conferidos.
  const download = createParentReportRoute(session, gateway, (params: GameParams) => {
    const game = target(params)
    if (!game || tool !== 'pensa') return null
    return {
      path: `${base(game.profileId)}/${game.gameId}/download`,
      parse(body: unknown) {
        const parsed = GuardianPensaIdeaDownloadSchema.safeParse(body)
        return parsed.success &&
          parsed.data.profileId === game.profileId &&
          parsed.data.id === game.gameId
          ? parsed.data
          : null
      },
    }
  })

  return {
    list,
    download,
    remove: {
      POST: (request: Request, context: { params: Promise<GameParams> }) =>
        write(request, context, 'POST', 'remove'),
    },
    restore: {
      POST: (request: Request, context: { params: Promise<GameParams> }) =>
        write(request, context, 'POST', 'restore'),
    },
    name: {
      PUT: async (request: Request, context: { params: Promise<GameParams> }) => {
        const raw = await request.json().catch(() => null)
        const parsed = GuardianStudioRenameInputSchema.safeParse(raw)
        if (!parsed.success) return invalid(p)
        return write(request, context, 'PUT', 'name', parsed.data)
      },
      DELETE: (request: Request, context: { params: Promise<GameParams> }) =>
        write(request, context, 'DELETE', 'name'),
    },
  }
}

const markResolveInput = z.union([
  StudioGameMarkResolveInputSchema,
  z.object({ resolution: z.literal('claim-rename') }).strict(),
])
const claimRenameResult = z.object({ id: IdentityUuidSchema, claimed: z.boolean() }).strict()

/**
 * As marcas dos jogos do Estúdio, o lado da criança (Kids, 18/12/2026): o host do Estúdio lê as
 * abertas (`list.GET`), grava o "Tirar daqui" (`remove.POST`, `{itemId, name}`) e confirma o que fez
 * com cada marca (`resolve.POST`, `{resolution}`). Só a sessão da criança, com o perfil da página
 * (`x-sz-viewer`); o suporte só lê.
 */
export function createStudioGameMarksRoutes({
  session,
  gateway,
  tool = 'studio',
}: {
  session: Pick<SessionModule, 'getSession'>
  gateway: { gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  /** As marcas dos desenhos do Pinta (19/12/2026): o mesmo jeito, com `pinta`. */
  tool?: StudioGameMarkTool
}) {
  const p = FERRAMENTA[tool]
  const headers = { 'Cache-Control': 'private, no-store' }
  const fail = (status: number, code: string, message: string) =>
    NextResponse.json({ error: { code, message } }, { status, headers })
  const upstream = (result: GatewayResponse) =>
    NextResponse.json(
      result.body ?? {
        error: { code: 'UPSTREAM_ERROR', message: `Não foi possível ler ${p.os} agora.` },
      },
      { status: result.status === 200 ? 502 : result.status, headers },
    )
  async function viewer(req: Request, write: boolean) {
    const user = await session.getSession()
    if (!user) return fail(401, 'UNAUTHORIZED', 'Sessão expirada.')
    if (write && isReadonlyImpersonation(user))
      return fail(403, 'IMPERSONATION_READONLY', 'Sessão de suporte é somente-leitura.')
    if (user.status !== 'active') return fail(403, 'FORBIDDEN', 'Conta inativa.')
    if (req.headers.get('x-sz-viewer') !== user.id)
      return fail(
        409,
        'VIEWER_CHANGED',
        'O perfil mudou. Abra esta página de novo para continuar no perfil atual.',
      )
    return user
  }
  async function call(req: Request, path: string, method: 'GET' | 'POST', body?: unknown) {
    return gateway
      .gatewayFetch(path, {
        method,
        ...(body === undefined ? {} : { body }),
        signal: req.signal,
      })
      .catch(() => null)
  }
  return {
    list: {
      GET: async (req: Request) => {
        const user = await viewer(req, false)
        if (user instanceof Response) return user
        if (new URL(req.url).searchParams.size > 0)
          return fail(400, 'VALIDATION_ERROR', 'Os dados enviados são inválidos.')
        // Antes da leitura: uma resposta demorada não pode antecipar o fim da recuperação.
        const checkedAt = new Date().toISOString()
        const result = await call(req, `/members/${p.marks}`, 'GET')
        if (!result) return fail(502, 'UPSTREAM_ERROR', `Não foi possível ler ${p.os} agora.`)
        if (result.status !== 200) return upstream(result)
        const parsed = StudioGameMarksSchema.safeParse(result.body)
        if (!parsed.success)
          return fail(502, 'UPSTREAM_ERROR', `A leitura ${p.dos} não foi confirmada.`)
        return NextResponse.json(parsed.data, {
          headers: { ...headers, 'x-sz-marks-checked-at': checkedAt },
        })
      },
    },
    remove: {
      POST: async (req: Request) => {
        const user = await viewer(req, true)
        if (user instanceof Response) return user
        const parsed = StudioGameRemoveInputSchema.safeParse(await req.json().catch(() => null))
        if (!parsed.success)
          return fail(400, 'VALIDATION_ERROR', 'Os dados enviados são inválidos.')
        const result = await call(req, `/members/${p.marks}/removed`, 'POST', parsed.data)
        if (!result) return fail(502, 'UPSTREAM_ERROR', 'Não foi possível guardar agora.')
        if (result.status !== 200) return upstream(result)
        const mark = StudioGameMarksSchema.shape.removed.element.safeParse(result.body)
        if (!mark.success || mark.data.itemId !== parsed.data.itemId)
          return fail(502, 'UPSTREAM_ERROR', p.tirado)
        return NextResponse.json(mark.data, { headers })
      },
    },
    resolve: {
      POST: async (req: Request, ctx: { params: Promise<{ markId: string }> }) => {
        const user = await viewer(req, true)
        if (user instanceof Response) return user
        const markId = IdentityUuidSchema.safeParse((await ctx.params).markId)
        const body = await req.json().catch(() => null)
        const parsed = markResolveInput.safeParse(body)
        if (!markId.success || !parsed.success)
          return fail(400, 'VALIDATION_ERROR', 'Os dados enviados são inválidos.')
        const id = markId.data.toLowerCase()
        const result = await call(req, `/members/${p.marks}/${id}/resolve`, 'POST', {
          resolution: parsed.data.resolution,
        })
        if (!result) return fail(502, 'UPSTREAM_ERROR', 'Não foi possível confirmar agora.')
        if (result.status !== 200) return upstream(result)
        if (parsed.data.resolution === 'claim-rename') {
          const claim = claimRenameResult.safeParse(result.body)
          if (!claim.success || claim.data.id !== id)
            return fail(502, 'UPSTREAM_ERROR', 'Não foi possível reservar a troca de nome.')
          return NextResponse.json(claim.data, { headers })
        }
        const done = StudioGameMarkResolvedSchema.safeParse(result.body)
        if (!done.success || done.data.id !== id || !done.data.resolved)
          return fail(502, 'UPSTREAM_ERROR', 'A confirmação não foi registrada.')
        return NextResponse.json(done.data, { headers })
      },
    },
  }
}
