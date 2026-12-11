import { ActivityAttemptCardSchema } from '@sistemazero/core/activity-attempts'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { CreativeTool } from '@sistemazero/core/creator-tools'
import { readKidsPlatformPreferences } from '@sistemazero/core/kids-platform'
import { PensaBoardListSchema, PensaProjectListItemSchema } from '@sistemazero/core/pensa'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { hasTool } from '@sistemazero/member-shell/lib/learner-tools'
import type { NativeCourseCollectionView } from '@sistemazero/member-shell/lib/types'
import type { GatewayModule, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { z } from 'zod'
import type { HomeAction, HomeCreation, HomeCreationRead, HomeSources } from '@/lib/home-model'
import { TOOL_SIGNATURE } from '@/lib/tool-signature'
import type { getCreativeTools } from '../server/creative-tools'

type Read = GatewayModule['gatewayFetchReadonly']
export type HomeCourseRead = GatewayResponse<NativeCourseCollectionView> | null
interface HomeReaders {
  read: Read
  initialCollection?: HomeCourseRead
  tracks: () => Promise<LearnerTracksView | null>
  creative: typeof getCreativeTools
  cloudIndex?: (
    tool: 'studio' | 'pinta' | 'molda',
    limit: number,
  ) => Promise<{ status: number; body: unknown }>
}

const safe = async <T>(read: () => Promise<T>): Promise<T | null> => {
  try {
    return await read()
  } catch {
    return null
  }
}
const options = { timeoutMs: 1500 }
const creationPage = z.object({
  items: z.array(
    z.union([
      z.object({
        itemId: z.string().min(1),
        name: z.string(),
        itemUpdatedAt: z.string(),
        deletedAt: z.string().nullable().optional(),
        /** A miniatura guardada com a criação (data URL pequena), quando há. */
        thumb: z.string().nullable().optional(),
      }),
      z.object({ itemId: z.string(), deletedAt: z.string() }),
    ]),
  ),
  nextCursor: z.string().nullable().optional(),
})
/** Só a miniatura que o members guardaria: imagem em data URL, até 20 mil caracteres. */
export function creationThumb(thumb: string | null | undefined): string | null {
  return typeof thumb === 'string' && thumb.startsWith('data:image/') && thumb.length <= 20_000
    ? thumb
    : null
}

const CLOUD = [
  { id: 'estudio-completo', tool: 'studio', parameter: 'projeto' },
  { id: 'pinta', tool: 'pinta', parameter: 'desenho' },
  { id: 'molda', tool: 'molda', parameter: 'criacao' },
] as const

async function cloudRead(
  read: Read,
  space: (typeof CLOUD)[number],
  editable: boolean,
  cloudIndex?: HomeReaders['cloudIndex'],
  limit = 4,
): Promise<HomeCreationRead> {
  const result = await safe(() =>
    cloudIndex
      ? cloudIndex(space.tool, limit)
      : read(`/members/creations/${space.tool}`, {
          ...options,
          query: { limit },
        }),
  )
  const page = creationPage.safeParse(result?.status === 200 ? result.body : null)
  if (!page.success) return { items: [], complete: false }
  const items: HomeCreation[] = page.data.items.flatMap<HomeCreation>((item) =>
    'name' in item && !item.deletedAt
      ? [
          {
            kind: 'creation',
            title: item.name,
            href: editable
              ? `${TOOL_SIGNATURE[space.id].href}?${space.parameter}=${encodeURIComponent(item.itemId)}`
              : '/criar#acervo',
            description: `Guardado em ${TOOL_SIGNATURE[space.id].nome}.`,
            coverImageUrl: creationThumb(item.thumb),
            updatedAt: item.itemUpdatedAt,
            tool: space.id,
          },
        ]
      : [],
  )
  return { items, complete: items.length > 0 || !page.data.nextCursor }
}

async function pensaRead(read: Read): Promise<HomeCreationRead> {
  const result = await safe(() =>
    read('/members/pensa/projects', {
      ...options,
      query: { status: 'active' },
    }),
  )
  const parsed = PensaProjectListItemSchema.array().safeParse(
    result?.status === 200 ? result.body : null,
  )
  if (!parsed.success) return { items: [], complete: false }
  return {
    complete: true,
    items: parsed.data.map<HomeCreation>(({ project }) => ({
      kind: 'creation',
      title: project.name,
      updatedAt: project.updatedAt,
      href: `/pensa?plano=${encodeURIComponent(project.id)}`,
      description: 'Seu plano guardado no Pensa.',
      coverImageUrl: null,
      tool: 'pensa',
    })),
  }
}

async function boardRead(read: Read, editable: boolean): Promise<HomeCreationRead> {
  const result = await safe(() => read('/members/pensa/boards', options))
  const boards = PensaBoardListSchema.safeParse(result?.status === 200 ? result.body : null)
  if (!boards.success) return { items: [], complete: false }
  return {
    complete: true,
    items: boards.data.map((board) => ({
      kind: 'creation',
      title: board.title,
      updatedAt: board.updatedAt,
      href: editable ? `/pensa?quadro=${encodeURIComponent(board.id)}` : '/criar#acervo',
      description: 'Sua ideia guardada no Pensa.',
      coverImageUrl: null,
      tool: 'pensa' as const,
    })),
  }
}

/**
 * O Meu acervo do Construtor (proposta visual de 11/12/2026, prancha P8): as criações de todas as
 * ferramentas numa lista só, da mais nova para a mais antiga, com os mesmos leitores do Início
 * (só metadados: nome, data, miniatura e o endereço para abrir).
 */
export async function readCreationArchive({
  read,
  cloudIndex,
  available,
  plannerAvailable,
  limit = 12,
}: {
  read: Read
  cloudIndex?: HomeReaders['cloudIndex']
  /** As ferramentas que abrem para a criança (as outras listam, mas levam ao Criar). */
  available: readonly CreativeTool[]
  plannerAvailable: boolean
  limit?: number
}): Promise<{ items: HomeCreation[]; complete: boolean }> {
  const abre = new Set(available)
  const reads = await Promise.all([
    ...CLOUD.map((space) => cloudRead(read, space, abre.has(space.id), cloudIndex, limit)),
    boardRead(read, abre.has('pensa')),
    ...(plannerAvailable ? [pensaRead(read)] : []),
  ])
  return {
    items: reads
      .flatMap((pagina) => pagina.items)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
    complete: reads.every((pagina) => pagina.complete),
  }
}

/** The discriminant selects preview or study before any personal reader is opened. */
function validateCollection(result: HomeCourseRead): HomeCourseRead {
  if (result?.status === 200) {
    const body = result.body
    if (
      !body ||
      !['study', 'content_preview'].includes(body.viewMode) ||
      !Array.isArray(body.courses)
    )
      throw Error('Não foi possível conferir o modo dos seus cursos. Tente novamente.')
  }
  return result
}
export async function readHomeCourseCollection(read: Read): Promise<HomeCourseRead> {
  return validateCollection(
    await safe(() =>
      read<NativeCourseCollectionView>('/members/courses', {
        ...options,
        query: { audience: 'kids' },
      }),
    ),
  )
}

/** Metadados apenas: nenhum editor, blob, instalação, tentativa ou projeto é criado no Início. */
export async function readHomeLearningData({
  read,
  initialCollection,
  tracks: readTracks,
  creative: readCreative,
  cloudIndex,
}: HomeReaders) {
  const collection =
    initialCollection === undefined
      ? await readHomeCourseCollection(read)
      : validateCollection(initialCollection)
  if (collection?.status !== 200 || collection.body?.viewMode === 'content_preview') {
    const sources: HomeSources = {
      courses: null,
      tracks: null,
      attempts: null,
      creations: [],
      availableTools: [],
    }
    return {
      sources,
      collection: collection?.status === 200 ? collection.body : null,
      creative: null,
      preference: undefined,
    }
  }
  const [tracks, creative, attemptResponse, preferenceResponse] = await Promise.all([
    safe(readTracks),
    safe(readCreative),
    safe(() => read('/members/activity-attempts', options)),
    safe(() =>
      read<{ creatorTools?: unknown; platform?: unknown }>('/members/preferences', options),
    ),
  ])
  const studyCourses = collection?.status === 200 ? studyCoursesOf(collection.body) : null
  const courses = Array.isArray(studyCourses) ? studyCourses : null
  const attempts = ActivityAttemptCardSchema.array().safeParse(
    attemptResponse?.status === 200 ? attemptResponse.body : null,
  )
  const tools = creative?.tools ?? []
  const available = tools.filter(
    (tool) =>
      tool.state === 'available' && (!tool.studioCurriculum || tool.studioCurriculum === 'ready'),
  )
  const availableIds = new Set<CreativeTool>(
    tools.filter((tool) => tool.state === 'available').map((tool) => tool.id),
  )
  const reads = await Promise.all([
    ...CLOUD.map((space) => cloudRead(read, space, availableIds.has(space.id), cloudIndex)),
    boardRead(read, availableIds.has('pensa')),
    ...(creative?.learner && hasTool(creative.learner, 'pensa') ? [pensaRead(read)] : []),
  ])
  if (
    !creative ||
    tools.some((tool) => tool.state === 'unavailable' || tool.studioCurriculum === 'unavailable')
  )
    reads.push({ items: [], complete: false })
  const sources: HomeSources = {
    courses,
    tracks,
    attempts: attempts.success ? attempts.data : null,
    creations: reads,
    availableTools: available.map(
      (tool): HomeAction => ({
        kind: 'tool',
        title: TOOL_SIGNATURE[tool.id].nome,
        href: TOOL_SIGNATURE[tool.id].href,
        description: 'Uma ferramenta disponível para criar do seu jeito.',
        coverImageUrl: null,
      }),
    ),
  }
  const preference =
    preferenceResponse?.status === 200
      ? readKidsPlatformPreferences({ version: 1, platform: preferenceResponse.body?.platform })
      : undefined
  return {
    sources,
    collection: collection?.status === 200 ? collection.body : null,
    creative,
    preference,
  }
}

/**
 * Todas as criações da criança para a grade do Criar (proposta visual do Arquiteto, prancha P9):
 * as do Estúdio, do Pinta e do Molda guardadas na conta (até 24 de cada), os quadros e os planos do
 * Pensa, da mais recente para a mais antiga. Só metadados, como no Início.
 */
export async function readCreationsGrid({
  read,
  cloudIndex,
  editable,
}: {
  read: Read
  cloudIndex?: HomeReaders['cloudIndex']
  editable: (tool: (typeof CLOUD)[number]['id'] | 'pensa') => boolean
}): Promise<{ items: HomeCreation[]; complete: boolean }> {
  const reads = await Promise.all([
    ...CLOUD.map((space) => cloudRead(read, space, editable(space.id), cloudIndex, 24)),
    boardRead(read, editable('pensa')),
    pensaRead(read),
  ])
  return {
    items: reads
      .flatMap((item) => item.items)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
    complete: reads.every((item) => item.complete),
  }
}
