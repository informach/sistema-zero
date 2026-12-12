import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { NativeOwnGamificationService } from '../../src/application/gamification/native-own-gamification.service'
import {
  type LearnerBandReading,
  UNKNOWN_LEARNER_BAND_READING,
} from '../../src/domain/learner-band/learner-band-snapshot'
import { ownPersonaActor, ownPersonaReadActor } from '../../src/interfaces/http/own-persona-actor'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

/** Suporte na área da criança (09/12/2026): o progresso da criança abre só para olhar. */
const account = randomUUID(),
  profile = randomUUID(),
  session = randomUUID(),
  expires = '2026-06-02T13:00:00.000Z'
const supportHeaders = {
  'x-auth-user-id': profile,
  'x-auth-account-id': account,
  'x-auth-kids-context': 'support',
  'x-auth-kids-session-id': session,
  'x-auth-impersonator-id': randomUUID(),
  'x-auth-impersonation-mode': 'readonly',
  [SESSION_EXPIRATION_HEADER]: expires,
}

describe('o ator de leitura do progresso', () => {
  test('a sessão de suporte lê como a criança', () => {
    expect(ownPersonaReadActor(supportHeaders)).toEqual({
      kind: 'learner_profile',
      actor: { userId: account, profileId: profile, sessionId: session },
      sessionExpiresAt: expires,
    })
  })

  test('o suporte em escrita, sem operador ou sem sessão é recusado', () => {
    expect(() =>
      ownPersonaReadActor({ ...supportHeaders, 'x-auth-impersonation-mode': 'write' }),
    ).toThrow()
    expect(() => ownPersonaReadActor({ ...supportHeaders, 'x-auth-impersonator-id': '' })).toThrow()
    expect(() =>
      ownPersonaReadActor({ ...supportHeaders, 'x-auth-kids-session-id': 'sem-sessao' }),
    ).toThrow()
  })

  test('as escritas continuam recusando qualquer sessão de suporte', () => {
    expect(() => ownPersonaActor(supportHeaders)).toThrow()
  })

  test('fora do suporte, a leitura é a de sempre', () => {
    const student = {
      ...supportHeaders,
      'x-auth-kids-context': 'student',
      'x-auth-impersonator-id': undefined,
      'x-auth-impersonation-mode': undefined,
    }
    expect(ownPersonaReadActor(student)).toEqual(ownPersonaActor(student))
  })
})

describe('a gamificação vista pelo suporte', () => {
  function service(
    supportCase: boolean,
    celebrations: { count: number },
    reading: LearnerBandReading = UNKNOWN_LEARNER_BAND_READING,
  ) {
    const clock = () => new Date('2026-06-02T12:00:00.000Z')
    return new NativeOwnGamificationService({
      clock,
      actors: {
        resolve: async (delivery: LearningDeliveryActor) =>
          currentLearningActorFixture({
            kind: 'learner_profile',
            profileId: profile,
            creatorAccountSnapshotId: account,
            authorizerAccountId: account,
            familyId: randomUUID(),
            financialOriginAccountId: account,
            deliveryActor: delivery,
            clock,
            authCreatedAtUTC6: '2026-01-01T00:00:00.123456Z',
            ...(supportCase ? { supportCase: true as const } : {}),
          }),
      },
      courses: {
        course: async () => {
          throw new Error('Não deve ler curso.')
        },
      },
      bands: { readingOf: async () => reading },
      tools: { forSession: async () => ({}) as never },
      store: {
        me: async () => ({ coins: { balance: 7 } }) as never,
        vacation: async () => {
          throw new Error('Não deve gravar férias.')
        },
        claimMission: async () => {
          throw new Error('Não deve resgatar missão.')
        },
        celebrateBand: async () => {
          celebrations.count++
          return { view: { band: 'explorador' } as never, coinsGranted: 50 }
        },
        unitChest: async () => {
          throw new Error('Não deve abrir baú.')
        },
        missions: async () => ({ daily: [], weekly: [], monthly: [] }),
      },
      community: { canUseAdultShowcase: async () => false },
    } as never)
  }
  const delivery = ownPersonaReadActor(supportHeaders)

  test('o suporte não gasta a comemoração da faixa nem as moedas da criança', async () => {
    const celebrations = { count: 0 }
    const view = (await service(true, celebrations).me(delivery)) as unknown as {
      coins: { balance: number }
      bandCelebration: unknown
    }
    expect(celebrations.count).toBe(0)
    expect(view.coins.balance).toBe(7)
    expect(view.bandCelebration).toBeNull()
  })

  test('contexto privado segue idade pessoal e não a faixa da turma, sem celebração', async () => {
    const celebrations = { count: 0 }
    const context = await service(false, celebrations, {
      ageBand: 'explorador',
      view: { band: 'visionario', source: 'class', classEndsOn: null, stale: false },
    }).platformContext(delivery)
    expect(context).toEqual({ presentationBand: 'explorador', state: 'ready' })
    expect(celebrations.count).toBe(0)
  })
  test('contexto desconhecido é indisponível e suporte não ganha prêmios', async () => {
    const celebrations = { count: 0 }
    expect(await service(true, celebrations).platformContext(delivery)).toEqual({
      presentationBand: null,
      state: 'unavailable',
    })
    expect(celebrations.count).toBe(0)
  })

  test('a própria criança continua recebendo a comemoração', async () => {
    const celebrations = { count: 0 }
    const view = (await service(false, celebrations).me(delivery)) as unknown as {
      coins: { balance: number }
    }
    expect(celebrations.count).toBe(1)
    expect(view.coins.balance).toBe(57)
  })
})
