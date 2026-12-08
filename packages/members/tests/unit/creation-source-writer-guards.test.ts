import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { drizzle } from 'drizzle-orm/pg-proxy'
import { CompactCreationTombstonesService } from '../../src/application/creations/creations.service'
import {
  CREATION_SOURCE_RETRY_AFTER_SECONDS,
  CreationReopenRequiredError,
  CreationSourceMigratingError,
  LearnerProfileRemovedError,
} from '../../src/domain/creations/creation.errors'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
} from '../../src/domain/creations/creation-history'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../src/domain/learning/learning-storage.errors'
import type { CreationsRepository } from '../../src/domain/ports/creations-repository.port'
import {
  LEARNER_PROFILE_FENCE_SQLSTATE,
  withLegacyCreationMutation,
  withLegacyCreationWrite,
} from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import {
  assertCanonicalCreationRead,
  assertCanonicalCreationWrite,
} from '../../src/infrastructure/persistence/drizzle/lesson-creation-sql-context'
import { withPrivateLearningStorage } from '../../src/infrastructure/persistence/drizzle/private-learning-storage'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { activationRecordFixture } from '../support/creation-source-activation-record-fixture'
import { institutionalLearningActorFixture } from '../support/learning-creation-context-fixture'

/**
 * Virada, lote V1: todo gravador V1 passa por um embrulho único que traduz a recusa dos gatilhos
 * DEPOIS do rollback, sem causa nem SQL no erro público. O 0219 recusa com PZ003 em `frozen` e em
 * `canonical`; o modo relido depois do rollback separa os dois. A cerca do perfil removido (0291)
 * usa PZ005. O banco real fica em `tests/db/creation-source-writer-guards.test.ts`.
 */

/** O erro do driver como o Drizzle entrega: o SQL na mensagem, o SQLSTATE na causa. */
function sqlFailure(code: string, message = 'Legacy creation source paused') {
  const driver = Object.assign(new Error(message), { code })
  return Object.assign(
    new Error('Failed query: insert into "members"."creations" values ($1) params: secret'),
    { cause: driver },
  )
}

/** pg-proxy: o SQL real do Drizzle e as respostas do cenário; a transação do gravador falha. */
function fakeDb(answer: { mode?: string | null; modeFails?: boolean; work?: unknown }) {
  const log: string[] = []
  const db = drizzle(
    async (text) => {
      log.push(text)
      if (answer.modeFails) throw new Error('connection refused')
      if (text.includes('"creation_source_controls"'))
        return { rows: answer.mode ? [[answer.mode]] : [] }
      return { rows: [] }
    },
    { casing: 'snake_case' },
  )
  const guarded = Object.assign(db, {
    transaction: async (work: (tx: typeof db) => Promise<unknown>) => {
      log.push('begin')
      try {
        return await work(db)
      } catch (error) {
        log.push('rollback')
        throw error
      }
    },
  })
  return { db: guarded as unknown as Database, log }
}

async function refusal(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}

const logger = createLogger({ level: 'error' })
const SQL_LEAKS = ['insert into', 'secret', 'PZ003', 'PZ005', 'Legacy creation source paused']

describe('embrulho único dos gravadores V1', () => {
  test('em legacy o gravador roda como antes e o modo nem é lido', async () => {
    const { db, log } = fakeDb({ mode: 'legacy' })
    expect(await withLegacyCreationMutation(db, async () => 'gravado')).toBe('gravado')
    expect(log).toEqual(['begin'])
  })

  test('frozen: 503 CREATION_SOURCE_MIGRATING com Retry-After, lido depois do rollback', async () => {
    const { db, log } = fakeDb({ mode: 'frozen' })
    const error = await refusal(() =>
      withLegacyCreationMutation(db, async () => {
        throw sqlFailure('PZ003')
      }),
    )
    expect(error).toBeInstanceOf(CreationSourceMigratingError)
    expect(error).not.toHaveProperty('cause')
    // A transação desfeita primeiro; só então a leitura curta do modo, fora dela.
    expect(log[0]).toBe('begin')
    expect(log[1]).toBe('rollback')
    expect(log).toHaveLength(3)
    expect(log[2]).toContain('"creation_source_controls"')
    expect(log[2]).not.toContain('for share')
    const mapped = buildErrorResponse({ code: 'UNKNOWN', error, logger })
    expect(mapped.status).toBe(503)
    // O marcador da pausa planejada tira este 503 (e só ele) da conta do disjuntor do gateway.
    expect(mapped.headers).toEqual({
      'retry-after': String(CREATION_SOURCE_RETRY_AFTER_SECONDS),
      'x-sz-planned-pause': 'creation-source',
    })
    expect(CREATION_SOURCE_RETRY_AFTER_SECONDS).toBe(30)
    expect(mapped.body.error.code).toBe('CREATION_SOURCE_MIGRATING')
    for (const leak of SQL_LEAKS) expect(JSON.stringify(mapped.body).includes(leak)).toBe(false)
    // Outro 503 do Members não leva o marcador nem o retry-after: segue falha para o disjuntor.
    const other = buildErrorResponse({
      code: 'UNKNOWN',
      error: new LearningIdentityUnavailableError(),
      logger,
    })
    expect(other.status).toBe(503)
    expect(other.headers).toBeUndefined()
  })

  test('canonical: 409 CREATION_REOPEN_REQUIRED, sem Retry-After', async () => {
    const { db } = fakeDb({ mode: 'canonical' })
    const error = await refusal(() =>
      withLegacyCreationMutation(db, async () => {
        throw sqlFailure('PZ003')
      }),
    )
    expect(error).toBeInstanceOf(CreationReopenRequiredError)
    expect(error).not.toHaveProperty('cause')
    const mapped = buildErrorResponse({ code: 'UNKNOWN', error, logger })
    expect(mapped.status).toBe(409)
    expect(mapped.headers).toBeUndefined()
    expect(mapped.body.error.code).toBe('CREATION_REOPEN_REQUIRED')
    // Lote V6: a recusa diz ao cliente que a fonte já é a canônica (ele troca de transporte).
    expect(mapped.body.details).toEqual({ creationSource: 'canonical_subject' })
    for (const leak of SQL_LEAKS) expect(JSON.stringify(mapped.body).includes(leak)).toBe(false)
    // A mesma recusa sem a fonte (o Estúdio do plano restaurado) segue sem `details`.
    const plain = buildErrorResponse({
      code: 'UNKNOWN',
      error: new CreationReopenRequiredError(),
      logger,
    })
    expect(plain.status).toBe(409)
    expect('details' in plain.body).toBe(false)
  })

  test('PZ003 com a fonte já de volta ao legacy ou a releitura falhando: tentar de novo (503)', async () => {
    for (const answer of [{ mode: 'legacy' }, { modeFails: true }, { mode: null }]) {
      const { db } = fakeDb(answer)
      const error = await refusal(() =>
        withLegacyCreationMutation(db, async () => {
          throw sqlFailure('PZ003')
        }),
      )
      expect({ answer, migrating: error instanceof CreationSourceMigratingError }).toEqual({
        answer,
        migrating: true,
      })
    }
  })

  test('perfil removido (PZ005): 410 LEARNER_PROFILE_REMOVED sem reler o modo', async () => {
    expect(LEARNER_PROFILE_FENCE_SQLSTATE).toBe('PZ005')
    const { db, log } = fakeDb({ mode: 'legacy' })
    const error = await refusal(() =>
      withLegacyCreationMutation(db, async () => {
        throw sqlFailure('PZ005', 'Learner profile creations are closed')
      }),
    )
    expect(error).toBeInstanceOf(LearnerProfileRemovedError)
    expect(error).not.toHaveProperty('cause')
    expect(log).toEqual(['begin', 'rollback'])
    const mapped = buildErrorResponse({ code: 'UNKNOWN', error, logger })
    expect(mapped.status).toBe(410)
    expect(mapped.body.error.code).toBe('LEARNER_PROFILE_REMOVED')
    for (const leak of SQL_LEAKS) expect(JSON.stringify(mapped.body).includes(leak)).toBe(false)
  })

  test('controle ausente e serialização seguem a recusa tipada de antes; o resto passa igual', async () => {
    for (const code of ['PZ004', '40001']) {
      const { db } = fakeDb({ mode: 'legacy' })
      const error = await refusal(() =>
        withLegacyCreationMutation(db, async () => {
          throw sqlFailure(code)
        }),
      )
      expect({ code, typed: error instanceof CreationHistoryUnavailableError }).toEqual({
        code,
        typed: true,
      })
    }
    const unrelated = sqlFailure('23505', 'duplicate key')
    const { db, log } = fakeDb({ mode: 'frozen' })
    expect(
      await refusal(() =>
        withLegacyCreationMutation(db, async () => {
          throw unrelated
        }),
      ),
    ).toBe(unrelated)
    expect(log).toEqual(['begin', 'rollback'])
  })

  test('o escopo do sujeito traduz DENTRO de withPrivateLearningStorage, como o store V1 faz', async () => {
    // A ordem do `CreationSqlStore` com o store V1 e sujeito (o rascunho da aula do adulto):
    // `withPrivateLearningStorage(() => guarded(() => withLearningStorageWrite(...)))`. O erro tipado
    // é de domínio e atravessa o embrulho privado; o PZ003 cru seria trocado por um 503 genérico.
    for (const [mode, expected] of [
      ['frozen', CreationSourceMigratingError],
      ['canonical', CreationReopenRequiredError],
    ] as const) {
      const { db, log } = fakeDb({ mode })
      const error = await refusal(() =>
        withPrivateLearningStorage(() =>
          withLegacyCreationWrite(db, () =>
            db.transaction(async () => {
              throw sqlFailure('PZ003')
            }),
          ),
        ),
      )
      expect({ mode, typed: error instanceof expected }).toEqual({ mode, typed: true })
      expect(log.slice(0, 2)).toEqual(['begin', 'rollback'])
    }
    // A ordem invertida (o defeito que a revisão achou) esconde a recusa.
    const { db } = fakeDb({ mode: 'frozen' })
    const masked = await refusal(() =>
      withLegacyCreationWrite(db, () =>
        withPrivateLearningStorage(() =>
          db.transaction(async () => {
            throw sqlFailure('PZ003')
          }),
        ),
      ),
    )
    expect(masked).toBeInstanceOf(LearningStorageUnavailableError)
  })
})

describe('compactação das lápides fora do legacy', () => {
  function service(result: () => Promise<number>) {
    const creations = { compactTombstones: result } as unknown as CreationsRepository
    return new CompactCreationTombstonesService(creations, () => new Date('2027-01-01T00:00:00Z'))
  }

  test('para quieta com a fonte pausada ou virada; outro erro continua erro', async () => {
    expect(await service(async () => 4).execute()).toEqual({ compacted: 4 })
    expect(
      await service(async () => {
        throw new CreationSourceMigratingError()
      }).execute(),
    ).toEqual({ compacted: 0 })
    expect(
      await service(async () => {
        throw new CreationReopenRequiredError()
      }).execute(),
    ).toEqual({ compacted: 0 })
    const other = new Error('banco fora do ar')
    expect(
      await refusal(() =>
        service(async () => {
          throw other
        }).execute(),
      ),
    ).toBe(other)
  })
})

describe('gravador e leitor canônicos da família e do adulto (Bloqueio A, fechado no lote V5)', () => {
  const now = Date.parse('2027-01-01T00:00:00.000Z')
  const clock = () => new Date(now)
  const operation = '11111111-1111-4111-8111-111111111111'
  const rows = {
    legacy: ['legacy', 0, null],
    frozen: ['frozen', 1, operation],
    canonical: ['canonical', 2, operation],
  } as const

  // Virada, lote V7a: em canonical a régua lê o registro da ativação (V2) e o vínculo com o corte.
  const activation = activationRecordFixture(operation)
  function canonicalTx(
    mode: keyof typeof rows,
    record: unknown[] | null = activation.row,
    linked = true,
  ) {
    const log: string[] = []
    const tx = drizzle(
      async (text) => {
        log.push(text)
        if (text.includes('"creation_source_operations"')) return { rows: record ? [record] : [] }
        if (text.includes('"creation_source_cuts"')) return { rows: [{ ok: linked }] }
        if (text.includes('"creation_source_controls"')) return { rows: [[...rows[mode]]] }
        return { rows: [] }
      },
      { casing: 'snake_case' },
    )
    return { tx: tx as unknown as Parameters<typeof assertCanonicalCreationWrite>[0], log }
  }

  test.each([
    ['learner_profile', 'legacy', CreationReopenRequiredError],
    ['adult_account', 'legacy', CreationReopenRequiredError],
    ['learner_profile', 'frozen', CreationSourceMigratingError],
    ['adult_account', 'frozen', CreationSourceMigratingError],
  ] as const)('%s em %s: a escrita recusa com a semântica do V1, sob a trava compartilhada da fonte', async (kind, mode, expected) => {
    const context = LearningCreationContext.capture(freeToolActorFixture({ clock, kind }), clock)
    const { tx, log } = canonicalTx(mode)
    let budget = 0
    const error = await refusal(() =>
      assertCanonicalCreationWrite(
        tx,
        async () => {
          budget += 1
        },
        context,
      ),
    )
    expect(error).toBeInstanceOf(expected)
    expect(log).toHaveLength(2)
    expect(log[0]).toContain(
      "pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))",
    )
    expect(log[1]).toContain('"creation_source_controls"')
    expect(log[1]).toContain('for share')
    expect(budget).toBeGreaterThanOrEqual(2)
  })

  test.each([
    ['learner_profile', 'perfil da família'],
    ['adult_account', 'adulto'],
  ] as const)('%s (%s) em canonical: escreve e lê; a leitura usa a fotografia, sem a trava nem FOR SHARE', async (kind) => {
    const context = LearningCreationContext.capture(freeToolActorFixture({ clock, kind }), clock)
    const write = canonicalTx('canonical')
    expect(
      await refusal(() => assertCanonicalCreationWrite(write.tx, async () => {}, context)),
    ).toBeNull()
    const read = canonicalTx('canonical')
    expect(
      await refusal(() => assertCanonicalCreationRead(read.tx, async () => {}, context)),
    ).toBeNull()
    // A leitura lê a linha de controle da fotografia e o registro da ativação (V2) com o vínculo
    // ao corte, sem a trava e sem FOR SHARE.
    expect(read.log).toHaveLength(3)
    expect(read.log[0]).toContain('"creation_source_controls"')
    expect(read.log[1]).toContain('"creation_source_operations"')
    expect(read.log[2]).toContain('"creation_source_cuts"')
    for (const text of read.log) {
      expect(text).not.toContain('pg_advisory')
      expect(text).not.toContain('for share')
    }
    for (const mode of ['legacy', 'frozen'] as const) {
      const blocked = canonicalTx(mode)
      expect(
        await refusal(() => assertCanonicalCreationRead(blocked.tx, async () => {}, context)),
      ).toBeInstanceOf(
        mode === 'legacy' ? CreationReopenRequiredError : CreationSourceMigratingError,
      )
    }
  })

  test('canonical sem um registro de ativação íntegro recusa (o leitor V2, lote V7a)', async () => {
    const context = LearningCreationContext.capture(
      freeToolActorFixture({ clock, kind: 'learner_profile' }),
      clock,
    )
    // A simulação antiga (registro vazio, hashes falsos), o registro do freeze no lugar da
    // ativação, o corte que não está mais ativado e a falta do registro: todos recusam.
    const forged = [...activation.row]
    forged[6] = {}
    const frozen = [...activation.row]
    frozen[4] = 'frozen'
    frozen[5] = 1
    for (const tx of [
      canonicalTx('canonical', forged).tx,
      canonicalTx('canonical', frozen).tx,
      canonicalTx('canonical', activation.row, false).tx,
      canonicalTx('canonical', null).tx,
    ]) {
      expect(
        await refusal(() => assertCanonicalCreationWrite(tx, async () => {}, context)),
      ).toBeInstanceOf(CreationHistoryConflictError)
      expect(
        await refusal(() => assertCanonicalCreationRead(tx, async () => {}, context)),
      ).toBeInstanceOf(CreationHistoryConflictError)
    }
  })

  test('o perfil institucional volta sem ler nada (o canário segue a regra dele)', async () => {
    const profileId = randomUUID(),
      authorizer = randomUUID()
    const context = LearningCreationContext.capture(
      institutionalLearningActorFixture({
        clock,
        authCreatedAtUTC6: '2026-12-05T12:00:00.123456Z',
        profileId,
        institutionId: randomUUID(),
        registrationId: randomUUID(),
        authorizerAccountId: authorizer,
        familyId: randomUUID(),
        deliveryActor: {
          kind: 'learner_profile',
          actor: { userId: authorizer, profileId, sessionId: randomUUID() },
          sessionExpiresAt: new Date(now + 60_000).toISOString(),
        },
      }),
      clock,
    )
    const { tx, log } = canonicalTx('legacy')
    expect(
      await refusal(() => assertCanonicalCreationWrite(tx, async () => {}, context)),
    ).toBeNull()
    expect(await refusal(() => assertCanonicalCreationRead(tx, async () => {}, context))).toBeNull()
    expect(log).toHaveLength(0)
  })

  test('sem a linha de controle: indisponível (o PZ004 do gatilho)', async () => {
    const context = LearningCreationContext.capture(
      freeToolActorFixture({ clock, kind: 'adult_account' }),
      clock,
    )
    const tx = drizzle(async () => ({ rows: [] }), {
      casing: 'snake_case',
    }) as unknown as Parameters<typeof assertCanonicalCreationWrite>[0]
    expect(
      await refusal(() => assertCanonicalCreationWrite(tx, async () => {}, context)),
    ).toBeInstanceOf(CreationHistoryUnavailableError)
  })
})
