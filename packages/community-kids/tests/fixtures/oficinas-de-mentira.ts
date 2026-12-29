import type { LiveCatalogView, LiveCohort, LiveSessionSummary } from '@sistemazero/core/live'

/** A agenda de mentira das oficinas, a mesma no teste e na prova do navegador. */

export const DIA = 86_400_000
export const em = (ms: number) => new Date(Date.now() + ms).toISOString()

export const TURMA: LiveCohort = {
  id: 'turma',
  courseId: 'curso',
  programId: 'programa',
  title: 'Turma Cometa',
  timeZone: 'America/Sao_Paulo',
  capacity: 8,
  accessDays: 30,
  teacherIds: ['helena'],
  teacherNames: { helena: 'Helena' },
  status: 'open',
  createdAt: em(-60 * DIA),
}

export const encontro = (
  id: string,
  inicio: number,
  { title = `Encontro ${id}`, ...extra }: Partial<LiveSessionSummary> = {},
) =>
  ({
    id,
    cohortId: TURMA.id,
    order: 1,
    startsAt: em(inicio),
    endsAt: em(inicio + 90 * 60_000),
    accessEndsAt: em(inicio + 30 * DIA),
    occurrenceId: `${id}-o`,
    title,
    ...extra,
  }) as LiveSessionSummary

export const agenda = (...sessions: LiveSessionSummary[]) =>
  ({
    cohorts: sessions.length ? [TURMA] : [],
    courses: sessions.length
      ? [
          {
            id: 'curso',
            title: 'Oficina do robô',
            description: '',
            coverImageUrl: null,
            lessons: [],
          },
        ]
      : [],
    programs: [],
    enrollments: [],
    sessions,
  }) as unknown as LiveCatalogView
