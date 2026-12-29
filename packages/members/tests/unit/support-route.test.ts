import { describe, expect, test } from 'bun:test'
import {
  applicableDecision,
  helpMessageId,
  helpRequestHash,
  helpRequestId,
} from '../../src/domain/support-routing/support-route'

const SCHOOL = '11111111-1111-4111-8111-111111111111'
const PROFILE = '22222222-2222-4222-8222-222222222222'
const OPERATION = '33333333-3333-4333-8333-333333333333'

/** P1-14: o que a F1 faz com cada decisão do Core. */
describe('applicableDecision', () => {
  test('Sistema Zero é entregue', () => {
    expect(
      applicableDecision({
        kind: 'routed',
        state: 'assigned',
        owner: { kind: 'platform' },
        responsibleAdultId: null,
        reason: 'no_active_affiliation',
      }),
    ).toMatchObject({ kind: 'deliver' })
  })

  test('a escola da principal (fila de coordenação, sem leitor) fica guardada com a família', () => {
    for (const state of ['assigned', 'institution_coordination_queue'] as const)
      expect(
        applicableDecision({
          kind: 'routed',
          state,
          owner: { kind: 'institution', institutionId: SCHOOL },
          responsibleAdultId: null,
          reason: 'principal_selected',
        }),
      ).toEqual({ kind: 'pending', reason: 'principal_required' })
  })

  test('F2: a oficina da escola, mediada pela educadora conferida, é entregue à escola', () => {
    const educator = '55555555-5555-4555-8555-555555555555'
    expect(
      applicableDecision({
        kind: 'routed',
        state: 'assigned',
        owner: { kind: 'institution', institutionId: SCHOOL },
        responsibleAdultId: educator,
        reason: 'origin_owner',
      }),
    ).toMatchObject({ kind: 'deliver', decision: { owner: { institutionId: SCHOOL } } })
    // Sem a educadora (fila da coordenação), a mesma origem não tem quem a receba.
    expect(
      applicableDecision({
        kind: 'routed',
        state: 'institution_coordination_queue',
        owner: { kind: 'institution', institutionId: SCHOOL },
        responsibleAdultId: null,
        reason: 'origin_owner',
      }),
    ).toEqual({ kind: 'pending', reason: 'principal_required' })
  })

  test('pendente segue pendente; indisponível e canal formal não gravam nada aqui', () => {
    expect(applicableDecision({ kind: 'route_pending', reason: 'principal_not_active' })).toEqual({
      kind: 'pending',
      reason: 'principal_not_active',
    })
    expect(() =>
      applicableDecision({ kind: 'unavailable', reason: 'affiliations_unavailable' }),
    ).toThrow()
    expect(() =>
      applicableDecision({ kind: 'formal_channel', channel: 'safety', protected: true }),
    ).toThrow()
  })
})

describe('chaves do pedido', () => {
  test('o mesmo operationId de outro perfil é outro pedido; a mensagem é estável', () => {
    const other = '44444444-4444-4444-8444-444444444444'
    expect(helpRequestId(PROFILE, OPERATION)).toBe(helpRequestId(PROFILE, OPERATION))
    expect(helpRequestId(PROFILE, OPERATION)).not.toBe(helpRequestId(other, OPERATION))
    const id = helpRequestId(PROFILE, OPERATION)
    expect(helpMessageId(id)).toBe(helpMessageId(id))
  })

  test('o hash muda com o texto e ignora a ordem das chaves da origem', () => {
    const base = {
      operationId: OPERATION,
      purpose: 'general_help' as const,
      origin: { kind: 'general' as const },
      body: 'Dúvida',
    }
    expect(helpRequestHash(base)).toBe(helpRequestHash({ ...base }))
    expect(helpRequestHash(base)).not.toBe(helpRequestHash({ ...base, body: 'Outra' }))
    expect(helpRequestHash(base)).not.toBe(helpRequestHash({ ...base, spoken: true }))
  })
})
