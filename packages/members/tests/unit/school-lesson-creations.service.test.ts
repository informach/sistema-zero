import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { PINTA_LESSON_STORAGE_PROTOCOL } from '@sistemazero/core/creations/pinta-lesson-storage'
import type { InstitutionalLearnerStorageIdentity } from '@sistemazero/core/learning-identity'
import { NativeLessonCreationsService } from '../../src/application/creations/native-lesson-creations.service'
import { SchoolLessonCreationsService } from '../../src/application/school-access/school-lesson-creations.service'
import { LessonNotFoundError } from '../../src/domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { CreationCommitResult } from '../../src/domain/ports/creations-repository.port'
import { SchoolSeatRequiredError } from '../../src/domain/school-access/school-access.errors'

/** The canonical writer's commit (a lost-response replay); the school service passes it through. */
const committed: CreationCommitResult = {
  ok: true,
  alreadyCommitted: true,
  previousStorageRef: null,
  releasedPartRefs: [],
}

/** C1: the school service builds one request per operation and admits only before a reservation. */
function fixture(options: { admitted?: string; admissionFails?: boolean } = {}) {
  const profileId = randomUUID(),
    calls: Array<{ op: string; request: unknown; input?: unknown }> = [],
    actor = {
      kind: 'school_student' as const,
      school: {
        purpose: 'school_learning_scope_v1' as const,
        profileId,
        sessionId: randomUUID(),
        institutionId: randomUUID(),
      },
      sessionExpiresAt: '2026-12-05T13:10:00.000Z',
    },
    identity: InstitutionalLearnerStorageIdentity = {
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution',
        institutionId: actor.school.institutionId,
        registrationId: randomUUID(),
      },
    },
    record = {
      tool: 'lesson-molda',
      itemId: randomUUID(),
      name: 'Meu modelo',
      kind: 'scene',
      itemUpdatedAt: new Date('2026-12-05T12:00:00Z'),
      revision: 3,
      formatVersion: 2,
      bytes: 40,
      thumb: null,
      syncedAt: new Date('2026-12-05T12:01:00Z'),
      contentFingerprint: `v1:${'a'.repeat(64)}`,
      id: randomUUID(),
      userId: profileId,
      accountId: null,
      pending: null,
      lastReservedRevision: 3,
      storageRef: 'subject-lesson-creations/v1/x',
      parts: [{ hash: 'b'.repeat(64), bytes: 9, rev: 2 }],
      deletedAt: null,
      createdAt: new Date('2026-12-05T11:00:00Z'),
    }
  const result = (value: unknown) => ({
    result: value,
    privateAuthority: () => ({ identity, generationCreatedAt: '2026-12-05T12:00:00.123456Z' }),
  })
  const record$ =
    (op: string, value: unknown) =>
    async (request: unknown, input?: unknown): Promise<never> => {
      calls.push({ op, request, input })
      return result(value) as never
    }
  const service = new SchoolLessonCreationsService({
    creations: {
      authorizeReserve: async (request: unknown, input?: unknown) => {
        calls.push({ op: 'authorizeReserve', request, input })
      },
      get: record$('get', record),
      download: record$('download', record),
      reserve: record$('reserve', { reservation: { ok: true }, intent: null }),
      intent: record$('intent', { state: 'expired', operationId: 'x' }),
      confirm: record$('confirm', { result: committed, intent: null, retirement: {} }),
      remove: record$('remove', { result: { ok: true }, retirement: {} }),
    },
    admission: {
      prepare: async (request) => {
        calls.push({ op: 'admission', request })
        if (options.admissionFails) throw new SchoolSeatRequiredError()
        return {
          profileId: options.admitted ?? profileId,
          generationCreatedAt: '2026-12-05T12:00:00.123456Z',
          creationSource: 'canonical' as const,
        }
      },
    },
    schoolRequest: (school) => ({ forwarded: school }) as never,
  })
  const blockId = randomUUID().toUpperCase(),
    lessonId = randomUUID().toUpperCase(),
    target = { actor, tool: 'lesson-molda' as const, blockId, lessonId }
  return { service, calls, actor, target, record, identity, blockId, lessonId }
}

describe('SchoolLessonCreationsService', () => {
  test('reserva: autoriza sem gravar, admite e só então escreve; pedido próprio e ids normalizados', async () => {
    const f = fixture()
    await f.service.reserve(f.target, { any: 'request' })
    expect(f.calls.map((call) => call.op)).toEqual(['authorizeReserve', 'admission', 'reserve'])
    expect(f.calls[1]?.request).toEqual({ forwarded: f.actor })
    const access = {
      purpose: 'lesson_creation_access_v1',
      actor: f.actor,
      selection: {
        operation: 'reserve',
        tool: 'lesson-molda',
        blockId: f.blockId.toLowerCase(),
        lessonId: f.lessonId.toLowerCase(),
      },
    }
    expect(f.calls[0]?.request).toEqual(access)
    expect(f.calls[0]?.input).toEqual({ any: 'request' })
    expect(f.calls[2]?.request).toEqual(access)
    expect(f.calls[2]?.input).toEqual({ any: 'request' })
  })

  test('sem vaga ou com outro perfil admitido, nada é reservado', async () => {
    const seatless = fixture({ admissionFails: true })
    let error: unknown = null
    try {
      await seatless.service.reserve(seatless.target, {})
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(SchoolSeatRequiredError)
    expect(seatless.calls.map((call) => call.op)).toEqual(['authorizeReserve', 'admission'])
    const other = fixture({ admitted: randomUUID() })
    error = null
    try {
      await other.service.reserve(other.target, {})
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
    expect(other.calls.map((call) => call.op)).toEqual(['authorizeReserve', 'admission'])
  })

  test('pedido torto ou bloco fora da licença: recusa antes da admissão, sem nenhuma escrita', async () => {
    const f = fixture()
    const effects: string[] = []
    const write = async (): Promise<never> => {
      effects.push('write')
      return { reservation: { ok: true, revision: 1, missingParts: [] }, intent: null } as never
    }
    const compose = (outside: boolean) =>
      new SchoolLessonCreationsService({
        creations: new NativeLessonCreationsService({
          access: {
            authorize: async (input) => {
              effects.push('authorize')
              if (outside) throw new LessonNotFoundError()
              const selection = (input as { selection: unknown }).selection
              return { selection, assertCurrent: () => 0 } as never
            },
          },
          creations: {
            list: write,
            get: write,
            usage: write,
            reserve: write,
            intent: write,
            confirm: write,
            remove: write,
          },
        }),
        admission: {
          prepare: async () => {
            effects.push('admission')
            return {
              profileId: f.actor.school.profileId,
              generationCreatedAt: '2026-12-05T12:00:00.123456Z',
              creationSource: 'canonical' as const,
            }
          },
        },
        schoolRequest: (school) => ({ forwarded: school }) as never,
      })
    const target = { ...f.target, blockId: f.blockId.toLowerCase() }
    const request = {
      operationId: randomUUID(),
      tool: 'lesson-molda',
      blockId: target.blockId,
      baseRevision: 0,
      name: 'Meu modelo',
      kind: 'scene',
      itemUpdatedAt: '2026-12-05T12:30:00.000Z',
      bytes: 64,
      formatVersion: 2,
      maxReadFormatVersion: null,
      thumb: null,
      contentFingerprint: `v1:${'a'.repeat(64)}`,
      gzipSha256: 'c'.repeat(64),
      encoding: { kind: 'molda_document' },
      parts: [],
      limits: {
        maxItemBytes: CREATION_LIMITS.maxItemBytes,
        maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
        maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
      },
    }
    const refused = async (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )

    for (const malformed of [{}, { ...request, gzipSha256: 'nope' }, { ...request, name: ' x ' }]) {
      effects.length = 0
      expect(await refused(compose(false).reserve(target, malformed))).not.toBeNull()
      expect(effects).toEqual([])
    }
    effects.length = 0
    expect(await refused(compose(true).reserve(target, request))).toBeInstanceOf(
      LessonNotFoundError,
    )
    expect(effects).toEqual(['authorize'])
    effects.length = 0
    expect(await refused(compose(false).reserve(target, request))).toBeNull()
    expect(effects).toEqual(['authorize', 'admission', 'authorize', 'write'])
  })

  test('leitura, baixar, intenção, confirmar e apagar nunca admitem o perfil', async () => {
    const f = fixture()
    const read = await f.service.read(f.target)
    const download = await f.service.download(f.target)
    await f.service.intent(f.target, randomUUID())
    const confirmed = await f.service.confirm(f.target, { proof: true })
    await f.service.remove(f.target, { baseRevision: 3, maxFormatVersion: 2 })
    expect(f.calls.map((call) => call.op)).toEqual([
      'get',
      'download',
      'intent',
      'confirm',
      'remove',
    ])
    expect(
      f.calls.map(
        (call) => (call.request as { selection: { operation: string } }).selection.operation,
      ),
    ).toEqual(['read_own', 'export_own', 'inspect_accepted', 'confirm_accepted', 'remove_own'])
    // Só o resumo público, nunca dono, conta ou chave na leitura.
    expect(read.item).not.toHaveProperty('storageRef')
    expect(read.item).not.toHaveProperty('userId')
    expect(read.item?.revision).toBe(3)
    expect(download).toEqual({
      item: expect.objectContaining({ revision: 3, itemId: f.record.itemId }),
      storageRef: 'subject-lesson-creations/v1/x',
      parts: [{ hash: 'b'.repeat(64), bytes: 9, rev: 2 }],
      source: { identity: f.identity, generationCreatedAt: '2026-12-05T12:00:00.123456Z' },
    })
    expect(download.item).not.toHaveProperty('accountId')
    // O efeito de retirada fica no Members (o BFF não apaga nada).
    expect(confirmed).toEqual({ result: committed, intent: null })
  })

  test('revisão do C2b: a leitura diz que o desenho da aula está selado só pelo objeto guardado', async () => {
    const f = fixture()
    const identity = {
        ...f.identity,
        provenance: { ...f.identity.provenance, registrationId: randomUUID() },
      },
      generationCreatedAt = '2026-12-05T12:00:00.123456Z',
      blockId = randomUUID()
    const sealedKey = (revision: number) =>
      canonicalLessonCreationObjectKey(
        identity as never,
        generationCreatedAt,
        creationStorageKey(f.actor.school.profileId, 'lesson-pinta', blockId, revision, 'kids'),
      )
    const read = async (record: Record<string, unknown>) =>
      new SchoolLessonCreationsService({
        creations: {
          get: async () =>
            ({
              result: { ...f.record, ...record },
              privateAuthority: () => ({ identity, generationCreatedAt }),
            }) as never,
        } as never,
        admission: { prepare: async () => ({}) as never },
        schoolRequest: () => ({}) as never,
      }).read({ ...f.target, tool: 'lesson-pinta', blockId })
    const pinta = {
      tool: 'lesson-pinta',
      itemId: blockId,
      formatVersion: 8,
      revision: 3,
      parts: [],
      storageRef: sealedKey(3),
    }
    expect((await read(pinta)).pintaLessonStorage).toBe(PINTA_LESSON_STORAGE_PROTOCOL)
    // Outra revisão, outro formato, com partes ou sem o objeto definitivo: o servidor não diz.
    for (const other of [
      { storageRef: sealedKey(2) },
      { formatVersion: 7 },
      { parts: [{ hash: 'b'.repeat(64), bytes: 9, rev: 2 }] },
      { storageRef: sealedKey(3).replace('/3.json.gz', '/3.upload.gz') },
    ])
      expect(await read({ ...pinta, ...other })).not.toHaveProperty('pintaLessonStorage')
    // O Molda nunca leva a marca do Pinta.
    expect(await f.service.read(f.target)).not.toHaveProperty('pintaLessonStorage')
  })

  test('o alvo só aceita o ator do crachá e a aula de origem', async () => {
    const f = fixture()
    const attempts = [
      {
        ...f.target,
        actor: {
          kind: 'learner_profile',
          actor: { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() },
          sessionExpiresAt: f.actor.sessionExpiresAt,
        },
      },
      { ...f.target, lessonId: undefined },
      { ...f.target, tool: 'studio' },
    ]
    for (const target of attempts) {
      let error: unknown = null
      try {
        await f.service.read(target as never)
      } catch (caught) {
        error = caught
      }
      expect(error).not.toBeNull()
    }
    expect(f.calls).toEqual([])
  })
})
