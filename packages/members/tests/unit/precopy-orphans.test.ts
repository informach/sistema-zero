import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/pg-proxy'
import {
  CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS,
  CREATION_TOMBSTONE_COMPACT_BATCH,
} from '../../src/application/creations/creation-application-rules'
import { CompactCreationTombstonesService } from '../../src/application/creations/creations.service'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
} from '../../src/domain/creations/creation.errors'
import type { CanonicalCreationTombstonesRepository } from '../../src/domain/ports/canonical-creation-tombstones.port'
import type { CanonicalPrecopyOrphansRepository } from '../../src/domain/ports/canonical-precopy-orphans.port'
import type { CreationsRepository } from '../../src/domain/ports/creations-repository.port'
import {
  DrizzleCanonicalPrecopyOrphansRepository,
  precopyOrphanItem,
} from '../../src/infrastructure/persistence/drizzle/canonical-precopy-orphans.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { activationRecordFixture } from '../support/creation-source-activation-record-fixture'

/**
 * Virada, lote V8: a limpeza dos órfãos da pré-cópia da V4. Só em `canonical`, depois da folga da
 * ativação e sem corte capaz de admitir; só destinos canônicos das ferramentas livres, para a fila
 * de retirada canônica (que confere as referências antes de apagar). O banco real fica em
 * `tests/db/precopy-orphans.test.ts`.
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

const kid = randomUUID(),
  creator = randomUUID(),
  adult = randomUUID()
const kidIdentity = {
  kind: 'learner_profile' as const,
  profileId: kid,
  creatorAccountSnapshotId: creator,
}
const adultIdentity = { kind: 'adult_account' as const, accountId: adult }
const kidKey = (rest: string) => `subject-creations/v1/learner_profile/creations/${kid}/${rest}`
const adultKey = (rest: string) =>
  `subject-creations/v1/adult_account/creations/adult/${adult}/${rest}`

describe('lote V8: o item de um destino da pré-cópia', () => {
  test('os destinos canônicos das ferramentas livres dão o item', () => {
    expect(precopyOrphanItem(kidIdentity, 'sonora', kidKey('sonora/som/2.json.gz'))).toBe('som')
    expect(precopyOrphanItem(adultIdentity, 'sonora', adultKey('sonora/som/1.json.gz'))).toBe('som')
    expect(precopyOrphanItem(kidIdentity, 'molda', kidKey('molda/casa/2.json.gz'))).toBe('casa')
    expect(precopyOrphanItem(kidIdentity, 'pinta', kidKey('pinta/gato/1.json.gz'))).toBe('gato')
    expect(
      precopyOrphanItem(
        adultIdentity,
        'studio',
        adultKey(`studio/nave/parts/${'a'.repeat(64)}.3.gz`),
      ),
    ).toBe('nave')
  })

  test('nunca um objeto V1, o rascunho da aula, outro sujeito ou outra ferramenta', () => {
    for (const [identity, tool, key] of [
      [kidIdentity, 'molda', `creations/${kid}/molda/casa/2.json.gz`],
      [kidIdentity, 'lesson-molda', kidKey(`lesson-molda/${randomUUID()}/1.json.gz`)],
      [
        kidIdentity,
        'molda',
        `subject-lesson-creations/v1/learner_profile/2026-12-05T12:00:00.123456Z/creations/${kid}/molda/casa/1.json.gz`,
      ],
      [
        kidIdentity,
        'molda',
        `subject-creations/v1/learner_profile/creations/${randomUUID()}/molda/casa/1.json.gz`,
      ],
      [kidIdentity, 'sonora', adultKey('sonora/som/1.json.gz')],
      [adultIdentity, 'sonora', kidKey('sonora/som/1.json.gz')],
      [kidIdentity, 'pinta', kidKey('molda/casa/2.json.gz')],
      [adultIdentity, 'molda', kidKey('molda/casa/2.json.gz')],
      [kidIdentity, 'molda', kidKey('molda/casa/nao-e-revisao.txt')],
    ] as const)
      expect(precopyOrphanItem(identity, tool, key)).toBeNull()
  })
})

describe('lote V8: os órfãos no cron das lápides', () => {
  const tombstones: CanonicalCreationTombstonesRepository = { compact: async () => 2 }
  function v1(error?: Error): CreationsRepository {
    return {
      compactTombstones: async () => {
        if (error) throw error
        return 5
      },
    } as unknown as CreationsRepository
  }

  test('em canonical, depois da compactação, com o mesmo lote, a folga e a hora', async () => {
    const calls: unknown[] = []
    const orphans: CanonicalPrecopyOrphansRepository = {
      retire: async (input) => {
        calls.push(input)
        return 3
      },
    }
    const service = new CompactCreationTombstonesService(
      v1(new CreationReopenRequiredError('canonical_subject')),
      clock,
      tombstones,
      orphans,
    )
    expect(await service.execute()).toEqual({ compacted: 2, orphanedPrecopies: 3 })
    expect(calls).toEqual([
      {
        limit: CREATION_TOMBSTONE_COMPACT_BATCH,
        activatedBefore: new Date(now - CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS),
        at: new Date(now),
      },
    ])
  })

  test('em legacy e na pausa a limpeza nem é chamada, e a resposta é a de sempre', async () => {
    let called = 0
    const orphans: CanonicalPrecopyOrphansRepository = {
      retire: async () => {
        called += 1
        return 3
      },
    }
    expect(
      await new CompactCreationTombstonesService(v1(), clock, tombstones, orphans).execute(),
    ).toEqual({
      compacted: 5,
    })
    expect(
      await new CompactCreationTombstonesService(
        v1(new CreationSourceMigratingError()),
        clock,
        tombstones,
        orphans,
      ).execute(),
    ).toEqual({ compacted: 0 })
    expect(called).toBe(0)
  })

  test('a fonte que muda no meio para quieta; outro erro continua erro', async () => {
    for (const error of [
      new CreationSourceMigratingError(),
      new CreationReopenRequiredError('legacy'),
    ]) {
      const orphans: CanonicalPrecopyOrphansRepository = {
        retire: async () => {
          throw error
        },
      }
      expect(
        await new CompactCreationTombstonesService(
          v1(new CreationReopenRequiredError('canonical_subject')),
          clock,
          tombstones,
          orphans,
        ).execute(),
      ).toEqual({ compacted: 2, orphanedPrecopies: 0 })
    }
    const other = new Error('banco fora do ar')
    const broken: CanonicalPrecopyOrphansRepository = {
      retire: async () => {
        throw other
      },
    }
    expect(
      await refusal(() =>
        new CompactCreationTombstonesService(
          v1(new CreationReopenRequiredError('canonical_subject')),
          clock,
          tombstones,
          broken,
        ).execute(),
      ),
    ).toBe(other)
  })
})

describe('lote V8: o repositório dos órfãos da pré-cópia', () => {
  const activation = activationRecordFixture(operation)
  const input = {
    limit: CREATION_TOMBSTONE_COMPACT_BATCH,
    activatedBefore: new Date(now - CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS),
    at: new Date(now),
  }
  function repository(options: {
    mode: Mode
    settled?: boolean
    open?: boolean
    closed?: boolean
    subjects?: { kind: string; subject: string; creator: string }[]
    targets?: { target: string; tool: string }[]
  }) {
    const { db, log } = fakeDb((text) => {
      if (text.includes('"creation_source_operations"')) return [activation.row]
      if (text.includes('"creation_source_cuts"')) return [{ ok: true }]
      if (text.includes('"creation_source_controls"')) return [[...controls[options.mode]]]
      if (text.includes('as settled')) return [{ settled: options.settled ?? true }]
      if (text.includes('as open')) return [{ open: options.open ?? false }]
      if (text.includes('as closed')) return [{ closed: options.closed ?? false }]
      if (text.includes('select distinct p.subject_kind')) return options.subjects ?? []
      if (text.includes('distinct on (p.target_storage_key)')) return options.targets ?? []
      return undefined
    })
    return { orphans: new DrizzleCanonicalPrecopyOrphansRepository(db), log }
  }
  const kidSubject = { kind: 'learner_profile', subject: kid, creator }

  test.each([
    ['legacy', CreationReopenRequiredError],
    ['frozen', CreationSourceMigratingError],
  ] as const)('em %s recusa como os transportes, sem ler a pré-cópia', async (mode, expected) => {
    const { orphans, log } = repository({ mode, subjects: [kidSubject] })
    expect(await refusal(() => orphans.retire(input))).toBeInstanceOf(expected)
    expect(log.some((text) => text.includes('creation_history_precopies'))).toBe(false)
    expect(log.some((text) => text.startsWith('insert'))).toBe(false)
  })

  test('dentro da folga da ativação, ou com um corte capaz de admitir, não faz nada', async () => {
    for (const options of [{ settled: false }, { open: true }]) {
      const { orphans, log } = repository({ mode: 'canonical', subjects: [kidSubject], ...options })
      expect(await orphans.retire(input)).toBe(0)
      expect(log.some((text) => text.includes('creation_history_precopies'))).toBe(false)
    }
  })

  test('em canonical: um sujeito por transação, a cota antes da fonte, só destinos canônicos das ferramentas livres para a fila', async () => {
    const { orphans, log } = repository({
      mode: 'canonical',
      subjects: [kidSubject],
      targets: [
        { target: kidKey('molda/casa/1.json.gz'), tool: 'molda' },
        { target: kidKey(`molda/casa/parts/${'b'.repeat(64)}.1.gz`), tool: 'molda' },
        { target: kidKey('pinta/gato/1.json.gz'), tool: 'pinta' },
        { target: kidKey('sonora/som/1.json.gz'), tool: 'sonora' },
        // Nunca: o V1 e o rascunho da aula.
        { target: `creations/${kid}/molda/casa/1.json.gz`, tool: 'molda' },
        { target: kidKey(`lesson-molda/${randomUUID()}/1.json.gz`), tool: 'lesson-molda' },
      ],
    })
    expect(await orphans.retire(input)).toBe(4)
    const listing = log.find((text) => text.includes('select distinct p.subject_kind'))
    for (const condition of [
      "p.tool::text in ('studio','pinta','molda','sonora')",
      "p.target_storage_key like 'subject-creations/v1/%'",
      'members.learner_profile_creations_closed(p.subject_id)',
      "k.state = 'activated'",
      'c.storage_ref = p.target_storage_key',
      'members.learning_pinta_causal_objects',
      'members.learning_studio_sealed_objects',
      'members.learning_molda_objects',
      'members.learning_sonora_objects',
      'members.canonical_creation_retirement_receipts',
    ])
      expect(listing).toContain(condition)
    // A segunda transação: a cota do sujeito antes da trava da fonte e da régua de novo.
    const second = log.lastIndexOf('begin')
    const subject = log.slice(second)
    expect(subject[2]).toContain(`hashtextextended($1,0)`)
    expect(subject.findIndex((text) => text.includes('creation-source:creations'))).toBeGreaterThan(
      2,
    )
    expect(subject.some((text) => text.includes('as closed'))).toBe(true)
    const inserts = subject.filter((text) => text.startsWith('insert'))
    expect(inserts.filter((text) => text.includes('"learning_molda_objects"'))).toHaveLength(1)
    expect(inserts.filter((text) => text.includes('"learning_pinta_causal_objects"'))).toHaveLength(
      1,
    )
    expect(inserts.filter((text) => text.includes('"learning_sonora_objects"'))).toHaveLength(1)
    expect(inserts.some((text) => text.includes('lesson'))).toBe(false)
    expect(subject.at(-1)).toBe('commit')
  })

  test('o sujeito cercado sob a trava não ganha fila', async () => {
    const { orphans, log } = repository({
      mode: 'canonical',
      closed: true,
      subjects: [kidSubject],
      targets: [{ target: kidKey('molda/casa/1.json.gz'), tool: 'molda' }],
    })
    expect(await orphans.retire(input)).toBe(0)
    expect(log.some((text) => text.startsWith('insert'))).toBe(false)
  })

  test('um pedido torto não faz nada', async () => {
    const { orphans, log } = repository({ mode: 'canonical', subjects: [kidSubject] })
    expect(await orphans.retire({ ...input, limit: 0 })).toBe(0)
    expect(await orphans.retire({ ...input, at: new Date(Number.NaN) })).toBe(0)
    expect(log).toEqual([])
  })
})

describe('lote V8: a pré-cópia não copia mais em canonical', () => {
  test('o claim do trabalhador dos bytes deixa de fora tudo com a fonte virada', async () => {
    const { db, log } = fakeDb(() => [])
    expect(
      await new DrizzleCreationHistoryImportRepository(db, clock).claimPrecopies({
        after: null,
        limit: 10,
      }),
    ).toEqual([])
    expect(log[0]).toContain("s.mode='canonical'")
    expect(log[0]).toContain("p.state='planned'")
  })
})
