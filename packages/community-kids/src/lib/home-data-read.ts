import { ActivityAttemptCardSchema } from '@sistemazero/core/activity-attempts'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { CreativeTool } from '@sistemazero/core/creator-tools'
import { readKidsPlatformPreferences } from '@sistemazero/core/kids-platform'
import { PensaProjectListItemSchema } from '@sistemazero/core/pensa'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import type { NativeCourseCollectionView } from '@sistemazero/member-shell/lib/types'
import type { GatewayModule } from '@sistemazero/member-shell/server/gateway'
import { z } from 'zod'
import type { HomeAction, HomeCreation, HomeCreationRead, HomeSources } from '@/lib/home-model'
import { TOOL_SIGNATURE } from '@/lib/tool-signature'
import type { getCreativeTools } from '../server/creative-tools'

type Read = GatewayModule['gatewayFetchReadonly']
interface HomeReaders {
  read: Read
  tracks: () => Promise<LearnerTracksView | null>
  creative: typeof getCreativeTools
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
      }),
      z.object({ itemId: z.string(), deletedAt: z.string() }),
    ]),
  ),
  nextCursor: z.string().nullable().optional(),
})
const CLOUD = [
  { id: 'estudio-completo', tool: 'studio', parameter: 'projeto' },
  { id: 'pinta', tool: 'pinta', parameter: 'desenho' },
  { id: 'molda', tool: 'molda', parameter: 'criacao' },
] as const

async function cloudRead(
  read: Read,
  space: (typeof CLOUD)[number],
  editable: boolean,
): Promise<HomeCreationRead> {
  const result = await safe(() =>
    read(`/members/creations/${space.tool}`, {
      ...options,
      query: { limit: 4 },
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
            coverImageUrl: null,
            updatedAt: item.itemUpdatedAt,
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
    })),
  }
}

/** Metadados apenas: nenhum editor, blob, instalação, tentativa ou projeto é criado no Início. */
export async function readHomeLearningData({
  read,
  tracks: readTracks,
  creative: readCreative,
}: HomeReaders) {
  const [collection, tracks, creative, attemptResponse, preferenceResponse] = await Promise.all([
    safe(() =>
      read<NativeCourseCollectionView>('/members/courses', {
        ...options,
        query: { audience: 'kids' },
      }),
    ),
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
    ...CLOUD.map((space) => cloudRead(read, space, availableIds.has(space.id))),
    ...(availableIds.has('pensa') ? [pensaRead(read)] : []),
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
