import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { pensaContentFingerprint } from '@sistemazero/core/creations/pensa-content-fingerprint'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { buildApp, grantLifetime, lessonBlockRevisionForTest, seedSampleCourse } from '../helpers'

const USER = '33333333-3333-4333-8333-333333333333'
const headers = { 'x-auth-user-id': USER, 'content-type': 'application/json' }
function scenario(purpose: 'submission' | 'experiment' = 'submission') {
  const env = buildApp()
  const { slug, lessonIds } = seedSampleCourse(env.courses)
  grantLifetime(env.entitlements, { userId: USER, courseRef: slug })
  const lessonId = lessonIds[0]!
  const blockId = randomUUID()
  env.courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'pensa',
    sortOrder: 30,
    contentRevision: randomUUID().replaceAll('-', ''),
    content: { kind: 'pensa', initialBoard: null, purpose },
  })
  const url = `http://localhost/members/lessons/${lessonId}/blocks/${blockId}/pensa-submission`
  return { ...env, lessonId, blockId, url, slug }
}
const board = { ...emptyPensaBoard(), title: 'Ideias da aula' }
async function send(s: ReturnType<typeof scenario>, override: Record<string, unknown> = {}) {
  return s.app.handle(
    new Request(s.url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        operationId: randomUUID(),
        revision: await lessonBlockRevisionForTest(s.app, s.blockId),
        board,
        ...override,
      }),
    }),
  )
}
describe('Pensa na aula — contrato HTTP real', () => {
  test('primeira entrada vazia, envio, recuperação e fingerprint calculado no servidor, sem licença livre', async () => {
    const s = scenario()
    const first = await s.app.handle(new Request(s.url, { headers }))
    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({ board: null })
    const sent = await send(s)
    expect(sent.status).toBe(200)
    const back = await s.app.handle(new Request(s.url, { headers }))
    expect(back.status).toBe(200)
    expect(await back.json()).toEqual({ board })
    const lesson = await s.app.handle(
      new Request(`http://localhost/members/courses/${s.slug}/lessons/${s.lessonId}`, { headers }),
    )
    const body = await lesson.json()
    expect(body.blocks.find((b: { id: string }) => b.id === s.blockId).pensaState).toMatchObject({
      submitted: true,
      contentFingerprint: await pensaContentFingerprint(board),
    })
  })
  test('a mesma operação confirma o mesmo efeito', async () => {
    const s = scenario()
    const operationId = randomUUID()
    const one = await send(s, { operationId })
    const two = await send(s, { operationId })
    expect(one.status).toBe(200)
    expect(two.status).toBe(200)
    expect(await two.json()).toEqual(await one.json())
  })
  test('não aceita documento inválido, outra geração, grafo órfão ou impressão divergente', async () => {
    const s = scenario()
    for (const bad of [
      {},
      { ...board, version: 2 },
      { ...board, links: [{ id: randomUUID(), from: randomUUID(), to: randomUUID(), label: '' }] },
    ])
      expect((await send(s, { board: bad })).status).toBe(400)
    expect((await send(s, { fingerprint: `v1:${'a'.repeat(64)}` })).status).toBe(400)
    expect(await (await s.app.handle(new Request(s.url, { headers }))).json()).toEqual({
      board: null,
    })
  })
  test('experimento não recebe envio', async () => {
    const s = scenario('experiment')
    const response = await send(s)
    expect(response.status).toBe(404)
    expect((await response.json()).error.code).toBe('PENSA_BLOCK_NOT_FOUND')
  })
  test('sem nonce ou revisão não entrega; revisão antiga não entrega', async () => {
    const s = scenario()
    expect(
      (
        await s.app.handle(
          new Request(s.url, { method: 'POST', headers, body: JSON.stringify({ board }) }),
        )
      ).status,
    ).toBe(400)
    expect((await send(s, { revision: '0'.repeat(32) })).status).toBe(409)
  })
  test('a conta vizinha não recupera o quadro nem entrega no lugar do aluno', async () => {
    const s = scenario()
    expect((await send(s)).status).toBe(200)
    const foreign = { ...headers, 'x-auth-user-id': randomUUID() }
    expect((await s.app.handle(new Request(s.url, { headers: foreign }))).status).toBe(403)
  })
  test('o quadro obrigatório bloqueia conclusão até o envio confirmado', async () => {
    const s = scenario()
    const response = await s.app.handle(
      new Request(`http://localhost/members/lessons/${s.lessonId}/complete`, {
        method: 'POST',
        headers,
      }),
    )
    expect(response.status).toBe(409)
    expect((await response.json()).error.code).toBe('PENSA_GATE_NOT_SUBMITTED')
    expect((await send(s)).status).toBe(200)
    expect(
      (
        await s.app.handle(
          new Request(`http://localhost/members/lessons/${s.lessonId}/complete`, {
            method: 'POST',
            headers,
          }),
        )
      ).status,
    ).toBe(200)
  })
})
