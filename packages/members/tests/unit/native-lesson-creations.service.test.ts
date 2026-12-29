/** Protocol doubles for persistence/source; does not claim SQL, Auth or bytes verification. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { NativeLessonCreationsService } from '../../src/application/creations/native-lesson-creations.service'
import type { AuthorizedLessonCreationContext } from '../../src/domain/creations/lesson-creation-context'
import {
  buildLessonCreationTicket,
  lessonCreationHash,
} from '../../src/domain/creations/lesson-creation-protocol'
import type { LearningLessonCreationsRepository } from '../../src/domain/ports/learning-lesson-creations-repository.port'
import { lessonCreationProtocolFixture } from '../support/lesson-creation-protocol-fixture'

const unexpected = async (): Promise<never> => {
  throw Error('Unexpected port')
}
const absent: LearningLessonCreationsRepository = {
  list: unexpected,
  get: unexpected,
  usage: unexpected,
  reserve: unexpected,
  intent: unexpected,
  confirm: unexpected,
  remove: unexpected,
}
const errorOf = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

test('reserva captura comando/seleção antes de await e mantém contexto privado, sem fonte FREE', async () => {
  const f = lessonCreationProtocolFixture(),
    pending = Promise.withResolvers<AuthorizedLessonCreationContext>(),
    request = structuredClone(f.accessRequest),
    command = structuredClone(f.request),
    ticket = buildLessonCreationTicket(f.origin(), 1, [], [], f.clock())
  let receivedName = '',
    receivedBlock = '',
    effects = 0
  const service = new NativeLessonCreationsService({
      access: {
        authorize: async (input) => {
          expect(input).toEqual(f.accessRequest)
          return pending.promise
        },
      },
      creations: {
        ...absent,
        reserve: async (context, input) => {
          effects++
          receivedName = input.name
          receivedBlock = input.blockId
          expect(context).toBe(f.context)
          return {
            reservation: { ok: true, revision: 1, missingParts: [] },
            intent: { state: 'pending', ticket, ticketHash: lessonCreationHash(ticket) },
          }
        },
      },
    }),
    work = service.reserve(request, command)
  command.name = 'Outro arquivo'
  Object.assign(request.selection, { blockId: randomUUID() })
  pending.resolve(f.context)
  const result = await work
  expect(effects).toBe(1)
  expect(receivedName).toBe(f.request.name)
  expect(receivedBlock).toBe(f.request.blockId)
  expect(JSON.stringify(result)).toBe('{}')
  expect(result.privateAuthority()).toBe(f.context)
  f.time(f.start + 2000)
  expect(() => result.privateAuthority()).toThrow()
})
test('fonte recusada/expirada ou seleção divergente não alcança persistência', async () => {
  const f = lessonCreationProtocolFixture()
  let effects = 0
  const creations = {
    ...absent,
    reserve: async () => {
      effects++
      return { reservation: { ok: true as const, revision: 1, missingParts: [] }, intent: null }
    },
  }
  const denied = new NativeLessonCreationsService({ access: { authorize: unexpected }, creations })
  expect(await errorOf(denied.reserve(f.accessRequest, f.request))).toBeInstanceOf(Error)
  const mismatch = new NativeLessonCreationsService({
      access: { authorize: async () => f.context },
      creations,
    }),
    request = structuredClone(f.accessRequest)
  Object.assign(request.selection, { blockId: randomUUID() })
  expect(await errorOf(mismatch.reserve(request, f.request))).toBeInstanceOf(Error)
  f.time(f.start + 2000)
  expect(await errorOf(mismatch.reserve(f.accessRequest, f.request))).toBeInstanceOf(Error)
  expect(effects).toBe(0)
})
test('confirmar/consultar aceite/remover não substitui a finalidade nem a reserva curricular', async () => {
  const f = lessonCreationProtocolFixture(),
    service = new NativeLessonCreationsService({
      access: { authorize: unexpected },
      creations: absent,
    })
  expect(
    await errorOf(service.intent(f.accessRequest, { operationId: f.request.operationId })),
  ).toBeInstanceOf(Error)
  expect(
    await errorOf(service.remove(f.accessRequest, { baseRevision: 0, maxFormatVersion: 8 })),
  ).toBeInstanceOf(Error)
  expect(
    await errorOf(
      service.confirm(f.accessRequest, {
        operationId: f.request.operationId,
        ticketHash: 'a'.repeat(64),
        gzipSha256: f.request.gzipSha256,
        jsonSha256: 'b'.repeat(64),
        manifestBytes: f.request.bytes,
        verifiedFormatVersion: 8,
        parts: [],
      }),
    ),
  ).toBeInstanceOf(Error)
})
