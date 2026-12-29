import { describe, expect, test } from 'bun:test'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { ChildUsageView } from '@sistemazero/core/usage-time'
import { childWeekLine, practicedThisWeek, todayUsage } from '../src/lib/child-week'

/**
 * "A semana do filho" no Início (proposta Família 1.8): só fatos registrados (aulas, tempo de uso,
 * habilidades marcadas), nunca uma nota de quanto a criança sabe.
 */
function dashboard(overrides: {
  lessons?: number
  week?: ParentDashboard['skills']['week']
}): ParentDashboard {
  return {
    week: {
      xpEarned: 0,
      lessonsCompleted: overrides.lessons ?? 0,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
    skills: { week: overrides.week ?? [], month: [], highlight: null },
  } as unknown as ParentDashboard
}
function usage(todaySeconds: number, weekSeconds: number, activeDays: number): ChildUsageView {
  return { todaySeconds, weekSeconds, activeDays, days: [] }
}

describe('a semana do filho', () => {
  test('a linha junta as aulas e o tempo da semana; sem nada, null', () => {
    expect(childWeekLine(dashboard({ lessons: 2 }), usage(0, 4800, 3))).toBe(
      '2 aulas concluídas · 1 h 20 min em 3 dias',
    )
    expect(childWeekLine(dashboard({ lessons: 1 }), null)).toBe('1 aula concluída')
    expect(childWeekLine(null, usage(0, 120, 1))).toBe('2 min em 1 dia')
    expect(childWeekLine(dashboard({}), usage(0, 30, 0))).toBeNull()
    expect(childWeekLine(null, null)).toBeNull()
  })

  test('cada habilidade praticada traz as vezes e o que conta como registro', () => {
    const [first] = practicedThisWeek(dashboard({ week: [{ skill: 'testar', count: 3 }] }))
    expect(first?.title).toBe('Testar e corrigir')
    expect(first?.times).toBe('3 vezes')
    expect(first?.records.length).toBeGreaterThan(10)
    expect(practicedThisWeek(null)).toEqual([])
  })

  test('tempo de hoje: com limite, a fração (no máximo 1); sem limite, só o usado', () => {
    expect(todayUsage(usage(1500, 0, 0), 60)).toEqual({
      used: '25 min',
      limit: '60 min',
      fraction: 1500 / 3600,
    })
    expect(todayUsage(usage(7200, 0, 0), 60)?.fraction).toBe(1)
    expect(todayUsage(usage(1500, 0, 0), null)).toEqual({
      used: '25 min',
      limit: null,
      fraction: null,
    })
    expect(todayUsage(null, 60)).toBeNull()
  })
})
