import { expect, mock, test } from 'bun:test'
import { createCreationsCloud } from '../../packages/member-shell/src/lib/creations-cloud'
import { createMemorySyncedMarks } from '../../packages/member-shell/src/lib/creations-sync'
import { createLessonDraftCloud } from '../../packages/member-shell/src/lib/lesson-draft-transport'
import { decodePintaLessonSeed } from '../../packages/member-shell/src/lib/pinta-lesson-document'

mock.module('server-only', () => ({}))
const { createCt03CloudFixture: fixture } = await import('./ct03-cloud-fixture')

test('nuvem real da aula confirma selo e reabre regiões/regras/peças sem armazenamento local', async () => {
  const f = await fixture(),
    marks = createMemorySyncedMarks()
  const first = createLessonDraftCloud({
    viewerId: f.user.id,
    audience: 'kids',
    fetch: f.request,
    marks: { pinta: marks },
  })
  const second = createLessonDraftCloud({
    viewerId: f.user.id,
    audience: 'kids',
    fetch: f.request,
    marks: { pinta: createMemorySyncedMarks() },
  })
  try {
    first.pinta.enqueue(f.env.blockId, async () => f.upload)
    await first.pinta.confirm(f.env.blockId, 15_000)
    expect(first.pinta.getState(f.env.blockId).status).toBe('saved')
    expect(marks.revision(f.env.blockId)).toBe(1)
    const row = await f.env.creations.get(f.user.id, 'lesson-pinta', f.env.blockId)
    expect(row?.storageRef).toEndWith('/1.pinta-lesson.json.gz')
    const remote = await second.pinta.peek(f.env.blockId)
    if (!remote) throw Error('Missing cloud drawing')
    expect(remote.pintaLessonStorage).toBe('pinta-lesson-sealed-v1')
    const decoded = await decodePintaLessonSeed(await remote.load())
    expect(decoded.root).toEqual(f.root)
    expect(decoded.assets.find((item) => item.id === f.sheet.id)).toEqual(f.sheet)
    expect(f.requests.filter((r) => r.path.endsWith('/lesson-seal-commit'))).toHaveLength(1)
  } finally {
    await first.dispose()
    await second.dispose()
    f.close()
  }
}, 20_000)

test('serviço antigo sem capacidade selada não recebe PUT nem confirmação', async () => {
  const f = await fixture()
  f.setStripProtocol(true)
  const cloud = createCreationsCloud({
    tool: 'lesson-pinta',
    viewerId: f.user.id,
    audience: 'kids',
    maxFormatVersion: 8,
    fetch: f.request,
  })
  try {
    await expect(cloud.upload(f.meta, f.file.json)).rejects.toMatchObject({
      code: 'CLOUD_FORMAT_UNSUPPORTED',
    })
    expect(f.requests.filter((r) => r.method === 'PUT')).toEqual([])
    expect((await f.env.creations.get(f.user.id, 'lesson-pinta', f.env.blockId))?.revision).toBe(0)
  } finally {
    cloud.dispose()
    f.close()
  }
})

test('recibo incompatível não é anunciado como salvo e conserva a cópia aceita', async () => {
  const f = await fixture(),
    cloud = createCreationsCloud({
      tool: 'lesson-pinta',
      viewerId: f.user.id,
      audience: 'kids',
      maxFormatVersion: 8,
      fetch: f.request,
    })
  f.setInvalidReceipt(true)
  try {
    await expect(cloud.upload(f.meta, f.file.json)).rejects.toMatchObject({
      code: 'PINTA_LESSON_RECEIPT_INVALID',
    })
    const row = await f.env.creations.get(f.user.id, 'lesson-pinta', f.env.blockId)
    expect(row?.revision).toBe(1)
    expect(row?.storageRef && f.files.has(row.storageRef)).toBe(true)
  } finally {
    cloud.dispose()
    f.close()
  }
})

test('reserva de outra aba durante o selo preserva a recusa 409 e permite nova revisão', async () => {
  const f = await fixture(),
    marks = createMemorySyncedMarks()
  f.reserveAnother()
  const cloud = createLessonDraftCloud({
    viewerId: f.user.id,
    audience: 'kids',
    fetch: f.request,
    marks: { pinta: marks },
  })
  try {
    cloud.pinta.enqueue(f.env.blockId, async () => f.upload)
    await cloud.pinta.confirm(f.env.blockId, 15_000)
    expect(marks.revision(f.env.blockId)).toBe(3)
    expect(cloud.pinta.getState(f.env.blockId).status).toBe('saved')
    expect((await f.env.creations.get(f.user.id, 'lesson-pinta', f.env.blockId))?.revision).toBe(3)
  } finally {
    await cloud.dispose()
    f.close()
  }
}, 20_000)
