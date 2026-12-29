import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import { FALHOU, type HomeChild, lido } from '../../src/lib/home-data'

/**
 * Crianças de exemplo do Início (Mesa da família, lote 2), já lidas como o servidor entrega
 * (`HomeChild`). Os nomes e números são só exemplo, como nas pranchas.
 */
export const THEO = '44444444-aaaa-4444-8444-444444444444'
export const LIA = '55555555-aaaa-4555-8555-555555555555'

export function semanaDeExemplo(
  profileId: string,
  overrides: Partial<ParentDashboard> = {},
): ParentDashboard {
  return {
    profileId,
    counts: { badges: 0, coursesInProgress: 1, coursesCompleted: 0, submissions: 0 },
    courses: [
      {
        courseId: '77777777-aaaa-4777-8777-777777777777',
        title: 'Cadê Todo Mundo?',
        currentLesson: 2,
        totalLessons: 3,
        completedLessons: 1,
      },
    ],
    week: {
      xpEarned: 0,
      lessonsCompleted: 2,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
    skills: {
      week: [
        { skill: 'planejar', count: 2 },
        { skill: 'testar', count: 3 },
      ],
      month: [],
      highlight: null,
    },
    ...overrides,
  } as unknown as ParentDashboard
}

export function criancaDeExemplo(overrides: Partial<HomeChild> = {}): HomeChild {
  const id = overrides.id ?? THEO
  return {
    id,
    name: 'Theo',
    photoUrl: null,
    band: 'explorador',
    stats: lido(semanaDeExemplo(id)),
    notes: lido([]),
    usage: lido({ todaySeconds: 1500, weekSeconds: 4800, activeDays: 4, days: [] }),
    controls: lido({ dailyLimitMinutes: 60 } as ParentControls),
    games: null,
    ...overrides,
  }
}

/** Duas crianças: Theo com a semana lida e Lia, de nome comprido, com a semana que falhou. */
export function duasCriancas(): HomeChild[] {
  return [
    criancaDeExemplo(),
    criancaDeExemplo({
      id: LIA,
      name: 'Lia Oliveira dos Santos',
      band: 'construtor',
      stats: FALHOU,
      usage: FALHOU,
    }),
  ]
}
