import 'server-only'
import {
  AdminCapacitySchema,
  AdminPublicationActionInputSchema,
  type AdminReport,
  AdminReportDecisionInputSchema,
  AdminReportDecisionResultSchema,
  AdminReportsPageSchema,
  AdminRoomCloseInputSchema,
  AdminRoomCloseResultSchema,
  AdminRoomRightsSchema,
  AdminRoomsPageSchema,
  type AdminShowcasePlay,
  AdminShowcasePlaysSchema,
  AdminUsageSchema,
  HUB_ADMIN_SHOWCASE_PLAYS_PATH,
} from '@sistemazero/core/multiplayer/admin-rooms'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  multiplayerAdminSearchOf,
  multiplayerAdminUpstream,
} from '@/lib/multiplayer-admin-route-policy'
import { canWriteRole, isTeamRole, type UserView } from '@/lib/types'
import { normalizeUpstreamError } from '@/lib/upstream'
import type { CallOpts, GatewayResponse } from './gateway'
import type { AdminBatchProfile } from './users'

const NO_STORE = { 'Cache-Control': 'private, no-store' }
/** O corpo das ações é só a decisão e o motivo (até 500 caracteres). */
const BODY_LIMIT = 2 * 1024

const error = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status, headers: NO_STORE })

const UNAVAILABLE = 'O serviço de salas não respondeu agora. Tente de novo.'
/** O Hub responde `{ ok: true }` a aprovar e a esconder um post. */
const HubActionResultSchema = z.object({ ok: z.literal(true) })
/** As recusas do serviço de salas (só código) escritas para a equipe. */
const SERVICE_MESSAGES: Record<string, string> = {
  INVITE_INVALID: 'Esta sala ou esta denúncia não existe mais.',
  SPACE_FORBIDDEN: 'Seu papel não permite esta ação.',
  RULES_INVALID: 'Confira os dados enviados.',
  STALE_GENERATION: 'A sala mudou enquanto você decidia. Atualize a lista e tente de novo.',
  SERVICE_UNAVAILABLE: UNAVAILABLE,
}

/** O código do envelope do serviço de salas (`{ error: { code } }`, sem mensagem). */
function serviceCode(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('error' in body)) return null
  const inner = body.error
  if (!inner || typeof inner !== 'object' || !('code' in inner)) return null
  return typeof inner.code === 'string' && Object.hasOwn(SERVICE_MESSAGES, inner.code)
    ? inner.code
    : null
}

/** Quem é cada id que a tela mostra: o nome real (a equipe vê) e a família. */
export interface MultiplayerPerson {
  name: string | null
  family: string | null
  team: boolean
}
export type MultiplayerPeople = Record<string, MultiplayerPerson>

export interface MultiplayerAdminDeps {
  gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse>
  /** A sessão do painel; `null` = sem sessão válida. */
  session: () => Promise<{ status: string; role: string } | null>
  /** Perfis e contas em lote (o Auth), em melhor esforço: falha só tira os nomes. */
  profiles: (ids: string[]) => Promise<GatewayResponse<{ profiles: AdminBatchProfile[] }>>
  users: (ids: string[]) => Promise<GatewayResponse<{ users: UserView[] }>>
  /**
   * As contas e os perfis cujo nome (ou o nome do responsável) casa com a busca, no Auth. A busca
   * por nome vale em todas as páginas: o serviço de salas filtra por esses ids.
   */
  findPeople: (q: string) => Promise<{ ids: string[]; truncated: boolean } | { error: string }>
  /** As contas de teste (a mesma lista dos indicadores), que o Uso deixa de fora. */
  testAccounts: () => Promise<{ ids: string[] } | { error: string }>
}

/** "Família Souza" (o sobrenome da conta); sem sobrenome, "Família de Marta". */
export function familyLabel(user: Pick<UserView, 'firstName' | 'lastName'>): string | null {
  const last = user.lastName.trim()
  if (last) return `Família ${last}`
  const first = user.firstName.trim()
  return first ? `Família de ${first}` : null
}

const chunks = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, i * size + size),
  )

/** Os nomes reais dos perfis e contas, em lotes de 100 e em melhor esforço. */
async function hydrate(
  deps: MultiplayerAdminDeps,
  profileIds: readonly string[],
  accountIds: readonly string[],
): Promise<MultiplayerPeople> {
  const people: MultiplayerPeople = {}
  const profiles = new Map<string, AdminBatchProfile>()
  await Promise.all(
    chunks([...new Set(profileIds)], 100).map(async (ids) => {
      try {
        const response = await deps.profiles(ids)
        if (response.status === 200)
          for (const profile of response.body.profiles) profiles.set(profile.id, profile)
      } catch {
        // Sem o Auth, a tela mostra o rótulo da sala.
      }
    }),
  )
  const accounts = new Map<string, UserView>()
  const wanted = new Set([
    ...accountIds,
    ...profileIds,
    ...[...profiles.values()].map((profile) => profile.accountUserId),
  ])
  await Promise.all(
    chunks([...wanted], 100).map(async (ids) => {
      try {
        const response = await deps.users(ids)
        if (response.status === 200)
          for (const user of response.body.users) accounts.set(user.id, user)
      } catch {
        // Idem.
      }
    }),
  )
  for (const [id, user] of accounts)
    people[id] = {
      name: `${user.firstName} ${user.lastName}`.trim() || null,
      family: familyLabel(user),
      team: isTeamRole(user.role),
    }
  for (const [id, profile] of profiles) {
    const account = accounts.get(profile.accountUserId)
    people[id] = {
      name: profile.name || null,
      family: account ? familyLabel(account) : null,
      team: false,
    }
  }
  return people
}

function reportIds(report: AdminReport): { profiles: string[]; accounts: string[] } {
  const profiles: string[] = []
  const accounts: string[] = []
  if (report.reporter) profiles.push(report.reporter.profileId)
  if (report.decision) accounts.push(report.decision.decidedByAccountId)
  if (report.room) {
    profiles.push(report.room.author.profileId)
    accounts.push(report.room.author.accountId)
    for (const person of report.room.participants) {
      profiles.push(person.profileId)
      if (person.accountId) accounts.push(person.accountId)
      if (person.entry.guardianAccountId) accounts.push(person.entry.guardianAccountId)
    }
  }
  return { profiles, accounts }
}

/** Lê o corpo com teto, mesmo sem Content-Length. */
async function readJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader()
  if (!reader) return undefined
  const parts: Uint8Array[] = []
  let size = 0
  while (true) {
    const chunk = await reader.read()
    if (chunk.done) break
    size += chunk.value.byteLength
    if (size > BODY_LIMIT) {
      await reader.cancel()
      return undefined
    }
    parts.push(chunk.value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const part of parts) {
    bytes.set(part, offset)
    offset += part.byteLength
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return undefined
  }
}

/**
 * O BFF do Admin › Conteúdo › Multiplayer (MP-48): só as operações cadastradas em
 * `lib/multiplayer-admin-route-policy.ts`. Ler é da equipe; encerrar e decidir pedem a
 * administração (a borda e o serviço conferem de novo, e a borda grava na Auditoria). As respostas
 * saem conferidas pelo contrato do Core e com os nomes reais em `people` (a equipe vê os nomes;
 * a criança da sala vê só apelidos).
 */
export function createMultiplayerAdminHandler(deps: MultiplayerAdminDeps) {
  return async (request: Request, context: { params: Promise<{ path: string[] }> }) => {
    const url = new URL(request.url)
    const operation = multiplayerAdminUpstream(
      request.method,
      (await context.params).path,
      url.searchParams,
    )
    if (!operation) return error(404, 'NOT_FOUND', 'Este caminho não existe.')
    const user = await deps.session()
    if (user?.status !== 'active')
      return error(401, 'UNAUTHORIZED', 'Entre novamente para continuar.')
    if (!isTeamRole(user.role)) return error(403, 'FORBIDDEN', 'Esta área é da equipe.')
    if (operation.write && !canWriteRole(user.role))
      return error(
        403,
        'FORBIDDEN',
        'Encerrar, decidir, aprovar e retirar pedem a permissão de moderação.',
      )
    let body: unknown
    if (operation.write) {
      const raw = await readJson(request)
      const parsed =
        operation.kind === 'room-close'
          ? AdminRoomCloseInputSchema.safeParse(raw)
          : operation.kind === 'report-decision'
            ? AdminReportDecisionInputSchema.safeParse(raw)
            : AdminPublicationActionInputSchema.safeParse(raw)
      if (!parsed.success)
        return error(400, 'INVALID_INPUT', 'Escreva o motivo (de 3 a 500 caracteres).')
      body = parsed.data
    }
    const query: Record<string, string> = { ...operation.query }
    let truncated = false
    if (
      operation.kind === 'rooms' ||
      operation.kind === 'reports' ||
      operation.kind === 'publications'
    ) {
      const q = multiplayerAdminSearchOf(url.searchParams)
      if (q === '') return error(400, 'INVALID_INPUT', 'A busca tem até 60 caracteres.')
      if (q) {
        const people = await deps.findPeople(q)
        if ('error' in people) return error(503, 'SEARCH_UNAVAILABLE', people.error)
        truncated = people.truncated
        query.title = q
        if (/^[0-9a-f]{1,8}$/i.test(q)) query.code = q.toLowerCase()
        if (people.ids.length) query.people = people.ids.join(',')
      }
    }
    if (operation.kind === 'usage') {
      const accounts = await deps.testAccounts()
      if ('error' in accounts) return error(503, 'EXCLUSIONS_UNAVAILABLE', accounts.error)
      if (accounts.ids.length) query.excludeAccountIds = accounts.ids.join(',')
    }
    let response: GatewayResponse
    try {
      response = await deps.gatewayFetch(operation.path, {
        method: operation.write ? 'POST' : 'GET',
        query,
        ...(operation.write ? { body } : {}),
      })
    } catch {
      return error(503, 'MULTIPLAYER_UNAVAILABLE', UNAVAILABLE)
    }
    if (response.status >= 400) {
      // A borda escreve a mensagem; o serviço de salas só manda o código, escrito aqui.
      const upstream = normalizeUpstreamError(response.body).error
      const code = serviceCode(response.body) ?? upstream.code
      return error(
        response.status >= 500 ? 503 : response.status,
        code,
        SERVICE_MESSAGES[code] ?? upstream.message,
      )
    }
    const read = <S extends z.ZodType>(schema: S): z.output<S> | null => {
      const parsed = schema.safeParse(response.body)
      return parsed.success ? parsed.data : null
    }
    const invalid = () =>
      error(502, 'UPSTREAM_INVALID', 'O serviço de salas respondeu fora do combinado.')
    switch (operation.kind) {
      case 'usage': {
        const usage = read(AdminUsageSchema)
        return usage ? NextResponse.json(usage, { headers: NO_STORE }) : invalid()
      }
      case 'capacity': {
        const capacity = read(AdminCapacitySchema)
        return capacity ? NextResponse.json(capacity, { headers: NO_STORE }) : invalid()
      }
      case 'rooms': {
        const page = read(AdminRoomsPageSchema)
        if (!page) return invalid()
        const people = await hydrate(
          deps,
          page.rooms.map((room) => room.author.profileId),
          page.rooms.map((room) => room.author.accountId),
        )
        return NextResponse.json(
          { ...page, people, searchTruncated: truncated },
          { headers: NO_STORE },
        )
      }
      case 'room-close': {
        const closed = read(AdminRoomCloseResultSchema)
        return closed ? NextResponse.json(closed, { headers: NO_STORE }) : invalid()
      }
      case 'room-rights': {
        const rights = read(AdminRoomRightsSchema)
        if (!rights) return invalid()
        const people = await hydrate(deps, [rights.author.profileId], [rights.author.accountId])
        return NextResponse.json({ ...rights, people }, { headers: NO_STORE })
      }
      case 'publications': {
        const page = read(AdminRoomsPageSchema)
        if (!page) return invalid()
        const [people, plays] = await Promise.all([
          hydrate(
            deps,
            page.rooms.map((room) => room.author.profileId),
            page.rooms.map((room) => room.author.accountId),
          ),
          showcasePlays(
            deps,
            page.rooms.flatMap((room) =>
              room.origin.publicationId ? [room.origin.publicationId] : [],
            ),
          ),
        ])
        return NextResponse.json(
          { ...page, people, plays, searchTruncated: truncated },
          { headers: NO_STORE },
        )
      }
      case 'publication-approve':
      case 'publication-withdraw': {
        const done = read(HubActionResultSchema)
        return done
          ? NextResponse.json({ ok: true }, { headers: NO_STORE })
          : error(502, 'UPSTREAM_INVALID', 'O Mural respondeu fora do combinado.')
      }
      case 'reports': {
        const page = read(AdminReportsPageSchema)
        if (!page) return invalid()
        const ids = page.reports.map(reportIds)
        const people = await hydrate(
          deps,
          ids.flatMap((item) => item.profiles),
          ids.flatMap((item) => item.accounts),
        )
        return NextResponse.json(
          { ...page, people, searchTruncated: truncated },
          { headers: NO_STORE },
        )
      }
      case 'report-decision': {
        const decided = read(AdminReportDecisionResultSchema)
        if (!decided) return invalid()
        const ids = reportIds(decided.report)
        const people = await hydrate(deps, ids.profiles, ids.accounts)
        return NextResponse.json({ ...decided, people }, { headers: NO_STORE })
      }
    }
  }
}

/**
 * MP-48 (28/12): o estado de revisão das publicações da fila, lido no Hub pelo `playId`. Em
 * melhor esforço: sem o Hub, `null` e a tela diz que o estado do Mural não veio (as ações seguem
 * pelo post que a pessoa já via).
 */
async function showcasePlays(
  deps: MultiplayerAdminDeps,
  playIds: readonly string[],
): Promise<AdminShowcasePlay[] | null> {
  const unique = [...new Set(playIds.map((id) => id.toLowerCase()))]
  if (!unique.length) return []
  try {
    const plays: AdminShowcasePlay[] = []
    for (const ids of chunks(unique, 100)) {
      const response = await deps.gatewayFetch(HUB_ADMIN_SHOWCASE_PLAYS_PATH, {
        method: 'GET',
        query: { playIds: ids.join(',') },
      })
      if (response.status !== 200) return null
      const parsed = AdminShowcasePlaysSchema.safeParse(response.body)
      if (!parsed.success) return null
      const asked = new Set(ids)
      // Post de outro `playId` é resposta de outro pedido: a fila não o mostra.
      plays.push(...parsed.data.plays.filter((play) => asked.has(play.playId.toLowerCase())))
    }
    return plays
  } catch {
    return null
  }
}

/** Quantos achados de cada busca no Auth (contas e perfis) seguem para o serviço de salas. */
const SEARCH_PAGE = 100

/**
 * A busca por nome no Auth (MP-48): perfis pelo nome da criança ou do responsável, e contas pelo
 * nome. Só ids seguem para o serviço de salas, que filtra em todas as páginas. Mais de 100 achados
 * de um lado: a tela pede para refinar (`truncated`).
 */
export async function findPeopleByName(
  q: string,
  deps: {
    searchProfiles: (input: {
      q: string
      limit: number
    }) => Promise<
      GatewayResponse<{ items: { id: string; accountUserId: string }[]; total: number }>
    >
    searchUsers: (input: {
      q: string
      limit: number
    }) => Promise<GatewayResponse<{ items: { id: string }[]; total: number }>>
  },
): Promise<{ ids: string[]; truncated: boolean } | { error: string }> {
  const failed = { error: 'Não deu para buscar pelos nomes agora. Tente de novo.' }
  try {
    const [profiles, users] = await Promise.all([
      deps.searchProfiles({ q, limit: SEARCH_PAGE }),
      deps.searchUsers({ q, limit: SEARCH_PAGE }),
    ])
    if (profiles.status !== 200 || users.status !== 200) return failed
    const ids = new Set<string>()
    for (const profile of profiles.body.items) {
      ids.add(profile.id.toLowerCase())
      ids.add(profile.accountUserId.toLowerCase())
    }
    for (const user of users.body.items) ids.add(user.id.toLowerCase())
    return {
      ids: [...ids].slice(0, 2 * SEARCH_PAGE),
      truncated:
        profiles.body.total > SEARCH_PAGE ||
        users.body.total > SEARCH_PAGE ||
        ids.size > 2 * SEARCH_PAGE,
    }
  } catch {
    return failed
  }
}
