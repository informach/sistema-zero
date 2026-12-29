import 'server-only'
import type {
  SchoolActivitiesPageView,
  SchoolActivityResultsView,
  SchoolActivityView,
  SchoolBandTracksView,
  SchoolClassView,
  SchoolLibraryView,
  SchoolUnitView,
} from '@sistemazero/core/institutions'
import type { LessonCurriculumRefView } from '@sistemazero/core/learning/curriculum-refs'
import { SocioemotionalSkillSchema } from '@sistemazero/core/socioemotional'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import {
  aggregateReport,
  inPeriod,
  type LessonMarks,
  type ReportActivityInput,
  type SchoolReport,
} from '@/lib/school-report'
import { schoolPath } from './space-bff'

/**
 * G12: lê o relatório da turma no período, pelo espaço da escola (as atividades e o resultado de
 * cada uma) e pelo Members (a BNCC e as competências das aulas, a BNCC da Biblioteca Escolar e o
 * que é desafio na faixa da turma). Serve à página (leitura
 * sem renovar o token) e à planilha e ao PDF (com renovação): quem chama passa a função de leitura.
 */
export type ReportFetcher = <T>(path: string, opts?: CallOpts) => Promise<GatewayResponse<T>>

export interface ReportFilter {
  classId: string
  from: string
  to: string
}

/** Até quantas atividades do período entram (as mais recentes; o relatório avisa quando corta). */
const MAX_ACTIVITIES = 30
const RESULT_PAGES = 2
/**
 * Revisão da A2: o teto de páginas de 100 atividades por situação (abertas e encerradas), as mais
 * novas primeiro. O período não corta a leitura antes (a atividade criada antes pode ter sido
 * atribuída dentro dele), então o teto segura a turma com histórico enorme.
 */
export const REPORT_ACTIVITY_PAGES = 5
const ACTIVITY_PAGE_SIZE = 100

export type ReportRead =
  | { ok: true; report: SchoolReport }
  | { ok: false; reason: 'turma' | 'servico'; status: number }

type ActivitiesRead =
  | { ok: true; items: SchoolActivityView[]; capped: boolean }
  | { ok: false; status: number }

/** As atividades da turma, abertas e encerradas, seguindo o cursor até o teto de páginas. */
async function activitiesOf(
  fetcher: ReportFetcher,
  institutionId: string,
  classId: string,
): Promise<ActivitiesRead> {
  const byId = new Map<string, SchoolActivityView>()
  let capped = false
  for (const state of ['abertas', 'encerradas']) {
    let cursor: string | null = null
    for (let page = 0; page < REPORT_ACTIVITY_PAGES; page++) {
      const res: GatewayResponse<SchoolActivitiesPageView> =
        await fetcher<SchoolActivitiesPageView>(schoolPath({ institutionId }, '/activities'), {
          query: { classId, state, limit: ACTIVITY_PAGE_SIZE, ...(cursor ? { cursor } : {}) },
        })
      if (res.status !== 200 || !Array.isArray(res.body?.items))
        return { ok: false, status: res.status === 200 ? 502 : res.status }
      // A atividade encerrada entre as duas leituras aparece nas duas: vale uma vez.
      for (const item of res.body.items) byId.set(item.id, item)
      cursor = res.body.nextCursor
      if (!cursor) break
    }
    if (cursor) capped = true
  }
  return { ok: true, items: [...byId.values()], capped }
}

async function resultsOf(
  fetcher: ReportFetcher,
  institutionId: string,
  activity: SchoolActivityView,
): Promise<ReportActivityInput> {
  const rows: SchoolActivityResultsView['rows'] = []
  let cursor: string | null = null
  for (let page = 0; page < RESULT_PAGES; page++) {
    const res: GatewayResponse<SchoolActivityResultsView> =
      await fetcher<SchoolActivityResultsView>(
        schoolPath({ institutionId }, `/activities/${activity.id}/results`),
        { query: { limit: 60, ...(cursor ? { cursor } : {}) } },
      )
    if (res.status !== 200 || !Array.isArray(res.body?.rows) || res.body.progressUnavailable)
      return { activity, rows: null }
    rows.push(...res.body.rows)
    cursor = res.body.nextCursor
    if (!cursor) break
  }
  return { activity, rows }
}

async function refsOf(
  fetcher: ReportFetcher,
  lessonIds: string[],
): Promise<Map<string, LessonMarks> | null> {
  if (!lessonIds.length) return new Map()
  const res = await fetcher<{
    lessons?: { lessonId: string; refs: LessonCurriculumRefView[]; socioSkills?: unknown }[]
  }>('/members/school/curriculum-refs', {
    method: 'POST',
    body: { lessonIds: lessonIds.slice(0, 60) },
  })
  if (res.status !== 200 || !Array.isArray(res.body?.lessons)) return null
  return new Map(
    res.body.lessons.map((lesson): [string, LessonMarks] => [
      lesson.lessonId,
      {
        refs: lesson.refs ?? [],
        // U3: as competências do curso (a que o core não conhece fica de fora, nada inventado).
        socioSkills: (Array.isArray(lesson.socioSkills) ? lesson.socioSkills : []).flatMap(
          (skill) => {
            const parsed = SocioemotionalSkillSchema.safeParse(skill)
            return parsed.success ? [parsed.data] : []
          },
        ),
      },
    ]),
  )
}

/** As habilidades da BNCC de cada atividade da Biblioteca Escolar (`null`: não deu para ler). */
async function libraryCodesOf(
  fetcher: ReportFetcher,
  needed: boolean,
): Promise<Map<string, string[]> | null> {
  if (!needed) return new Map()
  const res = await fetcher<SchoolLibraryView>('/members/school/library')
  if (res.status !== 200 || !Array.isArray(res.body?.activities)) return null
  return new Map(res.body.activities.map((a) => [a.activityId, [...a.curricularCodes]]))
}

/**
 * Trilhas por faixa (U3): o que é desafio na faixa da turma (as aulas dos cursos e as atividades
 * marcadas como desafio nas trilhas da faixa à frente). `null`: não deu para ler.
 */
async function challengeContentOf(
  fetcher: ReportFetcher,
  band: SchoolClassView['ageBand'],
): Promise<Set<string> | null> {
  const res = await fetcher<SchoolBandTracksView>('/members/school/band-tracks', {
    query: { band },
  })
  if (res.status !== 200 || res.body?.band !== band) return null
  return new Set(
    (res.body.challenges?.items ?? []).flatMap((item) =>
      item.kind === 'course' ? (item.lessons ?? []).map((l) => l.lessonId) : [item.id],
    ),
  )
}

export async function loadSchoolReport(
  fetcher: ReportFetcher,
  institutionId: string,
  filter: ReportFilter,
): Promise<ReportRead> {
  const [unit, classes] = await Promise.all([
    fetcher<{ school?: SchoolUnitView }>(schoolPath({ institutionId })),
    fetcher<{ classes?: SchoolClassView[] }>(schoolPath({ institutionId }, '/classes')),
  ])
  if (unit.status !== 200 || classes.status !== 200 || !Array.isArray(classes.body?.classes))
    return {
      ok: false,
      reason: 'servico',
      status: unit.status !== 200 ? unit.status : classes.status,
    }
  const klass = classes.body.classes.find((c) => c.id === filter.classId)
  if (!klass) return { ok: false, reason: 'turma', status: 404 }
  const all = await activitiesOf(fetcher, institutionId, klass.id)
  if (!all.ok) return { ok: false, reason: 'servico', status: all.status }
  const inRange = all.items
    .filter((a) => a.status !== 'rascunho' && inPeriod(a, filter.from, filter.to))
    .sort((a, b) => (b.openedAt ?? '').localeCompare(a.openedAt ?? ''))
  // As 30 mais recentes do período, mostradas na ordem do calendário.
  const chosen = inRange.slice(0, MAX_ACTIVITIES).reverse()
  const truncated = inRange.length > MAX_ACTIVITIES || all.capped
  const results: ReportActivityInput[] = []
  // Cinco por vez: a turma inteira cabe numa página de resultado.
  for (let i = 0; i < chosen.length; i += 5)
    results.push(
      ...(await Promise.all(
        chosen.slice(i, i + 5).map((a) => resultsOf(fetcher, institutionId, a)),
      )),
    )
  const lessonIds = [
    ...new Set(chosen.filter((a) => a.content.kind === 'jornada_aula').map((a) => a.content.id)),
  ]
  const [refs, libraryCodes, challengeContent] = await Promise.all([
    refsOf(fetcher, lessonIds),
    libraryCodesOf(
      fetcher,
      chosen.some((a) => a.content.kind === 'biblioteca_atividade'),
    ),
    challengeContentOf(fetcher, klass.ageBand),
  ])
  return {
    ok: true,
    report: aggregateReport({
      schoolName: unit.body?.school?.institution.name ?? '',
      className: klass.name,
      students: klass.students,
      from: filter.from,
      to: filter.to,
      activities: results,
      refs,
      libraryCodes,
      challengeContent,
      truncated,
    }),
  }
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** O período pedido: dois dias que existem, em ordem, até 400 dias. */
export function readPeriod(from: unknown, to: unknown): { from: string; to: string } | null {
  if (typeof from !== 'string' || typeof to !== 'string' || !DAY.test(from) || !DAY.test(to))
    return null
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b) || a > b || b - a > 400 * 86_400_000) return null
  if (
    new Date(a).toISOString().slice(0, 10) !== from ||
    new Date(b).toISOString().slice(0, 10) !== to
  )
    return null
  return { from, to }
}
