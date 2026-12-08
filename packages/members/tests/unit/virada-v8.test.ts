import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/pg-proxy'
import {
  CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS,
  CREATION_TOMBSTONE_COMPACT_BATCH,
  CREATION_TOMBSTONE_RETENTION_MS,
} from '../../src/application/creations/creation-application-rules'
import { CompactCreationTombstonesService } from '../../src/application/creations/creations.service'
import { LearnerGalleryDeliveryService } from '../../src/application/learning/learner-gallery-delivery.service'
import type { AuthorizedLearningLesson } from '../../src/application/learning/learning-lesson-authorization'
import {
  type AuthorizedFreeToolContext,
  nativeFreeToolCreationContext,
} from '../../src/domain/creations/authorized-free-tool-context'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
  SchoolOriginCreationsClosedError,
} from '../../src/domain/creations/creation.errors'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import type { CanonicalCreationTombstonesRepository } from '../../src/domain/ports/canonical-creation-tombstones.port'
import type { CreationsRepository } from '../../src/domain/ports/creations-repository.port'
import type { LearningSubmissionDeliveryCommand } from '../../src/domain/ports/learning-submission-delivery-repository.port'
import { SchoolOriginGalleryDeliveryClosedError } from '../../src/domain/school-access/school-access.errors'
import { DrizzleCanonicalCreationTombstonesRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-tombstones.repository'
import { refuseLegacyCreationWriteWhenCanonical } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import { subjectCreationReadSelection } from '../../src/infrastructure/persistence/drizzle/creation-source-gate'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { assertLearningSubmissionSource } from '../../src/infrastructure/persistence/drizzle/learning-submission-source'
import { assertLegacyCreationProfileOrigin } from '../../src/infrastructure/persistence/drizzle/legacy-creation-profile-origin'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { activationRecordFixture } from '../support/creation-source-activation-record-fixture'
import { institutionalLearningActorFixture } from '../support/learning-creation-context-fixture'

/**
 * Virada, lote V8: selar o V1 e tirar as travas da transição, só com a fonte em `canonical`. Em
 * `legacy` e em `frozen`, tudo como antes. O banco real fica em `tests/db/virada-v8.test.ts`.
 */

const now = Date.parse('2027-01-01T00:00:00.000Z')
const clock = () => new Date(now)
const operation = '11111111-1111-4111-8111-111111111111'
const controls = {
  legacy: ['legacy', 0, null],
  frozen: ['frozen', 1, operation],
  canonical: ['canonical', 2, operation],
} as const
type Mode = keyof typeof controls

async function refusal(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}

/** pg-proxy: o SQL real do Drizzle e as respostas do cenário, por tabela. */
function fakeDb(answer: (text: string) => unknown[] | undefined) {
  const log: string[] = []
  const db = drizzle(
    async (text) => {
      log.push(text)
      return { rows: answer(text) ?? [] }
    },
    { casing: 'snake_case' },
  )
  const transactional = Object.assign(db, {
    transaction: async (work: (tx: typeof db) => Promise<unknown>) => {
      log.push('begin')
      try {
        const result = await work(db)
        log.push('commit')
        return result
      } catch (error) {
        log.push('rollback')
        throw error
      }
    },
  })
  return { db: transactional as unknown as Database, log }
}

function institutionalContext() {
  const profileId = randomUUID(),
    authorizer = randomUUID()
  return LearningCreationContext.capture(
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
}
const familyContext = () =>
  LearningCreationContext.capture(freeToolActorFixture({ clock, kind: 'learner_profile' }), clock)

describe('lote V8: o V1 selado em canonical', () => {
  test.each([
    ['legacy', null],
    ['frozen', null],
    ['canonical', CreationReopenRequiredError],
  ] as const)('a escrita V1 em %s', async (mode, expected) => {
    const { db, log } = fakeDb((text) =>
      text.includes('"creation_source_controls"') ? [[mode]] : undefined,
    )
    let budget = 0
    const error = await refusal(() =>
      refuseLegacyCreationWriteWhenCanonical(db, async () => {
        budget += 1
      }),
    )
    if (expected) {
      expect(error).toBeInstanceOf(expected)
      // O cliente da V6 passa ao transporte canônico e repete o trabalho.
      expect((error as CreationReopenRequiredError).creationSource).toBe('canonical_subject')
    } else expect(error).toBeNull()
    // Só a linha de controle, sem trava e sem FOR SHARE: o gatilho 0219 segue a cerca.
    expect(log).toHaveLength(1)
    expect(log[0]).toContain('"creation_source_controls"')
    expect(log[0]).not.toContain('for share')
    expect(log[0]).not.toContain('pg_advisory')
    expect(budget).toBe(1)
  })

  test('sem a linha de controle, nada muda (o gatilho responde como antes)', async () => {
    const { db } = fakeDb(() => [])
    expect(await refusal(() => refuseLegacyCreationWriteWhenCanonical(db))).toBeNull()
  })
})

describe('lote V8: a trava do perfil de origem da escola sai em canonical', () => {
  test('o perfil da família e o adulto não leem a fonte, como antes', async () => {
    const { db, log } = fakeDb((text) =>
      text.includes('"creation_profile_origins"') ? [['legacy_file_write']] : undefined,
    )
    expect(
      await refusal(() => assertLegacyCreationProfileOrigin(db, randomUUID(), 'kids')),
    ).toBeNull()
    expect(log).toHaveLength(1)
    expect(
      await refusal(() => assertLegacyCreationProfileOrigin(db, randomUUID(), 'adult')),
    ).toBeNull()
    expect(log).toHaveLength(1)
  })

  test.each([
    ['legacy', SchoolOriginCreationsClosedError],
    ['frozen', SchoolOriginCreationsClosedError],
    ['canonical', null],
  ] as const)('o perfil de origem da escola em %s', async (mode, expected) => {
    const { db, log } = fakeDb((text) => {
      if (text.includes('"creation_profile_origins"')) return [['institutional']]
      if (text.includes('"creation_source_controls"')) return [[mode]]
      return undefined
    })
    const error = await refusal(() => assertLegacyCreationProfileOrigin(db, randomUUID(), 'kids'))
    if (expected) expect(error).toBeInstanceOf(expected)
    else expect(error).toBeNull()
    expect(log).toHaveLength(2)
    expect(log[1]).toContain('"creation_source_controls"')
  })

  test('as ferramentas livres no canônico nunca admitem o perfil da escola', () => {
    const calls: string[] = []
    function qualified(context: LearningCreationContext) {
      return {
        creationContext: (operation: string) => {
          calls.push(operation)
          return context
        },
      } as unknown as AuthorizedFreeToolContext
    }
    const school = institutionalContext()
    expect(school.requiresPriorAdmission).toBe(false)
    expect(nativeFreeToolCreationContext(qualified(school), 'reserve')).toBe(school)
    expect(school.requiresPriorAdmission).toBe(true)
    const family = familyContext()
    expect(nativeFreeToolCreationContext(qualified(family), 'read_own')).toBe(family)
    expect(family.requiresPriorAdmission).toBe(false)
    expect(calls).toEqual(['reserve', 'read_own'])
  })
})

describe('lote V8: a galeria de sempre do perfil de origem da escola em casa', () => {
  const lessonId = randomUUID(),
    blockId = randomUUID()
  class Reached extends Error {}
  function service(mode?: () => Promise<'legacy' | 'frozen' | 'canonical'>) {
    const reads: string[] = []
    const deps = {
      delivery: {
        lookup: async () => {
          throw new Reached('passou da recusa')
        },
      },
      ...(mode
        ? {
            creationSource: {
              mode: async () => {
                reads.push('mode')
                return mode()
              },
            },
          }
        : {}),
    }
    return {
      gallery: new LearnerGalleryDeliveryService(
        deps as unknown as ConstructorParameters<typeof LearnerGalleryDeliveryService>[0],
      ),
      reads,
    }
  }
  function prepare(gallery: LearnerGalleryDeliveryService, context: LearningCreationContext) {
    const scope = {
      privileged: false,
      context: context.storage,
      course: { id: randomUUID() },
      lesson: { id: lessonId, blocks: [] },
    } as unknown as AuthorizedLearningLesson
    return refusal(() =>
      gallery.galleryPrepare(async () => scope, lessonId, blockId, {
        requestId: randomUUID(),
        revision: 'a'.repeat(32),
        items: [{ itemId: 'meu-jogo', revision: 1 }],
      }),
    )
  }

  test('em legacy e na pausa, a recusa de antes; sem a porta ou com a leitura falhando também', async () => {
    for (const mode of ['legacy', 'frozen'] as const) {
      const { gallery, reads } = service(async () => mode)
      expect(await prepare(gallery, institutionalContext())).toBeInstanceOf(
        SchoolOriginGalleryDeliveryClosedError,
      )
      expect(reads).toEqual(['mode'])
    }
    expect(await prepare(service().gallery, institutionalContext())).toBeInstanceOf(
      SchoolOriginGalleryDeliveryClosedError,
    )
    expect(
      await prepare(
        service(async () => {
          throw new Error('fora do ar')
        }).gallery,
        institutionalContext(),
      ),
    ).toBeInstanceOf(SchoolOriginGalleryDeliveryClosedError)
  })

  test('em canonical abre; o perfil da família nem lê a fonte', async () => {
    const opened = service(async () => 'canonical')
    expect(await prepare(opened.gallery, institutionalContext())).toBeInstanceOf(Reached)
    expect(opened.reads).toEqual(['mode'])
    const family = service(async () => 'legacy')
    expect(await prepare(family.gallery, familyContext())).toBeInstanceOf(Reached)
    expect(family.reads).toEqual([])
  })
})

describe('lote V8: o leitor do perfil da escola segue a fonte como todo perfil', () => {
  const school = {
    kind: 'learner_profile' as const,
    profileId: randomUUID(),
    creatorAccountSnapshotId: null,
    provenance: {
      kind: 'institution' as const,
      institutionId: randomUUID(),
      registrationId: randomUUID(),
    },
  }
  test.each([
    ['legacy', 'legacy'],
    ['frozen', 'legacy'],
    ['canonical', 'canonical'],
  ] as const)('sem a opção, em %s', async (mode, store) => {
    const { db, log } = fakeDb((text) =>
      text.includes('"creation_source_controls"') ? [[...controls[mode]]] : undefined,
    )
    expect((await subjectCreationReadSelection(db, school)).kind).toBe(store)
    expect(
      (await subjectCreationReadSelection(db, school, undefined, { schoolProfile: 'legacy' })).kind,
    ).toBe(store)
    expect(log).toHaveLength(2)
  })

  test('com `schoolProfile: canonical`, o canônico sem ler a fonte (o envio em dia, lote V6)', async () => {
    const { db, log } = fakeDb(() => [[...controls.legacy]])
    expect(
      (await subjectCreationReadSelection(db, school, undefined, { schoolProfile: 'canonical' }))
        .kind,
    ).toBe('canonical')
    expect(log).toEqual([])
  })
})

describe('lote V8: a conferência SQL da galeria do perfil de origem da escola em casa', () => {
  function command(fingerprint: boolean): LearningSubmissionDeliveryCommand {
    return {
      id: randomUUID(),
      lessonId: randomUUID(),
      blockId: randomUUID(),
      kind: 'studio',
      revision: 'a'.repeat(32),
      message: null,
      messageSpoken: false,
      contentFingerprint: null,
      project: {
        kind: 'gallery-delivery',
        version: 1,
        requestId: randomUUID(),
        tool: 'studio',
        items: [
          {
            itemId: fingerprint ? randomUUID() : 'meu-jogo',
            name: 'Jogo',
            kind: 'classic',
            revision: 1,
            storageKey: 'origem',
            parts: [],
            ...(fingerprint ? { contentFingerprint: `v2:${'b'.repeat(64)}` } : {}),
          },
        ],
      },
    } as unknown as LearningSubmissionDeliveryCommand
  }
  function run(mode: Mode, fingerprint: boolean) {
    const { db, log } = fakeDb((text) =>
      text.includes('"creation_source_controls"') ? [[...controls[mode]]] : undefined,
    )
    const tx = db as unknown as Parameters<typeof assertLearningSubmissionSource>[0]
    return refusal(() =>
      assertLearningSubmissionSource(tx, institutionalContext().storage, command(fingerprint)),
    ).then((error) => ({ error, log }))
  }

  test('a galeria de sempre (sem impressão) em legacy e na pausa recusa sem tocar o canônico', async () => {
    for (const mode of ['legacy', 'frozen'] as const) {
      const { error, log } = await run(mode, false)
      expect(error).toBeInstanceOf(LearningConflictError)
      expect(log.some((text) => text.includes('"lesson_blocks"'))).toBe(false)
      expect(log.some((text) => text.includes('"learning_creations"'))).toBe(false)
    }
  })

  test('em canonical, a galeria de sempre confere as criações livres no canônico', async () => {
    const { error, log } = await run('canonical', false)
    // Sem a linha no fake, a conferência recusa; o que importa é o caminho.
    expect(error).toBeInstanceOf(LearningConflictError)
    expect(log.some((text) => text.includes('"lesson_blocks"'))).toBe(false)
    expect(log.some((text) => text.includes('"learning_creations"'))).toBe(true)
    expect(log.some((text) => text.includes('"members"."creations"'))).toBe(false)
  })

  test('a galeria da aula do D3 (com a impressão) segue o caminho dela em qualquer modo', async () => {
    for (const mode of ['legacy', 'canonical'] as const) {
      const { error, log } = await run(mode, true)
      expect(error).toBeInstanceOf(LearningConflictError)
      expect(log[0]).toContain('"lesson_blocks"')
      expect(log.some((text) => text.includes('"creation_source_controls"'))).toBe(false)
    }
  })
})

describe('lote V8: a compactação das lápides canônicas', () => {
  test('em legacy só o V1 roda, e a canônica nem é chamada', async () => {
    const calls: string[] = []
    const creations = {
      compactTombstones: async (cutoff: Date, limit: number) => {
        calls.push(`v1:${cutoff.toISOString()}:${limit}`)
        return 3
      },
    } as unknown as CreationsRepository
    const canonical: CanonicalCreationTombstonesRepository = {
      compact: async () => {
        calls.push('canonical')
        return 9
      },
    }
    expect(
      await new CompactCreationTombstonesService(creations, clock, canonical).execute(),
    ).toEqual({ compacted: 3 })
    expect(calls).toEqual([
      `v1:${new Date(now - CREATION_TOMBSTONE_RETENTION_MS).toISOString()}:${CREATION_TOMBSTONE_COMPACT_BATCH}`,
    ])
  })

  test('na pausa as duas ficam quietas', async () => {
    const calls: string[] = []
    const creations = {
      compactTombstones: async () => {
        throw new CreationSourceMigratingError()
      },
    } as unknown as CreationsRepository
    const canonical: CanonicalCreationTombstonesRepository = {
      compact: async () => {
        calls.push('canonical')
        return 9
      },
    }
    expect(
      await new CompactCreationTombstonesService(creations, clock, canonical).execute(),
    ).toEqual({ compacted: 0 })
    expect(calls).toEqual([])
  })

  test('em canonical o V1 recusa e a canônica roda com a mesma retenção, o mesmo lote e a folga', async () => {
    const inputs: unknown[] = []
    const creations = {
      compactTombstones: async () => {
        throw new CreationReopenRequiredError('canonical_subject')
      },
    } as unknown as CreationsRepository
    const canonical: CanonicalCreationTombstonesRepository = {
      compact: async (input) => {
        inputs.push(input)
        return 7
      },
    }
    expect(
      await new CompactCreationTombstonesService(creations, clock, canonical).execute(),
    ).toEqual({ compacted: 7 })
    expect(inputs).toEqual([
      {
        cutoff: new Date(now - CREATION_TOMBSTONE_RETENTION_MS),
        limit: CREATION_TOMBSTONE_COMPACT_BATCH,
        activatedBefore: new Date(now - CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS),
      },
    ])
    // Sem a porta canônica, quieta como antes.
    expect(await new CompactCreationTombstonesService(creations, clock).execute()).toEqual({
      compacted: 0,
    })
  })

  test('a fonte que muda no meio para quieta; outro erro continua erro', async () => {
    const creations = {
      compactTombstones: async () => {
        throw new CreationReopenRequiredError('canonical_subject')
      },
    } as unknown as CreationsRepository
    for (const error of [
      new CreationSourceMigratingError(),
      new CreationReopenRequiredError('legacy'),
    ]) {
      const canonical: CanonicalCreationTombstonesRepository = {
        compact: async () => {
          throw error
        },
      }
      expect(
        await new CompactCreationTombstonesService(creations, clock, canonical).execute(),
      ).toEqual({ compacted: 0 })
    }
    const other = new Error('banco fora do ar')
    const broken: CanonicalCreationTombstonesRepository = {
      compact: async () => {
        throw other
      },
    }
    expect(
      await refusal(() => new CompactCreationTombstonesService(creations, clock, broken).execute()),
    ).toBe(other)
  })

  const activation = activationRecordFixture(operation)
  function repository(mode: Mode, settled = true, doomed: string[] = []) {
    const { db, log } = fakeDb((text) => {
      if (text.includes('"creation_source_operations"')) return [activation.row]
      if (text.includes('"creation_source_cuts"')) return [{ ok: true }]
      if (text.includes('"creation_source_controls"')) return [[...controls[mode]]]
      if (text.includes('as settled')) return [{ settled }]
      if (text.includes('"learning_creations"')) return doomed.map((id) => [id])
      return undefined
    })
    return { repository: new DrizzleCanonicalCreationTombstonesRepository(db), log }
  }
  const input = {
    cutoff: new Date(now - CREATION_TOMBSTONE_RETENTION_MS),
    limit: CREATION_TOMBSTONE_COMPACT_BATCH,
    activatedBefore: new Date(now - CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS),
  }

  test.each([
    ['legacy', CreationReopenRequiredError],
    ['frozen', CreationSourceMigratingError],
  ] as const)('o repositório canônico em %s recusa como os transportes, sem ler lápide', async (mode, expected) => {
    const { repository: canonical, log } = repository(mode)
    expect(await refusal(() => canonical.compact(input))).toBeInstanceOf(expected)
    expect(log.some((text) => text.includes('"learning_creations"'))).toBe(false)
    expect(log.at(-1)).toBe('rollback')
  })

  test('a ativação dentro da folga não apaga nada', async () => {
    const { repository: canonical, log } = repository('canonical', false, [randomUUID()])
    expect(await canonical.compact(input)).toBe(0)
    expect(log.some((text) => text.includes('"learning_creations"'))).toBe(false)
  })

  test('em canonical, depois da folga: a trava da fonte, o lote arrendado e as condições das cercas', async () => {
    const ids = [randomUUID(), randomUUID()]
    const { repository: canonical, log } = repository('canonical', true, ids)
    expect(await canonical.compact(input)).toBe(2)
    expect(log[0]).toBe('begin')
    expect(log[1]).toContain("set_config('statement_timeout','5000ms',true)")
    expect(log[2]).toContain(
      "pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))",
    )
    expect(log[3]).toContain('"creation_source_controls"')
    expect(log[3]).toContain('for share')
    const select = log.find(
      (text) => text.startsWith('select') && text.includes('"learning_creations"'),
    )
    expect(select).toBeDefined()
    for (const condition of [
      '"deleted_at" is not null',
      '"deleted_at" < $',
      '"storage_ref" is null',
      `'[]'::jsonb`,
      '"pending_revision" is null',
      '"pending_unit" is null',
      '"studio_seal_receipt" is null',
      "'native_intent'",
      'for update skip locked',
      'limit $',
    ])
      expect(select).toContain(condition)
    const removal = log.find(
      (text) => text.startsWith('delete') && text.includes('"learning_creations"'),
    )
    expect(removal).toBeDefined()
    expect(log.at(-1)).toBe('commit')
  })

  test('um lote vazio, ou um pedido torto, não apaga nada', async () => {
    const empty = repository('canonical', true, [])
    expect(await empty.repository.compact(input)).toBe(0)
    expect(empty.log.some((text) => text.startsWith('delete'))).toBe(false)
    const crooked = repository('canonical', true, [randomUUID()])
    expect(await crooked.repository.compact({ ...input, limit: 0 })).toBe(0)
    expect(await crooked.repository.compact({ ...input, cutoff: new Date(Number.NaN) })).toBe(0)
    expect(crooked.log).toEqual([])
  })
})
