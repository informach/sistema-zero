import { lerVagasDoPacote } from '@/server/vagas-do-pacote'
import 'server-only'
import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import {
  ParentChildBandsSchema,
  type ParentDashboard,
  ParentDashboardSchema,
} from '@sistemazero/core/family-identity/parent-dashboard'
import { type ParentGames, ParentGamesSchema } from '@sistemazero/core/family-identity/parent-games'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { ParentLessonNotesSchema } from '@sistemazero/core/learning/lesson-learner-notes'
import type { LiveCatalogView } from '@sistemazero/core/live'
import { isParentDailyLimit, type ParentControls } from '@sistemazero/core/parent-controls'
import type { ChildUsageView } from '@sistemazero/core/usage-time'
import { studyCourseOf, studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import {
  canAddProfile,
  resolveProfileAllowance,
} from '@sistemazero/member-shell/lib/profile-allowance'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { createLiveRoutes } from '@sistemazero/member-shell/routes/live'
import { z } from 'zod'
import type { ChildSchoolThread } from '@/lib/child-school'
import { nextLessonOf } from '@/lib/course-outline'
import {
  FALHOU,
  type HomeChild,
  type HomeCommunityChannel,
  type HomeCreation,
  type HomeMural,
  type HomeRead,
  type HomeRhythm,
  type HubRead,
  lido,
  type Read,
  type SchoolHomeChild,
  type SchoolTeacherNote,
} from '@/lib/home-data'
import { cursoEmAndamento } from '@/lib/inicio'
import { soCompras } from '@/lib/inicio-adulto'
import {
  type LearnCourse,
  learnCoursesOf,
  nextTrackCourse,
  savedShelf,
  withParentCourses,
} from '@/lib/learn-shelves'
import type { PendingDecisions } from '@/lib/pending-decisions'
import type { CatalogCourseView, ParentReportPrefsView } from '@/lib/types'
import { type FamilyChildProfile, readFamilyChildren } from '@/server/family-children'
import { parentGames, parentLessonNotes } from '@/server/guardian-management'
import { readHomeChannels } from '@/server/home-channels'
import {
  getCourseNextStepReadonly,
  getMyCourse,
  getProfileAllowanceReadonly,
  getTeacherThreadsUnreadReadonly,
  listCatalog,
  listMyCourses,
  listParentCatalog,
  listParentCourses,
  listSavedCoursesReadonly,
  listTeacherThreadsReadonly,
} from '@/server/members'
import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { lerRota, readPendingDecisions } from '@/server/pending-decisions'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { childSchoolRoutes, readChildrenSchoolsReadonly } from '@/server/school-routes'
import { shell } from '@/server/shell-context'
import { readShowcasePage } from '@/server/showcase'
import { readAccountCreations } from './account-creations'
import { ler } from './aprender-leituras'

export { homeRequest } from './home-request'

/**
 * O Início do Família (Mesa da família, lote 2): tudo o que a página mostra, lido no servidor e em
 * paralelo. Cada leitura é em melhor esforço e diz se deu certo (`Read<T>`): a que falha vira
 * `{state: 'falhou'}` sozinha, sem derrubar as outras e sem virar zero ou lista vazia. Só a lista
 * dos cursos é obrigatória (sem ela a página dá erro, como antes).
 *
 * As leituras da criança chamam as rotas BFF de sempre aqui mesmo (`lerRota`), com a sessão do
 * documento (`x-sz-session`) que `homeRequest` sintetiza: a guarda e a recusa são as das rotas.
 */

/**
 * As leituras dos responsáveis, carregadas só depois da lista dos cursos: a prévia da
 * equipe e quem só importa os tipos não montam o shell das rotas.
 */
type Rotas = typeof import('@/server/parent-reads')['parentReads']

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000
/** Quantos canais do fórum adulto e quantas conversas por canal o cartão "Na comunidade" lê. */
const CANAIS_LIDOS = 8
const CONVERSAS_POR_CANAL = 20

type Reply<T> = { status: number; body?: T | null }
const ok200 = <T>(reply: Reply<T>): T | null => (reply.status === 200 ? (reply.body ?? null) : null)

/** O corpo JSON de uma resposta 2xx de rota BFF; `null` no resto. */
async function corpoDaRota(call: () => Response | Promise<Response>): Promise<unknown> {
  const response = await Promise.resolve()
    .then(call)
    .catch(() => null)
  if (!response?.ok) return null
  return response.json().catch(() => null)
}

const ChildrenStatsSchema = z
  .object({
    children: z.array(ParentDashboardSchema),
    pendingProfileIds: z.array(IdentityUuidSchema).optional(),
  })
  .strict()

const UsageSchema = z.object({
  usage: z.object({
    todaySeconds: z.number().nonnegative(),
    days: z.array(z.object({ day: z.string(), seconds: z.number().nonnegative() })).max(31),
    weekSeconds: z.number().nonnegative(),
    activeDays: z.number().int().nonnegative(),
  }),
})

const ReportPrefsSchema = z.object({
  disabled: z.boolean(),
  nextSendAt: z.string().nullable().optional(),
})

/** O resumo de cada criança: uma leitura para todas; a criança que não veio (ou pendente) falha. */
async function readChildrenStats(
  request: Request,
  routes: Rotas,
): Promise<Read<ReadonlyMap<string, ParentDashboard>>> {
  const body = await corpoDaRota(() =>
    requireParentGateAccountOnly(routes.childrenStats.GET)(request, undefined),
  )
  const parsed = ChildrenStatsSchema.safeParse(body)
  if (!parsed.success) return FALHOU
  return lido(new Map(parsed.data.children.map((child) => [child.profileId.toLowerCase(), child])))
}

async function readBands(ids: readonly string[]) {
  const bands = await shell.members
    .getChildBandsReadonly([...ids])
    .then((response) =>
      response.status === 200 ? ParentChildBandsSchema.safeParse(response.body) : null,
    )
    .catch(() => null)
  return new Map(
    bands?.success ? bands.data.bands.map((fact) => [fact.profileId.toLowerCase(), fact.band]) : [],
  )
}

async function readChild(
  request: Request,
  routes: Rotas,
  child: FamilyChildProfile,
  withGames: boolean,
): Promise<Pick<HomeChild, 'notes' | 'usage' | 'controls' | 'games'>> {
  const [notes, usage, controls, games] = await Promise.all([
    lerRota(request, parentLessonNotes.GET, child, 'lesson-notes').then((body) => {
      const parsed = ParentLessonNotesSchema.safeParse(body)
      return parsed.success && parsed.data.profileId.toLowerCase() === child.id.toLowerCase()
        ? lido([...parsed.data.notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
        : FALHOU
    }),
    lerRota(
      request,
      requireParentGateAccountOnly(routes.parentChildUsage.GET),
      child,
      'usage',
    ).then((body): Read<ChildUsageView> => {
      const parsed = UsageSchema.safeParse(body)
      return parsed.success ? lido(parsed.data.usage) : FALHOU
    }),
    lerRota(
      request,
      requireParentGateAccountOnly(routes.parentChildControls.GET),
      child,
      'controls',
    ).then((body): Read<ParentControls> => {
      const controls = (body as { controls?: unknown } | null)?.controls
      return typeof controls === 'object' &&
        controls !== null &&
        'dailyLimitMinutes' in controls &&
        isParentDailyLimit(controls.dailyLimitMinutes)
        ? lido(controls as ParentControls)
        : FALHOU
    }),
    withGames
      ? lerRota(request, parentGames.GET, child, 'games').then((body): Read<ParentGames> => {
          const parsed = ParentGamesSchema.safeParse(body)
          return parsed.success && parsed.data.profileId.toLowerCase() === child.id.toLowerCase()
            ? lido(parsed.data)
            : FALHOU
        })
      : Promise.resolve(null),
  ])
  return { notes, usage, controls, games }
}

/** As crianças com as leituras delas; cada leitura falha sozinha. */
async function readChildren(
  request: Request,
  routes: Rotas,
  children: readonly FamilyChildProfile[],
): Promise<HomeChild[]> {
  if (!children.length) return []
  const withGames = children.length === 1
  const [stats, bands, reads] = await Promise.all([
    readChildrenStats(request, routes).catch(() => FALHOU),
    readBands(children.map((child) => child.id)),
    Promise.all(
      children.map(async (child) => ({
        child,
        read: await readChild(request, routes, child, withGames),
      })),
    ),
  ])
  return reads.map(({ child, read }): HomeChild => {
    const dashboard =
      stats.state === 'ok' ? (stats.value.get(child.id.toLowerCase()) ?? null) : null
    return {
      id: child.id,
      name: child.name,
      photoUrl: child.photoUrl,
      band: bands.get(child.id.toLowerCase()) ?? dashboard?.band.band ?? null,
      ...(child.attention ? { attention: child.attention } : {}),
      stats: dashboard ? lido(dashboard) : FALHOU,
      ...read,
    }
  })
}

/** "Na comunidade": o canal do fórum adulto com mais conversas começadas nos últimos 7 dias. */
async function readCommunity(now: Date): Promise<HubRead<HomeCommunityChannel | null>> {
  const channels = await readHomeChannels(CREATOR_CLUB_SLUGS.adult)
  if (channels.state !== 'ok') return channels
  const items = channels.value
  const since = new Date(now.getTime() - SETE_DIAS)
  const counts = await Promise.all(
    items.slice(0, CANAIS_LIDOS).map(async (channel) => {
      const page = await shell.hub
        .listThreads(channel.id, { limit: CONVERSAS_POR_CANAL, sort: 'recent' })
        .catch(() => null)
      const threads = page ? ok200(page) : null
      if (!threads || !Array.isArray(threads.items)) return null
      const fresh = threads.items.filter(
        (thread) =>
          !thread.pending &&
          thread.status === 'visible' &&
          Date.parse(thread.createdAt) >= since.getTime(),
      )
      return {
        id: channel.id,
        slug: channel.slug,
        name: channel.name,
        newThreads: fresh.length,
        // A página veio cheia de conversas novas: há (pelo menos) mais uma página.
        more: fresh.length === threads.items.length && threads.hasMore,
        since: since.toISOString(),
      }
    }),
  )
  const read = counts.filter((count) => count !== null)
  const best = read.reduce<HomeCommunityChannel | null>(
    (top, count) => (count.newThreads > (top?.newThreads ?? 0) ? count : top),
    null,
  )
  // Sem canal com novidade entre os lidos e algum canal que falhou: não dá para dizer "nada novo".
  if (!best && read.length < counts.length) return FALHOU
  return lido(best)
}

async function readRhythm(): Promise<Read<HomeRhythm>> {
  return ler(
    () => shell.members.getGamificationReadonly(),
    (reply) => {
      const streak = ok200(reply)?.streak
      if (!streak) return FALHOU
      const weekDays =
        Array.isArray(streak.weekDays) &&
        streak.weekDays.length === 7 &&
        streak.weekDays.every((day) => typeof day === 'boolean')
          ? streak.weekDays
          : null
      return lido({ weekDays, daysThisWeek: weekDays ? weekDays.filter(Boolean).length : null })
    },
  )
}

/** O recado mais novo da professora, em qualquer atividade (só leitura, pela rota da aba Escola). */
async function readTeacherNote(
  request: Request,
  child: Pick<FamilyChildProfile, 'id'>,
): Promise<Read<SchoolTeacherNote | null>> {
  const body = await lerRota(
    request,
    requireParentGateAccountOnly(childSchoolRoutes.messages.GET),
    child,
    'escola/recados',
  )
  const threads = (body as { threads?: unknown } | null)?.threads
  if (!Array.isArray(threads)) return FALHOU
  const notes = (threads as ChildSchoolThread[]).flatMap((thread) =>
    Array.isArray(thread?.messages)
      ? thread.messages
          .filter(
            (message) =>
              message.author === 'professor' &&
              typeof message.body === 'string' &&
              typeof message.createdAt === 'string',
          )
          .map((message) => ({
            body: message.body,
            createdAt: message.createdAt,
            className: thread.className,
          }))
      : [],
  )
  return lido(notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null)
}

/**
 * A família só com o acesso da escola (sem curso nem plano): os itens do Início da escola, com o
 * recado mais novo da professora de cada criança (lido aqui, sem "Lendo…" no navegador). A faixa
 * entra depois, da leitura das crianças.
 */
async function readSchoolOnly(
  request: Request,
  children: readonly FamilyChildProfile[],
): Promise<Omit<SchoolHomeChild, 'band'>[] | null> {
  const schools = await readChildrenSchoolsReadonly(children.map((child) => child.id)).catch(
    () => null,
  )
  if (!schools) return null
  const items = children.flatMap((child) => {
    const school = schools[child.id]
    return school?.enrollments.length ? [{ ...child, school }] : []
  })
  if (!items.length) return null
  // Plano que não deu para ler não vira "sem plano".
  const plan = await shell.familyPlans.readFamilyPlan().catch(() => ({ state: 'unknown' }))
  if (plan.state !== 'none') return null
  return Promise.all(
    items.map(async (item) => ({
      id: item.id,
      name: item.name,
      photoUrl: item.photoUrl,
      school: item.school,
      recado: await readTeacherNote(request, item).catch(() => FALHOU),
    })),
  )
}

/** "Seu jogo em andamento": a criação do Estúdio salva por último (a primeira página do índice). */
async function readCreation(session: SessionUser | null): Promise<Read<HomeCreation | null>> {
  const response = await readAccountCreations(session, 'studio').catch(() => null)
  const items = response?.status === 200 ? response.body?.items : null
  if (!Array.isArray(items)) return FALHOU
  let last: HomeCreation | null = null
  for (const item of items) {
    if (item.deletedAt || !('name' in item) || typeof item.itemUpdatedAt !== 'string') continue
    if (!last || item.itemUpdatedAt > last.itemUpdatedAt)
      last = { itemId: item.itemId, name: item.name, itemUpdatedAt: item.itemUpdatedAt }
  }
  return lido(last)
}

/** "No Mural": quantos jogos de adultos entraram no Mural nos últimos 7 dias. */
async function readMural(viewerId: string | null, now: Date): Promise<HubRead<HomeMural>> {
  const page = await readShowcasePage(viewerId)
  if (!page) return FALHOU
  if (page === 'fechado') return { state: 'fechado' }
  const since = new Date(now.getTime() - SETE_DIAS)
  const novos = page.items.filter((thread) => Date.parse(thread.createdAt) >= since.getTime())
  return lido({
    novos: novos.length,
    // A página veio cheia de jogos novos: há (pelo menos) mais uma.
    mais: novos.length > 0 && novos.length === page.items.length && page.hasMore,
    since: since.toISOString(),
  })
}

/**
 * O Início. `request` é o pedido das rotas da criança (`homeRequest`); pode vir como função, para
 * só ser montado depois da lista dos cursos (a prévia da equipe não lê nada da pessoa).
 */
export async function readHome(
  requestOf: Request | (() => Promise<Request>),
  session: SessionUser | null,
  now: Date = new Date(),
): Promise<HomeRead> {
  const collection = await listMyCourses().catch(() => null)
  if (collection?.status !== 200) return { kind: 'cursos-falharam' }
  if (collection.body?.viewMode === 'content_preview')
    return { kind: 'previa', courses: collection.body.courses }
  const adultCourses = studyCoursesOf(collection.body)
  if (!adultCourses) return { kind: 'cursos-falharam' }
  const request = typeof requestOf === 'function' ? await requestOf() : requestOf
  const routes: Rotas = (await import('@/server/parent-reads')).parentReads

  // Recados, catálogo e comunidade não bloqueiam a retomada nem as leituras dos filhos.
  const complementos = Promise.all([
    ler(listTeacherThreadsReadonly, (reply) => {
      const body = ok200(reply)
      return Array.isArray(body?.threads) ? lido(body.threads) : FALHOU
    }),
    ler(getTeacherThreadsUnreadReadonly, (reply) => {
      const count = ok200(reply)?.count
      return typeof count === 'number' ? lido(count) : FALHOU
    }),
    ler(listCatalog, (reply) => {
      const body = ok200(reply)
      return Array.isArray(body?.courses) ? lido(body.courses) : FALHOU
    }),
    ler(listSavedCoursesReadonly, (reply) => {
      const body = ok200(reply)
      return Array.isArray(body?.courses) ? lido(body.courses) : FALHOU
    }),
    readRhythm(),
    readCommunity(now).catch(() => FALHOU),
    ler(
      () => readPendingDecisions(request),
      (result): Read<PendingDecisions> => (result ? lido(result) : FALHOU),
    ),
    listParentCatalog().catch(() => null),
  ])
  const [directory, tracks, parentCollection] = await Promise.all([
    readFamilyChildren(session).catch(() => null),
    // As trilhas do adulto (Realizador e livres): o próximo curso segue a ordem delas.
    ler(
      () => shell.members.bandTracksReadonly(),
      (view) => (view ? lido(view) : FALHOU),
    ),
    listParentCourses().catch(() => null),
  ])
  const parents = parentCollection?.status === 200 ? studyCoursesOf(parentCollection.body) : null
  const myCourses = withParentCourses(adultCourses, parents ?? [])
  const parentIds = new Set(myCourses.slice(adultCourses.length).map((item) => item.courseId))
  const profiles = directory ?? []
  const temCrianca = profiles.length > 0

  const continuationRead = readContinuation(
    myCourses,
    tracks.state === 'ok' ? tracks.value : null,
    parentIds,
  )
  const [
    continuation,
    semPlanoConfirmado,
    escola,
    children,
    reportPrefs,
    workshops,
    vagaParaCrianca,
    semCrianca,
    muralSemCurso,
    [threads, unread, adultCatalog, saved, rhythm, community, decisions, parentCatalog],
  ] = await Promise.all([
    continuationRead,
    !temCrianca && directory !== null && parents !== null && soCompras(myCourses)
      ? shell.familyPlans
          .readFamilyPlan()
          .then((plan) => plan.state === 'none')
          .catch(() => false)
      : false,
    temCrianca && parents !== null && myCourses.length === 0
      ? readSchoolOnly(request, profiles)
      : Promise.resolve(null),
    readChildren(request, routes, profiles),
    temCrianca
      ? ler(
          () =>
            corpoDaRota(() =>
              requireParentGateAccountOnly(routes.parentReportPrefs.GET)(request, undefined),
            ),
          (body): Read<ParentReportPrefsView> => {
            const parsed = ReportPrefsSchema.safeParse(body)
            return parsed.success ? lido(parsed.data) : FALHOU
          },
        )
      : Promise.resolve(null),
    temCrianca
      ? ler(
          () =>
            corpoDaRota(() =>
              requireParentGateAccountOnly(createLiveRoutes(shell).parentLive)(
                new Request(new URL('/api/familia/live/enrollments', request.url), {
                  headers: request.headers,
                  signal: request.signal,
                }),
                { params: Promise.resolve({ path: ['enrollments'] }) },
              ),
            ),
          (body): Read<LiveCatalogView> => {
            const view = body as Partial<LiveCatalogView> | null
            return view && Array.isArray(view.enrollments) && Array.isArray(view.sessions)
              ? lido(view as LiveCatalogView)
              : FALHOU
          },
        )
      : Promise.resolve(null),
    // Sem perfil de criança: a vaga do plano decide se aparece o cartão de cadastrar uma criança.
    temCrianca || directory === null
      ? Promise.resolve(false)
      : Promise.all([
          getProfileAllowanceReadonly().catch(() => ({ status: 503, body: null })),
          lerVagasDoPacote(session),
        ])
          .then(([allowance, vagas]) =>
            vagas?.kind === 'pacote'
              ? vagas.usadas < vagas.limite
              : canAddProfile(
                  resolveProfileAllowance({
                    status: allowance.status,
                    maxProfiles: allowance.body?.maxProfiles,
                  }),
                  0,
                ),
          )
          .catch(() => false),
    // Sem perfil de criança: a resposta das boas-vindas, o jogo em andamento e o Mural.
    temCrianca || directory === null ? Promise.resolve(null) : readSemCrianca(session, now),
    // Com criança e sem curso em andamento, "No Mural" ocupa o lugar do "Para você"
    // (prancha InicioSemCurso); só então o Mural é lido.
    temCrianca
      ? continuationRead.then((lida) =>
          cursoEmAndamento(lida) ? null : readMural(session?.id ?? null, now).catch(() => FALHOU),
        )
      : Promise.resolve(null),
    complementos,
  ])
  const catalog =
    adultCatalog.state === 'ok' &&
    parentCatalog?.status === 200 &&
    Array.isArray(parentCatalog.body?.courses)
      ? lido(withParentCourses(adultCatalog.value, parentCatalog.body.courses))
      : FALHOU

  return {
    kind: 'inicio',
    myCourses,
    ...continuation,
    tracks,
    catalog,
    savedCourses: savedOf(saved, catalog, myCourses),
    recados: { threads, unread },
    children,
    temCrianca,
    decisions,
    aparelhos:
      decisions.state === 'ok'
        ? decisions.value.items.flatMap((item) => (item.kind === 'aparelho' ? [item] : []))
        : [],
    reportPrefs,
    workshops,
    rhythm,
    community,
    vagaParaCrianca,
    semPlanoConfirmado,
    cursosParaPaisFalharam: parents === null,
    diretorioFalhou: directory === null,
    propositos: semCrianca?.propositos,
    boasVindas: semCrianca?.boasVindas ?? null,
    criacao: semCrianca?.criacao ?? null,
    mural: semCrianca?.mural ?? muralSemCurso,
    escola:
      escola?.map((item) => ({
        ...item,
        band: children.find((child) => child.id === item.id)?.band ?? null,
      })) ?? null,
  }
}

/** O que só o Início sem criança lê, em paralelo e cada um em melhor esforço. */
async function readSemCrianca(session: SessionUser | null, now: Date) {
  const [identity, criacao, mural] = await Promise.all([
    readPublicIdentityReadonly().catch(() => null),
    readCreation(session).catch(() => FALHOU),
    readMural(session?.id ?? null, now).catch(() => FALHOU),
  ])
  return {
    boasVindas: identity?.welcomeAudience ?? null,
    propositos: identity?.welcomePurposes,
    criacao,
    mural,
  }
}

type StudyCourses = NonNullable<ReturnType<typeof studyCoursesOf>>

/** O "continuar": o próximo curso pelas trilhas, o detalhe dele, a próxima aula e o próximo passo. */
async function readContinuation(
  myCourses: StudyCourses,
  tracks: Parameters<typeof nextTrackCourse>[0],
  parentIds: ReadonlySet<string>,
) {
  // No Início, retomar tem prioridade sobre uma trilha ainda não iniciada. A ordem em Aprender permanece a da trilha.
  const emAndamento = myCourses.filter(
    (item) =>
      item.progress.completedLessons < item.progress.totalLessons &&
      (item.progress.completedLessons > 0 || item.continueLessonId != null),
  )
  const nextCourse = nextTrackCourse(tracks, emAndamento.length ? emAndamento : myCourses)
  const detail = nextCourse
    ? await getMyCourse(
        nextCourse.courseSlug,
        parentIds.has(nextCourse.courseId) ? { parents: true } : undefined,
      ).catch(() => null)
    : null
  const course = studyCourseOf(detail?.status === 200 ? detail.body : null)
  // O próximo passo anotado ao parar ou no fim da aula (Realizador): melhor esforço.
  const nextStepRead = course
    ? await getCourseNextStepReadonly(course.slug).catch(() => null)
    : null
  const note = nextStepRead?.status === 200 ? (nextStepRead.body?.nextStep ?? null) : null
  const nextStep = note?.text ?? null
  const nextStepNote = note ? { lessonId: note.lessonId, updatedAt: note.updatedAt } : null
  const candidate = course ? nextLessonOf(course) : null
  // Curso cujas aulas já estão todas feitas não tem aula para continuar: o cartão sai.
  const next = candidate && !candidate.lesson.completed ? candidate : null
  return { nextCourse, course, next, nextStep, nextStepNote }
}

/** "Minha lista" cruzada com o catálogo. A lista com itens e o catálogo fora: não dá para mostrar. */
function savedOf(
  saved: Read<Parameters<typeof savedShelf>[0]>,
  catalog: Read<CatalogCourseView[]>,
  myCourses: StudyCourses,
): Read<LearnCourse[]> {
  if (saved.state !== 'ok') return FALHOU
  if (!saved.value.length) return lido([])
  if (catalog.state !== 'ok') return FALHOU
  return lido(savedShelf(saved.value, learnCoursesOf(catalog.value, myCourses)))
}
