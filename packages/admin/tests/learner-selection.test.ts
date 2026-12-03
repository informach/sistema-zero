import { describe, expect, test } from 'bun:test'
import { learnerSelectionKey, resolveMemberLearner } from '../src/lib/learner-selection'
import { memberHistoryQuery, memberLearners } from '../src/lib/member-learners'

describe('seleção de aprendiz por plataforma', () => {
  test('o seletor produtivo distingue conta e criança de UUID igual, inclusive por deep-link', () => {
    const learners = memberLearners('same', 'kids', [{ id: 'same', name: 'Ana' }])
    const child = resolveMemberLearner({
      learners,
      platform: 'kids',
      selection: {
        platform: 'kids',
        learnerId: 'same',
        subjectKind: 'learner_profile',
      },
    })
    const parent = resolveMemberLearner({
      learners,
      platform: 'kids',
      selection: {
        platform: 'kids',
        learnerId: 'same',
        subjectKind: 'adult_account',
      },
    })
    expect(child?.kind).toBe('child')
    expect(parent?.kind).toBe('parents')
    expect(child && memberHistoryQuery(child)).toContain('subjectKind=learner_profile')
    expect(parent && memberHistoryQuery(parent)).toContain('subjectKind=adult_account')
    expect(new Set(learners.map(learnerSelectionKey)).size).toBe(2)
  })
  test('endereço antigo sem namespace só resolve um candidato único', () => {
    const learners = memberLearners('account', 'kids', [{ id: 'child', name: 'Ana' }])
    expect(
      resolveMemberLearner({
        learners,
        platform: 'kids',
        selection: {
          platform: 'kids',
          learnerId: 'child',
        },
      })?.kind,
    ).toBe('child')
    const coincident = memberLearners('account', 'kids', [{ id: 'account', name: 'Ana' }])
    expect(
      resolveMemberLearner({
        learners: coincident,
        platform: 'kids',
        selection: {
          platform: 'kids',
          learnerId: 'account',
        },
      }),
    ).toBeUndefined()
  })
  test('troca de plataforma e primeira visita usam o padrão explícito da lista atual', () => {
    const kids = memberLearners('account', 'kids', [{ id: 'child', name: 'Ana' }])
    const adult = memberLearners('account', 'adult', [{ id: 'child', name: 'Ana' }])
    expect(
      resolveMemberLearner({
        learners: kids,
        platform: 'kids',
        selection: {
          platform: 'adult',
          learnerId: 'account',
          subjectKind: 'adult_account',
        },
      })?.kind,
    ).toBe('child')
    expect(
      resolveMemberLearner({
        learners: adult,
        platform: 'adult',
        selection: {
          platform: 'kids',
          learnerId: 'child',
          subjectKind: 'learner_profile',
        },
      })?.kind,
    ).toBe('adult')
  })
  test('seleção inexistente ou namespace divergente não vira outra pessoa', () => {
    const learners = memberLearners('account', 'kids', [{ id: 'child', name: 'Ana' }])
    expect(
      resolveMemberLearner({
        learners,
        platform: 'kids',
        selection: {
          platform: 'kids',
          learnerId: 'child',
          subjectKind: 'adult_account',
        },
      }),
    ).toBeUndefined()
    expect(
      resolveMemberLearner({
        learners,
        platform: 'kids',
        selection: {
          platform: 'kids',
          learnerId: 'missing',
          subjectKind: 'learner_profile',
        },
      }),
    ).toBeUndefined()
  })
})
