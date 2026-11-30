import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  type PintaLessonModel,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { createLessonAsset } from '@sistemazero/pinta/assets'
import {
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { PintaLessonModelSourceService } from '../../src/application/learning/pinta-lesson-model-source.service'
import { parsePublishedLessonBlock } from '../../src/interfaces/http/lesson-draft.dtos'
import { changeDraft, draftRequest, readDraft } from '../draft-authoring-helpers'
import { galleryLesson } from '../fakes/gallery-lesson'

async function fixture() {
  const asset = createLessonAsset('vector-background', 32, 'Modelo da aula')
  const file = await writePintaLessonDocument(asset, [asset])
  if (!file.ok) throw Error(file.reason)
  const fingerprint = await pintaLessonDocumentFingerprint(file.document)
  if (!fingerprint) throw Error('Missing fingerprint')
  const gzip = gzipSync(file.json),
    sha256 = createHash('sha256').update(gzip).digest('hex')
  const model: PintaLessonModel = {
    kind: 'pinta-lesson-model',
    version: 1,
    formatVersion: 8,
    sha256,
    bytes: gzip.length,
    contentFingerprint: fingerprint,
    root: {
      id: file.document.root.id,
      name: file.document.root.name,
      kind: file.document.root.kind,
    },
    storageRef: 'r2priv:' + pintaLessonModelKey(sha256),
  }
  const requests: string[] = []
  let bytes = gzip,
    gate: (() => Promise<void>) | undefined
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      requests.push(new URL(request.url).pathname)
      await gate?.()
      return new Response(Uint8Array.from(bytes), {
        headers: { 'content-type': 'application/gzip', 'content-length': String(bytes.length) },
      })
    },
  })
  const base = new URL('private/', server.url).href
  const env = galleryLesson('pinta', {
    pintaLessonModelSource: new PintaLessonModelSourceService({
      storageBaseURL: base,
      allowLoopbackHttp: true,
    }),
  })
  const block = env.courses.blocks.find((b) => b.id === env.blockId)
  if (!block) throw Error('Missing fixture block')
  block.content = { kind: 'pinta', initialAsset: null, allowTools: ['pencil'] }
  const initial = await readDraft(env.app, env.lessonId)
  const command = {
    expectedRevision: initial.revision,
    operationId: randomUUID(),
    change: { type: 'pinta-model' as const, blockId: env.blockId, model },
    modelSourceURL: new URL(pintaLessonModelKey(sha256), base).href + '?signature=private-test',
  }
  const send = (body: unknown = command, headers: Record<string, string> = {}) =>
    draftRequest(env.app, env.lessonId, '', 'PATCH', body, headers)
  return {
    ...env,
    model,
    command,
    initial,
    requests,
    send,
    close() {
      server.stop(true)
    },
    tamper() {
      bytes = gzipSync(file.json + ' ')
    },
    setGate(value: () => Promise<void>) {
      gate = value
    },
  }
}

test('PATCH real confere gzip privado e salva apenas referência imutável; controles mantêm o modelo completo', async () => {
  const f = await fixture()
  try {
    const response = await f.send()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const accepted = await readDraft(f.app, f.lessonId)
    expect(accepted.document.blocks[0]?.content.initialAsset).toEqual(f.model)
    expect(JSON.stringify(accepted.document)).not.toContain('signature=')
    expect(f.requests).toHaveLength(1)
    const block = accepted.document.blocks[0]
    if (!block) throw Error('Missing accepted block')
    const controls = await changeDraft(f.app, f.lessonId, {
      type: 'block',
      block: { ...block, content: { ...block.content, allowTools: ['fill'] } },
    })
    expect(controls.status).toBe(200)
    expect((await readDraft(f.app, f.lessonId)).document.blocks[0]?.content).toEqual({
      ...block.content,
      allowTools: ['fill'],
    })
    expect(canonicalJson(parsePublishedLessonBlock(block.content))).toBe(
      canonicalJson(block.content),
    )
  } finally {
    f.close()
  }
})

test('aluno, sessão ausente e equipe inativa não leem arquivo nem alteram a revisão', async () => {
  const f = await fixture()
  try {
    for (const [headers, status] of [
      [{ 'x-auth-user-role': 'customer' }, 403],
      [{ 'x-auth-user-role': '' }, 401],
      [{ 'x-auth-user-status': 'inactive' }, 403],
    ] as const)
      expect((await f.send(f.command, headers)).status).toBe(status)
    expect(f.requests).toEqual([])
    expect((await readDraft(f.app, f.lessonId)).revision).toBe(f.initial.revision)
  } finally {
    f.close()
  }
})

test('referência pessoal, futura, alvo ausente e URL de outra origem são recusados antes do HTTP', async () => {
  const f = await fixture()
  try {
    for (const body of [
      {
        ...f.command,
        change: {
          ...f.command.change,
          model: { ...f.model, storageRef: 'r2priv:creations/private.gz' },
        },
      },
      { ...f.command, change: { ...f.command.change, model: { ...f.model, version: 2 } } },
      { ...f.command, change: { ...f.command.change, blockId: randomUUID() } },
      { ...f.command, modelSourceURL: 'https://external.invalid/file.gz' },
    ])
      expect((await f.send(body)).status).toBe(400)
    expect(f.requests).toEqual([])
    expect((await readDraft(f.app, f.lessonId)).revision).toBe(f.initial.revision)
  } finally {
    f.close()
  }
})

test('PATCH comum não admite uma referência nova sem conferência e arquivo adulterado não entra no rascunho', async () => {
  const f = await fixture()
  try {
    const block = f.initial.document.blocks[0]
    if (!block) throw Error('Missing fixture block')
    expect(
      (
        await changeDraft(f.app, f.lessonId, {
          type: 'block',
          block: { ...block, content: { ...block.content, initialAsset: f.model } },
        })
      ).status,
    ).toBe(400)
    expect(f.requests).toEqual([])
    f.tamper()
    expect((await f.send()).status).toBe(503)
    expect((await readDraft(f.app, f.lessonId)).revision).toBe(f.initial.revision)
  } finally {
    f.close()
  }
})

test('edição de outra aba enquanto o modelo é lido conserva o CAS e os controles vencedores', async () => {
  const f = await fixture()
  let started: () => void = () => {},
    release: () => void = () => {}
  const entered = new Promise<void>((resolve) => {
      started = resolve
    }),
    gate = new Promise<void>((resolve) => {
      release = resolve
    })
  f.setGate(async () => {
    started()
    await gate
  })
  try {
    const pending = f.send()
    await entered
    const response = await changeDraft(f.app, f.lessonId, {
      type: 'metadata',
      title: 'Outra aba venceu',
      slug: 'outra-aba',
      estimatedMinutes: null,
    })
    expect(response.status).toBe(200)
    const winner = await readDraft(f.app, f.lessonId)
    release()
    expect((await pending).status).toBe(409)
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(winner.document)
    expect((await readDraft(f.app, f.lessonId)).revision).toBe(winner.revision)
  } finally {
    release()
    f.close()
  }
})

test('cancelar a leitura do modelo interrompe o vínculo e mantém a revisão anterior', async () => {
  const f = await fixture(),
    controller = new AbortController()
  let started: () => void = () => {},
    release: () => void = () => {}
  const entered = new Promise<void>((resolve) => {
      started = resolve
    }),
    gate = new Promise<void>((resolve) => {
      release = resolve
    })
  f.setGate(async () => {
    started()
    await gate
  })
  try {
    const pending = f.app.handle(
      new Request('http://localhost/members/admin/lessons/' + f.lessonId + '/draft', {
        method: 'PATCH',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'x-auth-user-id': randomUUID(),
          'x-auth-user-role': 'admin',
          'x-auth-user-status': 'active',
        },
        body: JSON.stringify(f.command),
      }),
    )
    await entered
    controller.abort()
    expect((await pending).status).toBe(499)
    expect((await readDraft(f.app, f.lessonId)).revision).toBe(f.initial.revision)
  } finally {
    release()
    f.close()
  }
})

test('leitura do aluno escolhe o modelo do bloco autorizado e relê acesso mesmo após uma leitura permitida', async () => {
  const f = await fixture()
  try {
    expect((await f.send()).status).toBe(200)
    const block = f.courses.blocks.find((item) => item.id === f.blockId)
    if (!block) throw Error('Missing published fixture')
    block.content = { kind: 'pinta', initialAsset: f.model }
    const path = '/lessons/' + f.lessonId + '/blocks/' + f.blockId + '/pinta-model'
    const read = await f.request(path)
    expect(read.status).toBe(200)
    expect(await read.json()).toEqual({ model: f.model })
    expect(read.headers.get('cache-control')).toBe('private, no-store')
    const denied = await f.app.handle(
      new Request('http://localhost/members' + path, {
        headers: { 'x-auth-user-id': randomUUID(), 'x-auth-account-id': randomUUID() },
      }),
    )
    expect(denied.status).toBe(403)
    expect(
      (await f.request('/lessons/' + randomUUID() + '/blocks/' + f.blockId + '/pinta-model'))
        .status,
    ).toBe(404)
    const lesson = f.courses.lessons.find((item) => item.id === f.lessonId)
    if (!lesson) throw Error('Missing lesson fixture')
    lesson.isPublished = false
    expect((await f.request(path)).status).toBe(404)
    expect(f.requests).toHaveLength(1) // Only authoring verification read private bytes; student metadata never selects a browser key.
  } finally {
    f.close()
  }
})

test('página antiga não cria novo seed parcial pelo PATCH nem muda o CAS; autoria completa ainda funciona', async () => {
  const f = await fixture()
  try {
    const block = f.initial.document.blocks[0]
    if (!block) throw Error('Missing fixture block')
    const response = await changeDraft(f.app, f.lessonId, {
      type: 'block',
      block: {
        ...block,
        content: {
          ...block.content,
          initialAsset: createLessonAsset('vector-background', 16, 'parcial'),
        },
      },
    })
    expect(response.status).toBe(400)
    expect(await response.text()).toContain('guardar o desenho completo')
    expect((await readDraft(f.app, f.lessonId)).document).toEqual(f.initial.document)
    expect((await readDraft(f.app, f.lessonId)).revision).toBe(f.initial.revision)
    expect(f.requests).toEqual([])
    expect((await f.send()).status).toBe(200)
    expect((await readDraft(f.app, f.lessonId)).document.blocks[0]?.content.initialAsset).toEqual(
      f.model,
    )
  } finally {
    f.close()
  }
})
