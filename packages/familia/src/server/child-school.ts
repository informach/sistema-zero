import {
  parseSchoolFamilyChild,
  type SchoolFamilyChildView,
  type SchoolMessageView,
} from '@sistemazero/core/institutions'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { ChildSchoolThread } from '@/lib/child-school'

/**
 * A escola do filho no Família (lote F, telas F4, F5 e F7 do canvas), só para ler:
 * - `GET /institutions/family/children/:id/school`: as matrículas ativas, quem dá aula e as
 *   atividades que o filho recebeu (nada do que ele fez, nada dos colegas);
 * - `GET /institutions/family/children/:id/school-messages`: os recados de cada atividade entre o
 *   filho e a professora (E4), só leitura.
 * O serviço das escolas confere no Auth quem lê: a dona do perfil (como no E4) ou, revisão do lote F,
 * quem acompanha com `read_progress` na guarda de agora. De outra família (ou sem a permissão)
 * responde 404. As rotas de `/api/familia/*` passam antes pelo portão dos pais
 * (`requireParentGateAccountOnly`: a própria conta do responsável, sem perfil nem suporte).
 *
 * Sem `'server-only'` de propósito: as fábricas são testadas com dependências falsas.
 */
type Fetch = <T = unknown>(path: string) => Promise<GatewayResponse<T>>

const NO_STORE = { 'cache-control': 'private, no-store' }
const ProfileId = z.string().uuid()

function refuse(code: string, status: number) {
  return NextResponse.json({ error: { code } }, { status, headers: NO_STORE })
}

/** 404 e 401 passam como são; o resto do serviço vira "não deu agora", sem o corpo do serviço. */
function upstream(status: number) {
  if (status === 404) return refuse('NOT_FOUND', 404)
  if (status === 401) return refuse('UNAUTHENTICATED', 401)
  if (status === 403) return refuse('FORBIDDEN', 403)
  return refuse('SERVICE_UNAVAILABLE', 503)
}

const MESSAGE_AUTHORS = new Set(['professor', 'aluno'])

function message(raw: unknown): SchoolMessageView | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { id, author, kind, authorName, body, createdAt, readAt } = raw as Record<string, unknown>
  if (typeof id !== 'string' || typeof author !== 'string' || !MESSAGE_AUTHORS.has(author))
    return null
  if (typeof body !== 'string' || typeof createdAt !== 'string') return null
  if (authorName !== null && typeof authorName !== 'string') return null
  return {
    id,
    author: author as SchoolMessageView['author'],
    kind: kind === 'ajuda' ? 'ajuda' : 'recado',
    authorName,
    body,
    createdAt,
    readAt: typeof readAt === 'string' ? readAt : null,
  }
}

/** Lê os recados da família (`{threads}`); fora da forma, `null`. */
export function parseChildSchoolThreads(body: unknown): ChildSchoolThread[] | null {
  const threads = (body as { threads?: unknown } | null)?.threads
  if (!Array.isArray(threads) || threads.length > 50) return null
  const out: ChildSchoolThread[] = []
  for (const raw of threads) {
    if (typeof raw !== 'object' || raw === null) return null
    const { institutionName, className, activityId, activityTitle, messages } = raw as Record<
      string,
      unknown
    >
    if (
      typeof institutionName !== 'string' ||
      typeof className !== 'string' ||
      typeof activityId !== 'string' ||
      typeof activityTitle !== 'string' ||
      !Array.isArray(messages)
    )
      return null
    const list: SchoolMessageView[] = []
    for (const item of messages) {
      const parsed = message(item)
      if (!parsed) return null
      list.push(parsed)
    }
    out.push({ institutionName, className, activityId, activityTitle, messages: list })
  }
  return out
}

function schoolPath(profileId: string) {
  return `/institutions/family/children/${encodeURIComponent(profileId)}/school`
}

export function createChildSchoolRoutes(deps: { gatewayFetch: Fetch }) {
  return {
    school: {
      GET: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
        const id = ProfileId.safeParse((await ctx.params).id)
        if (!id.success) return refuse('NOT_FOUND', 404)
        const result = await deps.gatewayFetch(schoolPath(id.data.toLowerCase()))
        if (result.status !== 200) return upstream(result.status)
        const school = parseSchoolFamilyChild(result.body)
        if (!school) return refuse('SERVICE_UNAVAILABLE', 502)
        return NextResponse.json({ school }, { headers: NO_STORE })
      },
    },
    messages: {
      GET: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
        const id = ProfileId.safeParse((await ctx.params).id)
        if (!id.success) return refuse('NOT_FOUND', 404)
        const result = await deps.gatewayFetch(`${schoolPath(id.data.toLowerCase())}-messages`)
        if (result.status !== 200) return upstream(result.status)
        const threads = parseChildSchoolThreads(result.body)
        if (!threads) return refuse('SERVICE_UNAVAILABLE', 502)
        return NextResponse.json({ threads }, { headers: NO_STORE })
      },
    },
  }
}

/**
 * A leitura do SERVIDOR (Server Component: Crianças, a página do filho e o Início), só leitura:
 * `null` = não deu para ler (a tela some com a parte da escola, nunca diz "sem escola").
 */
export async function readChildSchool(
  read: Fetch,
  profileId: string,
): Promise<SchoolFamilyChildView | null> {
  if (!ProfileId.safeParse(profileId).success) return null
  const result = await read(schoolPath(profileId.toLowerCase())).catch(() => null)
  if (result?.status !== 200) return null
  return parseSchoolFamilyChild(result.body)
}

/** A escola de cada filho (uma leitura por filho, ao mesmo tempo). */
export async function readChildrenSchools(
  read: Fetch,
  profileIds: readonly string[],
): Promise<Record<string, SchoolFamilyChildView | null>> {
  const entries = await Promise.all(
    profileIds.map(async (id) => [id, await readChildSchool(read, id)] as const),
  )
  return Object.fromEntries(entries)
}
