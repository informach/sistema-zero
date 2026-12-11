import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ACCESS_ACTIONS,
  AccessDecisionSchema,
  type AccessGrant,
  type ResourceRef,
} from '@sistemazero/core/access-rights'
import {
  type AccessSelection,
  decideCurrentAccess,
} from '../src/domain/access-rights/access-decision'
import type {
  CurrentAccessFacts,
  GrantAllocation,
  GrantEvidence,
} from '../src/domain/access-rights/access-facts'

const profileId = randomUUID(),
  familyId = randomUUID(),
  institutionId = randomUUID()
const now = new Date('2026-11-29T12:00:00.000Z')
const start = '2026-11-01T12:00:00.000Z',
  end = '2026-12-29T12:00:00.000Z'
const leaseEnd = '2027-03-01T12:00:00.000Z'
const game: ResourceRef = { kind: 'arquipelago', worldRef: 'vagalume' }
const selection: AccessSelection = { profileId, resource: game, action: 'start' }

function evidence(patch: Partial<AccessGrant> = {}): GrantEvidence {
  const grant: AccessGrant = {
    id: randomUUID(),
    beneficiary: { kind: 'profile', profileId },
    source: { kind: 'purchase', id: randomUUID(), version: 1 },
    resource: game,
    actions: ['start', 'read', 'edit', 'execute'],
    startsAt: start,
    endsAt: end,
    policyVersion: 'license-v1',
    status: 'active',
    ...patch,
  }
  return {
    grant,
    allocation: null,
    familyDependency: null,
    source: { ...grant.source, state: 'confirmed' },
  }
}
function facts(grants: readonly GrantEvidence[] | null = [evidence()]): CurrentAccessFacts {
  return {
    identity: {
      profileId,
      admission: 'ready',
      actorAllowed: true,
      authorizationVersion: 1,
      validUntil: leaseEnd,
    },
    policy: { state: 'available', actions: ACCESS_ACTIONS, validUntil: leaseEnd },
    grants,
  }
}
function decide(input = facts(), selected = selection, at = now) {
  return AccessDecisionSchema.parse(decideCurrentAccess(selected, input, at))
}
function allocation(grantId: string): GrantAllocation {
  return {
    grantId,
    profileId,
    owner: { kind: 'family', familyId },
    state: 'active',
    startsAt: start,
    endsAt: end,
    version: 1,
  }
}

describe('decisão positiva por fonte, perfil, recurso e ação', () => {
  test('UUID mantém a semântica canônica sem distinguir caixa do texto', () => {
    expect(decide(facts(), { ...selection, profileId: profileId.toUpperCase() })).toMatchObject({
      status: 'allowed',
    })
  })

  test('restrição de alocação de grant direto também é conferida', () => {
    const direct = evidence()
    const wrong = {
      ...direct,
      allocation: { ...allocation(direct.grant.id), profileId: randomUUID() },
    }
    const ended = {
      ...direct,
      allocation: { ...allocation(direct.grant.id), endsAt: now.toISOString() },
    }
    expect(decide(facts([wrong]))).toEqual({ status: 'denied', reason: 'not_covered' })
    expect(decide(facts([ended]))).toEqual({ status: 'denied', reason: 'not_covered' })
  })
  test('vazio é recusa e indisponibilidade mantém motivo próprio', () => {
    expect(decide(facts([]))).toEqual({ status: 'denied', reason: 'not_covered' })
    expect(decide(facts(null))).toMatchObject({
      status: 'temporarily_unavailable',
      reason: 'license_unavailable',
    })
    expect(decide({ ...facts(), identity: null })).toMatchObject({
      status: 'temporarily_unavailable',
      reason: 'identity_unavailable',
    })
    expect(decide({ ...facts(), policy: null })).toMatchObject({
      status: 'temporarily_unavailable',
      reason: 'runtime_unavailable',
    })
  })

  test('avatar e quarto não consultam licença, mas exigem admissão e autoridade próprias', () => {
    for (const feature of ['avatar', 'personal_room'] as const) {
      const selected: AccessSelection = {
        profileId,
        resource: { kind: 'profile_native', profileId, feature },
        action: 'edit',
      }
      expect(decide(facts(null), selected)).toMatchObject({
        status: 'allowed',
        authority: 'native_profile',
        sourceGrantIds: [],
      })
      expect(
        decide(
          {
            ...facts(null),
            identity: {
              profileId,
              admission: 'pending',
              actorAllowed: true,
              authorizationVersion: 1,
              validUntil: leaseEnd,
            },
          },
          selected,
        ),
      ).toEqual({ status: 'denied', reason: 'admission_pending' })
      expect(
        decide(facts(null), {
          ...selected,
          resource: { kind: 'profile_native', profileId: randomUUID(), feature },
        }),
      ).toEqual({ status: 'denied', reason: 'policy_blocked' })
    }
  })

  test('uma fonte termina sem cortar a outra, inclusive na borda exata', () => {
    const first = evidence({ endsAt: '2026-11-30T12:00:00.000Z' }),
      second = evidence()
    expect(decide(facts([first, second]))).toMatchObject({
      status: 'allowed',
      sourceGrantIds: [first.grant.id, second.grant.id].sort(),
    })
    expect(
      decide(facts([first, second]), selection, new Date('2026-11-30T12:00:00.000Z')),
    ).toMatchObject({ status: 'allowed', sourceGrantIds: [second.grant.id] })
    expect(decide(facts([first]), selection, new Date('2026-11-30T12:00:00.000Z'))).toEqual({
      status: 'denied',
      reason: 'expired',
    })
  })

  test('matrícula de Jornada não concede jogo nem criação livre e uma ação não abre outra', () => {
    const journey = evidence({ resource: { kind: 'journey', audience: 'kids' } })
    expect(decide(facts([journey]))).toEqual({ status: 'denied', reason: 'not_covered' })
    expect(
      decide(facts([journey]), { ...selection, resource: { kind: 'free_tool', tool: 'studio' } }),
    ).toEqual({ status: 'denied', reason: 'not_covered' })
    const readOnly = evidence({ actions: ['read'] })
    expect(decide(facts([readOnly]))).toEqual({ status: 'denied', reason: 'not_covered' })
    expect(decide(facts([readOnly]), { ...selection, action: 'read' })).toMatchObject({
      status: 'allowed',
      actions: ['read'],
    })
  })

  test('família financeira não basta: alocação corresponde a fonte, perfil e família', () => {
    const family = evidence({ beneficiary: { kind: 'family', familyId } })
    expect(decide(facts([family]))).toEqual({ status: 'denied', reason: 'not_covered' })
    const valid = { ...family, allocation: allocation(family.grant.id) }
    expect(decide(facts([valid]))).toMatchObject({ status: 'allowed' })
    for (const patch of [
      { profileId: randomUUID() },
      { grantId: randomUUID() },
      { owner: { kind: 'family', familyId: randomUUID() } as const },
      { endsAt: now.toISOString() },
      { startsAt: '2026-11-30T12:00:00.000Z' },
      { state: 'ended' as const },
    ])
      expect(decide(facts([{ ...valid, allocation: { ...valid.allocation, ...patch } }]))).toEqual({
        status: 'denied',
        reason: 'not_covered',
      })
  })

  test('delegação institucional não atravessa perfil ou instituição', () => {
    const grant = evidence({
      beneficiary: { kind: 'institution', institutionId },
      source: { kind: 'institution_link', id: randomUUID(), version: 2 },
    })
    const allocated: GrantEvidence = {
      ...grant,
      allocation: { ...allocation(grant.grant.id), owner: { kind: 'institution', institutionId } },
    }
    expect(decide(facts([allocated]))).toMatchObject({
      status: 'allowed',
      authority: 'institutional_delegation',
    })
    expect(
      decide(
        facts([
          {
            ...allocated,
            allocation: {
              ...allocation(grant.grant.id),
              owner: { kind: 'institution', institutionId: randomUUID() },
            },
          },
        ]),
      ),
    ).toEqual({ status: 'denied', reason: 'not_covered' })
  })

  test('fonte desconhecida não autoriza; versão divergente e fonte fora do ar não fingem recusa definitiva', () => {
    const original = evidence()
    expect(
      decide(facts([{ ...original, source: { ...original.source, state: 'unknown' } }])),
    ).toEqual({ status: 'denied', reason: 'not_covered' })
    expect(
      decide(facts([{ ...original, source: { ...original.source, id: randomUUID() } }])),
    ).toMatchObject({ status: 'temporarily_unavailable', reason: 'license_unavailable' })
    for (const source of [
      { ...original.source, version: 2 },
      { ...original.source, state: 'unavailable' as const },
    ])
      expect(decide(facts([{ ...original, source }]))).toMatchObject({
        status: 'temporarily_unavailable',
        reason: 'license_unavailable',
      })
    expect(
      decide(
        facts([{ ...original, source: { ...original.source, state: 'unavailable' } }, evidence()]),
      ),
    ).toMatchObject({ status: 'allowed' })
  })

  test('revogação na fonte prevalece sobre projeção ativa e não revoga fontes independentes', () => {
    const original = evidence()
    const revoked: GrantEvidence = { ...original, source: { ...original.source, state: 'revoked' } }
    expect(decide(facts([revoked]))).toEqual({ status: 'denied', reason: 'revoked' })
    const other = evidence()
    expect(decide(facts([revoked, other]))).toMatchObject({
      status: 'allowed',
      sourceGrantIds: [other.grant.id],
    })
    expect(decide(facts([evidence({ status: 'revoked' })]))).toEqual({
      status: 'denied',
      reason: 'revoked',
    })
    const terminal = evidence({ status: 'revoked' })
    expect(decide(facts([{ ...terminal, source: { ...terminal.source, version: 2 } }]))).toEqual({
      status: 'denied',
      reason: 'revoked',
    })
  })

  test('controle parental e escopo do ator não são substituídos por compra válida', () => {
    const input = facts()
    expect(
      decide({
        ...input,
        identity: {
          profileId,
          admission: 'ready',
          actorAllowed: false,
          authorizationVersion: 1,
          validUntil: leaseEnd,
        },
      }),
    ).toEqual({ status: 'denied', reason: 'policy_blocked' })
    expect(
      decide({ ...input, policy: { state: 'available', actions: [], validUntil: leaseEnd } }),
    ).toEqual({ status: 'denied', reason: 'policy_blocked' })
    expect(decide(input, { ...selection, profileId: randomUUID() })).toEqual({
      status: 'denied',
      reason: 'policy_blocked',
    })
  })

  test('validade respeita a menor janela de identidade, política e alocação', () => {
    const family = evidence({ beneficiary: { kind: 'family', familyId } })
    const endsAt = '2026-11-29T12:05:00.000Z'
    const input = facts([{ ...family, allocation: { ...allocation(family.grant.id), endsAt } }])
    expect(decide(input)).toMatchObject({ status: 'allowed', validUntil: endsAt })
    expect(
      decide({
        ...input,
        policy: { state: 'available', actions: ACCESS_ACTIONS, validUntil: now.toISOString() },
      }),
    ).toMatchObject({ status: 'temporarily_unavailable', reason: 'runtime_unavailable' })
  })

  test('dados inconsistentes não ampliam permissão nem são tratados como falta de plano', () => {
    const original = evidence()
    expect(decide(facts([original, original]))).toMatchObject({
      status: 'temporarily_unavailable',
      reason: 'license_unavailable',
    })
    expect(decide(facts([evidence({ startsAt: 'data inválida' })]))).toMatchObject({
      status: 'temporarily_unavailable',
      reason: 'license_unavailable',
    })
    expect(
      decide({
        ...facts(),
        identity: {
          profileId,
          admission: 'ready',
          actorAllowed: true,
          authorizationVersion: 0,
          validUntil: leaseEnd,
        },
      }),
    ).toMatchObject({ status: 'temporarily_unavailable', reason: 'identity_unavailable' })
  })
})
