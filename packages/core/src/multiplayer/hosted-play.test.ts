import { describe, expect, test } from 'bun:test'
import {
  HOSTED_PLAY_CONTRACT_VERSION,
  HostedPlayDecisionSchema,
  HostedPlayRequestSchema,
  hostedPlayRuleMode,
  resolveHostedPlayRule,
} from './hosted-play'
import type { RightsInterval } from './hosting-policy'

function source(startsAt: string, endsAt: string | null, id = 'ent-1'): RightsInterval {
  return {
    startsAt,
    endsAt,
    sourceId: id,
    sourceVersion: 1,
    benefits: { singlePlayer: true, multiplayer: false },
  }
}

describe('resolveHostedPlayRule (MP-26)', () => {
  test('fonte vigente cobre o jogo; sem fim não vira prazo', () => {
    const rule = resolveHostedPlayRule({
      now: '2027-03-01T00:00:00.000Z',
      intervals: [source('2026-01-01T00:00:00.000Z', null)],
    })
    expect(rule.state).toBe('covered')
    expect(rule.rightsEnd).toBeNull()
    expect(rule.singlePlayerEnd).toBeNull()
    expect(Date.parse(rule.recheckAt) - Date.parse('2027-03-01T00:00:00.000Z')).toBe(15_000)
  })

  test('fim da fonte abre a cauda até T + 12 meses, limite exato e ano bissexto', () => {
    const intervals = [source('2027-02-28T10:15:30.123Z', '2028-02-29T10:15:30.123Z')]
    const before = resolveHostedPlayRule({ now: '2029-02-28T10:15:30.122Z', intervals })
    expect(before.state).toBe('tail')
    expect(before.rightsEnd).toBe('2028-02-29T10:15:30.123Z')
    expect(before.singlePlayerEnd).toBe('2029-02-28T10:15:30.123Z')
    // A reconferência não passa do instante em que o jogo adormece.
    expect(before.recheckAt).toBe('2029-02-28T10:15:30.123Z')
    const at = resolveHostedPlayRule({ now: '2029-02-28T10:15:30.123Z', intervals })
    expect(at.state).toBe('dormant')
    expect(at.singlePlayerEnd).toBe('2029-02-28T10:15:30.123Z')
  })

  test('fim de mês é ajustado pelo calendário da plataforma', () => {
    const intervals = [source('2026-01-01T00:00:00.000Z', '2027-01-31T12:00:00.000Z')]
    const rule = resolveHostedPlayRule({ now: '2027-06-01T00:00:00.000Z', intervals })
    expect(rule.state).toBe('tail')
    expect(rule.singlePlayerEnd).toBe('2028-01-31T12:00:00.000Z')
  })

  test('renovar depois de adormecer acorda o mesmo jogo', () => {
    const old = source('2025-01-01T00:00:00.000Z', '2025-06-01T00:00:00.000Z')
    const now = '2027-01-01T00:00:00.000Z'
    expect(resolveHostedPlayRule({ now, intervals: [old] }).state).toBe('dormant')
    const renewed = source('2026-12-20T00:00:00.000Z', '2027-12-20T00:00:00.000Z', 'ent-2')
    const rule = resolveHostedPlayRule({ now, intervals: [old, renewed] })
    expect(rule.state).toBe('covered')
    expect(rule.rightsEnd).toBe('2027-12-20T00:00:00.000Z')
  })

  test('compra futura não cobre o buraco de agora', () => {
    const rule = resolveHostedPlayRule({
      now: '2027-01-01T00:00:00.000Z',
      intervals: [
        source('2025-01-01T00:00:00.000Z', '2025-06-01T00:00:00.000Z'),
        source('2027-02-01T00:00:00.000Z', '2028-02-01T00:00:00.000Z', 'ent-2'),
      ],
    })
    expect(rule.state).toBe('dormant')
    // A compra futura ainda está longe: reconfere no prazo curto de sempre.
    expect(rule.recheckAt).toBe('2027-01-01T00:00:15.000Z')
  })

  test('fontes simultâneas: vale o fim da mais tardia', () => {
    const rule = resolveHostedPlayRule({
      now: '2027-01-01T00:00:00.000Z',
      intervals: [
        source('2026-01-01T00:00:00.000Z', '2026-03-01T00:00:00.000Z'),
        source('2026-02-01T00:00:00.000Z', '2026-09-01T00:00:00.000Z', 'ent-2'),
      ],
    })
    expect(rule.state).toBe('tail')
    expect(rule.rightsEnd).toBe('2026-09-01T00:00:00.000Z')
    expect(rule.singlePlayerEnd).toBe('2027-09-01T00:00:00.000Z')
  })

  test('sem fonte nenhuma não existe T: ambíguo, sem prazo inventado', () => {
    const empty = resolveHostedPlayRule({ now: '2027-01-01T00:00:00.000Z', intervals: [] })
    expect(empty).toMatchObject({ state: 'ambiguous', rightsEnd: null, singlePlayerEnd: null })
    const future = resolveHostedPlayRule({
      now: '2027-01-01T00:00:00.000Z',
      intervals: [source('2027-05-01T00:00:00.000Z', null)],
    })
    expect(future.state).toBe('ambiguous')
  })

  test('período malformado é recusado, não vira direito', () => {
    expect(() =>
      resolveHostedPlayRule({
        now: '2027-01-01T00:00:00.000Z',
        intervals: [source('2027-05-01T00:00:00.000Z', '2027-04-01T00:00:00.000Z')],
      }),
    ).toThrow()
  })
})

describe('contrato S2S', () => {
  const binding = {
    playId: '11111111-1111-4111-8111-111111111111',
    audience: 'kids' as const,
    revision: 'a'.repeat(64),
    authorId: '22222222-2222-4222-8222-222222222222',
    accountId: '33333333-3333-4333-8333-333333333333',
    ownership: 'verified' as const,
  }
  const execution = {
    mode: 'individual' as const,
    state: 'dormant' as const,
    rule: 'enforced' as const,
    rightsEnd: '2025-06-01T00:00:00.000Z',
    singlePlayerEnd: '2026-06-01T00:00:00.000Z',
    recheckAt: '2027-01-01T00:00:15.000Z',
    policyVersion: 7 as const,
    rightsEpoch: 0,
  }

  test('pedido estrito: campo a mais ou revisão fora do formato não passa', () => {
    const request = {
      version: HOSTED_PLAY_CONTRACT_VERSION,
      playId: binding.playId,
      audience: 'kids',
      revision: null,
      surface: 'play',
    }
    expect(HostedPlayRequestSchema.safeParse(request).success).toBe(true)
    expect(HostedPlayRequestSchema.safeParse({ ...request, extra: 1 }).success).toBe(false)
    expect(HostedPlayRequestSchema.safeParse({ ...request, revision: 'r1' }).success).toBe(false)
  })

  test('negado nunca carrega capacidade de artefato', () => {
    const denied = {
      version: 1,
      allowed: false,
      displayState: 'dormant',
      binding,
      execution,
      artifactAccess: null,
    }
    expect(HostedPlayDecisionSchema.safeParse(denied).success).toBe(true)
    expect(
      HostedPlayDecisionSchema.safeParse({
        ...denied,
        artifactAccess: { revision: 'a'.repeat(64), expiresAt: 1 },
      }).success,
    ).toBe(false)
    expect(
      HostedPlayDecisionSchema.safeParse({ ...denied, allowed: true, displayState: 'dormant' })
        .success,
    ).toBe(false)
  })
})

describe('onde a regra decide (MP-28)', () => {
  test('só a staging exata com a chave ligada decide; o resto observa', () => {
    const on = 'enforced'
    expect(
      hostedPlayRuleMode({ RAILWAY_ENVIRONMENT_NAME: 'staging', MULTIPLAYER_HOSTED_PLAY_RULE: on }),
    ).toBe('enforced')
    // Sem a chave, a staging só observa: a dona liga depois de ver a prévia.
    expect(hostedPlayRuleMode({ RAILWAY_ENVIRONMENT_NAME: 'staging' })).toBe('observed')
    expect(
      hostedPlayRuleMode({
        RAILWAY_ENVIRONMENT_NAME: 'staging',
        MULTIPLAYER_HOSTED_PLAY_RULE: 'observed',
      }),
    ).toBe('observed')
    expect(
      hostedPlayRuleMode({
        RAILWAY_ENVIRONMENT_NAME: 'staging',
        MULTIPLAYER_HOSTED_PLAY_RULE: 'on',
      }),
    ).toBe('observed')
    expect(
      hostedPlayRuleMode({
        RAILWAY_ENVIRONMENT_NAME: 'production',
        MULTIPLAYER_HOSTED_PLAY_RULE: on,
      }),
    ).toBe('observed')
    expect(
      hostedPlayRuleMode({ RAILWAY_ENVIRONMENT_NAME: 'Staging', MULTIPLAYER_HOSTED_PLAY_RULE: on }),
    ).toBe('observed')
    expect(hostedPlayRuleMode({ MULTIPLAYER_HOSTED_PLAY_RULE: on })).toBe('observed')
    expect(hostedPlayRuleMode({})).toBe('observed')
  })
})
