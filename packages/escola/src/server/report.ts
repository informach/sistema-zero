import 'server-only'
import type {
  SchoolActivitiesPageView,
  SchoolActivityResultsView,
  SchoolActivityView,
  SchoolClassView,
  SchoolUnitView,
} from '@sistemazero/core/institutions'
import type { LessonCurriculumRefView } from '@sistemazero/core/learning/curriculum-refs'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import {
  aggregateReport,
  inPeriod,
  type ReportActivityInput,
  type SchoolReport,
} from '@/lib/school-report'
import { schoolPath } from './space-bff'

/**
 * G12: lê o relatório da turma no período, pelo espaço da escola (as atividades e o resultado de
 * cada uma) e pelo Members (as referências da BNCC das aulas atribuídas). Serve à página (leitura
 * sem renovar o token) e à planilha e ao PDF (com renovação): quem chama passa a função de leitura.
 */
export type ReportFetcher = <T>(path: string, opts?: CallOpts) => Promise<GatewayResponse<T>>

export interface ReportFilter {
  classId: string
  from: string
  to: string
}

/** Até quantas atividades do período entram (as mais antigas primeiro). */
const MAX_ACTIVITIES = 30
const RESULT_PAGES = 2

export type ReportRead =
  | { ok: true; report: SchoolReport }
  | { ok: false; reason: 'turma' | 'servico'; status: number }

async function activitiesOf(fetcher: ReportFetcher, institutionId: string, classId: string) {
  const out: SchoolActivityView[] = []
  for (const state of ['abertas', 'encerradas']) {
    const res = await fetcher<SchoolActivitiesPageView>(
      schoolPath({ institutionId }, '/activities'),
      {
        query: { classId, state, limit: 100 },
      },
    )
    if (res.status !== 200 || !Array.isArray(res.body?.items)) return null
    out.push(...res.body.items)
  }
  return out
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
): Promise<Map<string, LessonCurriculumRefView[]> | null> {
  if (!lessonIds.length) return new Map()
  const res = await fetcher<{ lessons?: { lessonId: string; refs: LessonCurriculumRefView[] }[] }>(
    '/members/school/curriculum-refs',
    { method: 'POST', body: { lessonIds: lessonIds.slice(0, 60) } },
  )
  if (res.status !== 200 || !Array.isArray(res.body?.lessons)) return null
  return new Map(
    res.body.lessons.map((lesson): [string, LessonCurriculumRefView[]] => [
      lesson.lessonId,
      lesson.refs ?? [],
    ]),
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
  if (!all) return { ok: false, reason: 'servico', status: 502 }
  const chosen = all
    .filter((a) => a.status !== 'rascunho' && inPeriod(a, filter.from, filter.to))
    .sort((a, b) => (a.openedAt ?? '').localeCompare(b.openedAt ?? ''))
    .slice(0, MAX_ACTIVITIES)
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
  const refs = await refsOf(fetcher, lessonIds)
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
