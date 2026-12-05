import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SchoolLessonCreationsService } from '../../src/application/school-access/school-lesson-creations.service'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { SchoolSeatRequiredError } from '../../src/domain/school-access/school-access.errors'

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
    identity = {
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: null,
      provenance: { kind: 'institution', institutionId: actor.school.institutionId },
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
      get: record$('get', record),
      download: record$('download', record),
      reserve: record$('reserve', { reservation: { ok: true }, intent: null }),
      intent: record$('intent', { state: 'expired', operationId: 'x' }),
      confirm: record$('confirm', { result: { ok: true }, intent: null, retirement: {} }),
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
  test('reserva: admissão explícita antes da escrita, pedido próprio e ids normalizados', async () => {
    const f = fixture()
    await f.service.reserve(f.target, { any: 'request' })
    expect(f.calls.map((call) => call.op)).toEqual(['admission', 'reserve'])
    expect(f.calls[0]?.request).toEqual({ forwarded: f.actor })
    expect(f.calls[1]?.request).toEqual({
      purpose: 'lesson_creation_access_v1',
      actor: f.actor,
      selection: {
        operation: 'reserve',
        tool: 'lesson-molda',
        blockId: f.blockId.toLowerCase(),
        lessonId: f.lessonId.toLowerCase(),
      },
    })
    expect(f.calls[1]?.input).toEqual({ any: 'request' })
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
    expect(seatless.calls.map((call) => call.op)).toEqual(['admission'])
    const other = fixture({ admitted: randomUUID() })
    error = null
    try {
      await other.service.reserve(other.target, {})
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
    expect(other.calls.map((call) => call.op)).toEqual(['admission'])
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
    expect(confirmed).toEqual({ result: { ok: true }, intent: null })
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
