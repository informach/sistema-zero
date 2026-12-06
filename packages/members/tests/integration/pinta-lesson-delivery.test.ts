import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import type { PintaLessonDeliveryPlan } from '@sistemazero/core/learning'
import { isPintaLessonDelivery } from '@sistemazero/core/learning'
import { pintaAssetToWire } from '@sistemazero/pinta/assets'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { automapFixture } from '../../../pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../../pinta/src/tiles/regionMap'
import { PintaLessonDeliveryService } from '../../src/application/learning/pinta-lesson-delivery.service'
import { PintaLessonSourceService } from '../../src/application/learning/pinta-lesson-source.service'
import { CREATION_LIMITS } from '../../src/domain/creations/creation'
import { galleryLesson } from '../fakes/gallery-lesson'
import { parentGalleryLesson } from '../fakes/parent-gallery-lesson'

async function fixture(parents = false) {
  let reader: PintaLessonSourceService | undefined
  const env = (parents ? parentGalleryLesson : galleryLesson)('pinta', {
    pintaLessonSource: {
      load: (...args) => {
        if (!reader) throw Error('Reader not initialized')
        return reader.load(...args)
      },
    },
  })
  const block = env.courses.blocks.find((b) => b.id === env.blockId)!
  block.content = { kind: 'pinta', initialAsset: null }
  const { map, sheet, book } = await automapFixture()
  const regions = prepareMapRegions(map)
  if (!regions.ok) throw Error(regions.reason)
  const encoded = await writePintaLessonDocument({ ...regions.map, schema: 9, automapping: book }, [
    sheet,
  ])
  if (!encoded.ok) throw Error(encoded.reason)
  const decoded = await readPintaLessonDocument(encoded.json)
  if (!decoded.ok) throw Error(decoded.reason)
  const contentFingerprint = await pintaLessonDocumentFingerprint(decoded)
  if (!contentFingerprint) throw Error('Missing fingerprint')
  const objects = new Map<string, Uint8Array>(),
    requests: string[] = []
  let beforeRead: (() => void) | undefined
  const responseBytes = gzipSync(encoded.json)
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const key = decodeURIComponent(new URL(request.url).pathname).slice(1)
      requests.push(key)
      beforeRead?.()
      const bytes = objects.get(key)
      return bytes ? new Response(Uint8Array.from(bytes)) : new Response(null, { status: 404 })
    },
  })
  reader = new PintaLessonSourceService({
    storageBaseURL: server.url.href,
    allowLoopbackHttp: true,
  })
  const service = new PintaLessonDeliveryService(
    env.courses,
    env.checkAccess,
    env.progress,
    env.sectionProgression,
    env.creations,
    env.studioSubmissions,
    env.submitStudio,
    env.galleryCopies,
    new PintaLessonSourceService({ storageBaseURL: server.url.href, allowLoopbackHttp: true }),
  )
  const seed = async () => {
    const formatVersion = 8 as const
    const now = new Date()
    const reservation = await env.creations.reserveUpload({
      ...env.owner,
      tool: 'lesson-pinta',
      itemId: env.blockId,
      name: 'Meu cenário',
      kind: 'tilemap',
      bytes: responseBytes.byteLength,
      formatVersion,
      contentFingerprint,
      maxReadFormatVersion: 8,
      itemUpdatedAt: now,
      thumb: null,
      now,
      limits: CREATION_LIMITS,
    })
    if (!reservation.ok) throw Error(reservation.reason)
    const storageRef = pintaLessonDraftSealedKey(
      env.owner.userId,
      env.blockId,
      reservation.revision,
      env.owner.subjectKind === 'adult_account' ? 'adult' : 'kids',
    )
    objects.set(storageRef, responseBytes)
    const committed = await env.creations.commit({
      userId: env.owner.userId,
      tool: 'lesson-pinta',
      itemId: env.blockId,
      revision: reservation.revision,
      storageRef,
      now,
      limits: CREATION_LIMITS,
      pintaLessonProof: {
        ticket: {
          protocol: PINTA_LESSON_STORAGE_PROTOCOL,
          userId: env.owner.userId,
          accountId: env.owner.accountId,
          audience: env.owner.subjectKind === 'adult_account' ? 'adult' : 'kids',
          blockId: env.blockId,
          revision: reservation.revision,
          formatVersion,
          bytes: responseBytes.byteLength,
          name: 'Meu cenário',
          kind: 'tilemap',
          contentFingerprint,
        },
        sha256: createHash('sha256').update(responseBytes).digest('hex'),
      },
    })
    if (!committed.ok) throw Error('seed commit failed')
    return reservation.revision
  }
  const sourceRevision = await seed()
  const input = {
    requestId: randomUUID(),
    revision: env.revision,
    sourceRevision,
    message: 'Meu mundo',
    messageSpoken: true,
  }
  const prepare = () => service.prepare(env.owner, env.lessonId, env.blockId, input)
  const copy = async () => {
    const plan = await prepare()
    if (plan.completed) throw Error('unexpected completion')
    for (const item of plan.copies) objects.set(item.destination, objects.get(item.source)!)
    return {
      plan,
      location: {
        storageKey: plan.snapshot.source.storageKey,
        url: new URL(plan.snapshot.source.storageKey, server.url).href,
      },
    }
  }
  return {
    ...env,
    service,
    input,
    prepare,
    copy,
    seed,
    objects,
    requests,
    block,
    sheet,
    setBeforeRead(fn: () => void) {
      beforeRead = fn
    },

    close() {
      server.stop(true)
    },
  }
}

test('curso parental prepara cópia do desenho selado adulto sem consultar o namespace infantil', async () => {
  const f = await fixture(true)
  try {
    const plan = await f.prepare()
    if (plan.completed) throw new Error('Entrega não confirmada ainda.')
    expect(plan.copies).toHaveLength(1)
    expect(plan.copies[0]?.source).toBe(
      pintaLessonDraftSealedKey(f.owner.userId, f.blockId, f.input.sourceRevision, 'adult'),
    )
    expect(await f.studioSubmissions.getOne(f.owner.userId, f.blockId)).toBeNull()
    const prepared = await f.request(f.path + '/pinta-document-prepare', f.input)
    expect(prepared.status).toBe(200)
    const copied = await f.copy()
    const committed = await f.request(
      '/internal' + f.path + '/pinta-document-commit',
      {
        actor: f.deliveryActor,
        input: f.input,
        copyGeneration: copied.plan.copyGeneration,
        source: copied.location,
      },
      { 'x-consumer-id': 'member-shell' },
    )
    expect(committed.status).toBe(200)
    const retry = await f.request(f.path + '/pinta-document-prepare', f.input)
    expect(await retry.json()).toMatchObject({ completed: true })
    expect(
      (
        await f.request(f.path + '/pinta-document-prepare', f.input, {
          'x-auth-kids-context': 'student',
          'x-auth-user-id': f.sibling,
        })
      ).status,
    ).toBe(403)
  } finally {
    f.close()
  }
})

test('rota HTTP pública prepara; somente o BFF autenticado confirma a cópia privada inteira', async () => {
  const f = await fixture()
  try {
    const response = await f.request(f.path + '/pinta-document-prepare', f.input)
    expect(response.status).toBe(200)
    const plan = (await response.json()) as PintaLessonDeliveryPlan
    if (plan.completed) throw Error('unexpected completion')
    for (const copy of plan.copies) f.objects.set(copy.destination, f.objects.get(copy.source)!)
    const body = {
      actor: f.deliveryActor,
      input: f.input,
      copyGeneration: plan.copyGeneration,
      source: {
        storageKey: plan.snapshot.source.storageKey,
        url: new URL(plan.snapshot.source.storageKey, 'http://127.0.0.1/').href,
      },
    }
    const unsigned = await f.request('/internal' + f.path + '/pinta-document-commit', body)
    expect(unsigned.status).toBe(401)
    expect(f.requests).toEqual([])
    // Use the signed URL returned by the private copy, never one supplied by the pupil.
    const copied = await f.copy()
    body.copyGeneration = copied.plan.copyGeneration
    body.source = copied.location
    const committed = await f.request('/internal' + f.path + '/pinta-document-commit', body, {
      'x-consumer-id': 'member-shell',
    })
    expect(committed.status).toBe(200)
    expect((await f.studioSubmissions.getOne(f.owner.userId, f.blockId))?.project).toEqual(
      copied.plan.snapshot,
    )
  } finally {
    f.close()
  }
})

test('confere bytes nativos completos e guarda só a referência imutável; retry não depende do rascunho atual', async () => {
  const f = await fixture()
  try {
    const { plan, location } = await f.copy()
    expect(await f.studioSubmissions.getOne(f.owner.userId, f.blockId)).toBeNull()
    const receipt = await f.service.commit(f.owner, f.lessonId, f.blockId, f.input, location, {
      copyGeneration: plan.copyGeneration,
    })
    const saved = await f.studioSubmissions.getOne(f.owner.userId, f.blockId)
    expect(saved?.project).toEqual(plan.snapshot)
    expect(JSON.stringify(saved?.project).length).toBeLessThan(1024)
    const states = await f.studioSubmissions.summarizeByBlockIds(f.owner.userId, [f.blockId])
    expect(states.get(f.blockId)?.contentFingerprint).toMatch(/^v2:[a-f0-9]{64}$/)
    expect(saved?.messageSpoken).toBe(true)
    expect(f.teacherThreadsRepo.messages.map((message) => message.body)).toEqual(['Meu mundo'])
    const row = [...f.creations.rows.values()].find(
      (row) =>
        row.userId === f.owner.userId && row.tool === 'lesson-pinta' && row.itemId === f.blockId,
    )
    row!.revision++
    row!.deletedAt = new Date()
    const retry = await f.prepare()
    expect(retry).toEqual({ completed: true, result: receipt })
    expect(
      await f.service.commit(
        f.owner,
        f.lessonId,
        f.blockId,
        f.input,
        {},
        { copyGeneration: randomUUID() },
      ),
    ).toEqual(receipt)
    expect(f.requests).toHaveLength(1)
  } finally {
    f.close()
  }
})

test('duas gerações do mesmo pedido devolvem o recibo vencedor e não sobrescrevem a cópia', async () => {
  const f = await fixture()
  try {
    const a = await f.copy(),
      b = await f.copy()
    const results = await Promise.all(
      [a, b].map(({ plan, location }) =>
        f.service.commit(f.owner, f.lessonId, f.blockId, f.input, location, {
          copyGeneration: plan.copyGeneration,
        }),
      ),
    )
    expect(results[0]).toEqual(results[1])
    const saved = await f.studioSubmissions.getOne(f.owner.userId, f.blockId)
    expect(isPintaLessonDelivery(saved?.project)).toBe(true)
    expect(saved?.previousSubmittedAt).toBeNull()
    expect(f.teacherThreadsRepo.messages).toHaveLength(1)
  } finally {
    f.close()
  }
})

test('conta, perfil, público, revisão e formato exatos antes de reservar qualquer cópia', async () => {
  const f = await fixture()
  try {
    const row = [...f.creations.rows.values()].find(
      (row) =>
        row.userId === f.owner.userId && row.tool === 'lesson-pinta' && row.itemId === f.blockId,
    )
    if (!row) throw Error('missing draft')
    const original = structuredClone(row)
    for (const changes of [
      { accountId: randomUUID() },
      { userId: randomUUID() },
      { audience: 'adult' as const },
      { revision: row.revision + 1 },
      { formatVersion: 6 },
      { deletedAt: new Date() },
      { storageRef: null },
    ]) {
      Object.assign(row, original, changes)
      await expect(f.prepare()).rejects.toThrow()
      expect(f.galleryCopies.attempts.size).toBe(0)
    }
    Object.assign(row, original)
    await expect(
      f.service.prepare(
        { ...f.owner, userId: f.sibling, subjectKind: 'learner_profile' as const },
        f.lessonId,
        f.blockId,
        f.input,
      ),
    ).rejects.toThrow()
    await expect(
      f.service.prepare(f.owner, f.lessonId, f.blockId, { ...f.input, sourceRevision: 2 }),
    ).rejects.toThrow()
    await expect(
      f.service.prepare(f.owner, f.lessonId, f.blockId, { ...f.input, revision: 'changed' }),
    ).rejects.toThrow()
    expect(f.requests).toEqual([])
  } finally {
    f.close()
  }
})

test('referência pública forjada, bloco de galeria e conteúdo incompatível não criam entrega', async () => {
  const f = await fixture()
  try {
    const { plan } = await f.copy()
    await expect(
      f.submitStudio.execute(f.owner.userId, f.lessonId, f.blockId, plan.snapshot, {
        kind: 'pinta',
        accountId: f.owner.accountId,
      }),
    ).rejects.toThrow()
    await expect(
      f.service.prepare(f.owner, f.lessonId, f.blockId, {
        ...f.input,
        storageKey: 'forged',
      } as typeof f.input),
    ).rejects.toThrow()
    f.block.content = { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 1 } }
    await expect(f.prepare()).rejects.toThrow()
    expect(await f.studioSubmissions.getOne(f.owner.userId, f.blockId)).toBeNull()
    expect(f.teacherThreadsRepo.messages).toEqual([])
  } finally {
    f.close()
  }
})

test('revisão da origem ou bloco mudada durante a leitura não espelha recado nem grava entrega', async () => {
  for (const target of ['source', 'block']) {
    const f = await fixture()
    try {
      const { plan, location } = await f.copy()
      const row = [...f.creations.rows.values()].find(
        (row) =>
          row.userId === f.owner.userId && row.tool === 'lesson-pinta' && row.itemId === f.blockId,
      )
      f.setBeforeRead(() => {
        if (target === 'source') row!.revision++
        else f.block.contentRevision = 'changed'
      })
      await expect(
        f.service.commit(f.owner, f.lessonId, f.blockId, f.input, location, {
          copyGeneration: plan.copyGeneration,
        }),
      ).rejects.toThrow()
      expect(await f.studioSubmissions.getOne(f.owner.userId, f.blockId)).toBeNull()
      expect(f.teacherThreadsRepo.messages).toEqual([])
    } finally {
      f.close()
    }
  }
})

test('cópia ausente, cortada ou de outra geração não produz confirmação', async () => {
  for (const broken of ['missing', 'cut', 'other-generation']) {
    const f = await fixture()
    try {
      const { plan, location } = await f.copy()
      if (broken === 'missing') f.objects.delete(plan.snapshot.source.storageKey)
      if (broken === 'cut')
        f.objects.set(plan.snapshot.source.storageKey, gzipSync('{"format":"pinta-lesson"'))
      await expect(
        f.service.commit(f.owner, f.lessonId, f.blockId, f.input, location, {
          copyGeneration: broken === 'other-generation' ? randomUUID() : plan.copyGeneration,
        }),
      ).rejects.toThrow()
      expect(await f.studioSubmissions.getOne(f.owner.userId, f.blockId)).toBeNull()
      expect(f.teacherThreadsRepo.messages).toEqual([])
    } finally {
      f.close()
    }
  }
})

test('aba legada não trunca o rascunho novo e cancelamento impede leitura/entrega', async () => {
  const f = await fixture()
  try {
    await expect(
      f.submitStudio.execute(f.owner.userId, f.lessonId, f.blockId, pintaAssetToWire(f.sheet), {
        kind: 'pinta',
        accountId: f.owner.accountId,
      }),
    ).rejects.toThrow('Atualize a página')
    const { plan, location } = await f.copy(),
      controller = new AbortController()
    controller.abort(new Error('withdrawn'))
    await expect(
      f.service.commit(f.owner, f.lessonId, f.blockId, f.input, location, {
        copyGeneration: plan.copyGeneration,
        signal: controller.signal,
      }),
    ).rejects.toThrow('withdrawn')
    expect(f.requests).toEqual([])
    expect(await f.studioSubmissions.getOne(f.owner.userId, f.blockId)).toBeNull()
  } finally {
    f.close()
  }
})
