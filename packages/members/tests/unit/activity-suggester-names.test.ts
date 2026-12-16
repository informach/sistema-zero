import { describe, expect, it } from 'bun:test'
import { GuardianActivitySuggestionListSchema } from '@sistemazero/core/activity-guidance'
import { ActivityGuidanceService } from '../../src/application/activity-guidance/activity-guidance.service'
import {
  readSuggesterNames,
  type SuggesterNamesSource,
} from '../../src/application/activity-guidance/suggester-names'
import type { ActivitySuggestionRecord } from '../../src/domain/activity-suggestions/suggestion'
import type { AccountIdentity } from '../../src/domain/ports/auth-gateway.port'

// Mesa da família, lote 3: quem sugeriu a atividade aparece pelo apelido público ou pelo primeiro
// nome; qualquer falha da leitura deixa o nome nulo e nunca derruba a lista.

const ANA = '11111111-1111-4111-8111-111111111111'
const BETO = '22222222-2222-4222-8222-222222222222'
const CAIO = '33333333-3333-4333-8333-333333333333'
const PROFILE = '44444444-4444-4444-8444-444444444444'
const SESSION = '55555555-5555-4555-8555-555555555555'

function account(id: string, firstName: string): AccountIdentity {
  return { id, email: `${id}@exemplo.com`, firstName, activated: true } as AccountIdentity
}

function source(overrides: Partial<SuggesterNamesSource> = {}): SuggesterNamesSource {
  return {
    getAdultPublicIdentities: async () =>
      new Map([
        [ANA, { nickname: 'Mãe Ana', moderated: false }],
        [BETO, { nickname: 'Apelido tirado', moderated: true }],
      ]),
    getAccountIdentities: async () => [
      account(ANA, 'Ana Paula'),
      account(BETO, '  Roberto   Silva '),
      account(CAIO, ''),
    ],
    ...overrides,
  }
}

describe('readSuggesterNames', () => {
  it('usa o apelido não moderado, senão o primeiro nome, senão nulo', async () => {
    const names = await readSuggesterNames(source(), [ANA, BETO, CAIO, ANA])
    expect(Object.fromEntries(names)).toEqual({ [ANA]: 'Mãe Ana', [BETO]: 'Roberto', [CAIO]: null })
  })

  it('sem a fonte dos apelidos, fica o primeiro nome', async () => {
    const names = await readSuggesterNames(
      { getAccountIdentities: source().getAccountIdentities },
      [ANA],
    )
    expect(names.get(ANA)).toBe('Ana')
  })

  it('falha de uma das leituras não apaga a outra', async () => {
    const semApelidos = await readSuggesterNames(
      source({
        getAdultPublicIdentities: async () => {
          throw new Error('auth fora')
        },
      }),
      [ANA],
    )
    expect(semApelidos.get(ANA)).toBe('Ana')
    const semContas = await readSuggesterNames(
      source({
        getAccountIdentities: async () => {
          throw new Error('auth fora')
        },
      }),
      [ANA, BETO],
    )
    expect(Object.fromEntries(semContas)).toEqual({ [ANA]: 'Mãe Ana', [BETO]: null })
  })

  it('o prazo vence: nomes nulos, sem esperar o Auth', async () => {
    const never = new Promise<never>(() => {})
    const started = Date.now()
    const names = await readSuggesterNames(
      { getAdultPublicIdentities: () => never, getAccountIdentities: () => never },
      [ANA],
      20,
    )
    expect(names.get(ANA)).toBeNull()
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it('sem fonte ou sem ids, nada é perguntado', async () => {
    expect((await readSuggesterNames(null, [ANA])).get(ANA)).toBeNull()
    let called = false
    await readSuggesterNames(
      {
        getAccountIdentities: async () => {
          called = true
          return []
        },
      },
      [],
    )
    expect(called).toBe(false)
  })
})

describe('ActivityGuidanceService: suggestedByName na lista do responsável', () => {
  const now = new Date('2026-12-16T12:00:00.000Z')
  const clock = () => now

  function record(id: string, suggestedBy: string): ActivitySuggestionRecord {
    return {
      id,
      profileId: PROFILE,
      libraryId: '66666666-6666-4666-8666-666666666666',
      activityId: `${id.slice(0, 35)}a`,
      revisionId: '77777777-7777-4777-8777-777777777777',
      variantId: null,
      suggestedByAccountId: suggestedBy,
      authorizationVersion: 1,
      operationId: '88888888-8888-4888-8888-888888888888',
      requestHash: 'a'.repeat(64),
      state: 'open',
      createdAt: new Date('2026-12-15T12:00:00.000Z'),
      withdrawnAt: null,
      withdrawnByAccountId: null,
    }
  }

  function service(adultNames: SuggesterNamesSource | null | undefined) {
    const items = [
      record('99999999-9999-4999-8999-999999999990', ANA),
      record('99999999-9999-4999-8999-999999999991', BETO),
    ]
    return new ActivityGuidanceService({
      suggestions: {
        openPageForProfile: async () => ({ items, nextCursor: null, hasMore: false }),
      } as never,
      repository: {
        inGuardianRead: async (
          _current: unknown,
          _profile: string,
          run: (tx: object, beforeSql: () => Promise<void>) => unknown,
        ) => run({}, async () => {}),
        suggestionAttemptFacts: async () => new Map(),
      } as never,
      library: {
        pinnedRevision: async () => ({ content: { title: 'Labirinto' } }),
      } as never,
      catalogue: {} as never,
      attempts: {} as never,
      guardian: {
        authorize: async (request: { actor: unknown; profileId: string; permission: string }) => ({
          actor: request.actor,
          profileId: request.profileId,
          permission: request.permission,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(now.getTime() + 1500).toISOString(),
        }),
      } as never,
      coverage: {} as never,
      clock,
      adultNames,
    })
  }

  const actor = { userId: ANA, sessionId: SESSION }
  const expiry = new Date(now.getTime() + 60_000).toISOString()

  it('preenche o nome de quem sugeriu e marca a própria', async () => {
    const list = await service(source()).listForGuardian(actor, PROFILE, expiry)
    const parsed = GuardianActivitySuggestionListSchema.safeParse(list)
    expect(parsed.success).toBe(true)
    expect(list.suggestions.map((item) => [item.mine, item.suggestedByName])).toEqual([
      [true, 'Mãe Ana'],
      [false, 'Roberto'],
    ])
  })

  it('o Auth fora deixa o nome nulo e a lista inteira', async () => {
    const down = source({
      getAdultPublicIdentities: async () => {
        throw new Error('fora')
      },
      getAccountIdentities: async () => {
        throw new Error('fora')
      },
    })
    const list = await service(down).listForGuardian(actor, PROFILE, expiry)
    expect(list.suggestions).toHaveLength(2)
    expect(list.suggestions.every((item) => item.suggestedByName === null)).toBe(true)
  })

  it('sem a fonte composta, a vista sai como antes (sem o campo)', async () => {
    const list = await service(null).listForGuardian(actor, PROFILE, expiry)
    expect(list.suggestions.every((item) => !('suggestedByName' in item))).toBe(true)
  })
})
