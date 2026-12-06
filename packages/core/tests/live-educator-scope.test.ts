import { expect, test } from 'bun:test'
import { liveEducatorCan, liveEducatorScope, liveEducatorScopesIssue } from '../src/live'

const NOW = Date.parse('2026-12-05T12:00:00.000Z')

test('turma sem escopo: quem está na turma faz tudo; quem não está, nada', () => {
  const cohort = { teacherIds: ['ana'] }
  expect(liveEducatorCan(cohort, 'ana', 'review_recording', NOW)).toBe(true)
  expect(liveEducatorScope(cohort, 'eva', NOW)).toBeNull()
})

test('o escopo vale pelas ações e pela vigência', () => {
  const cohort = {
    teacherIds: ['ana', 'bel'],
    educatorScopes: {
      bel: {
        role: 'monitor' as const,
        actions: ['assist' as const],
        validUntil: '2026-12-06T00:00:00.000Z',
      },
    },
  }
  expect(liveEducatorCan(cohort, 'bel', 'assist', NOW)).toBe(true)
  expect(liveEducatorCan(cohort, 'bel', 'conduct', NOW)).toBe(false)
  expect(liveEducatorScope(cohort, 'bel', Date.parse('2026-12-06T00:00:00.000Z'))).toBeNull()
  // Saiu da turma: o escopo guardado não vale.
  expect(liveEducatorScope({ ...cohort, teacherIds: ['ana'] }, 'bel', NOW)).toBeNull()
})

test('recusas dos escopos', () => {
  const scope = (actions: string[], role = 'professor') =>
    ({ role, actions, validUntil: null }) as never
  expect(liveEducatorScopesIssue(['ana'], { eva: scope(['conduct']) })).toContain(
    'não está na turma',
  )
  expect(liveEducatorScopesIssue(['ana'], { ana: scope([]) })).toContain('ao menos uma ação')
  expect(liveEducatorScopesIssue(['ana'], { ana: scope(['conduct', 'conduct']) })).toContain(
    'ao menos uma ação',
  )
  expect(liveEducatorScopesIssue(['ana'], { ana: scope(['assist']) })).toContain('conduza')
  expect(liveEducatorScopesIssue(['ana'], { ana: scope(['conduct'], 'chefe') })).toContain(
    'monitora',
  )
  expect(liveEducatorScopesIssue(['ana', 'bel'], { bel: scope(['assist']) })).toBeNull()
  expect(liveEducatorScopesIssue(['ana'], null)).toBeNull()
})
