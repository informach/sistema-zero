import { describe, expect, test } from 'bun:test'
import { buildApp } from '../helpers'

/**
 * Quem apresenta o curso (16/12/2026, Mesa da família, lote 4, migration 0336): nome até 80 e
 * foto pela mesma régua da capa (endereço http(s) até 2000). PATCH sem o campo preserva; `null`
 * (ou texto vazio) apaga.
 */
type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()

const get = (app: App, path: string) => app.handle(new Request(`http://localhost${path}`))
const send = (app: App, path: string, method: string, body: unknown) =>
  app.handle(
    new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const PHOTO = 'https://media.sistemazero.com.br/admin/courses/helena.webp'
const COURSE = {
  slug: 'curso-com-apresentadora',
  title: 'Curso',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  status: 'draft',
  audience: 'adult',
}

async function patchCourse(app: App, id: string, body: Record<string, unknown>) {
  const current = await readJson(await get(app, `/members/admin/courses/${id}`))
  return send(app, `/members/admin/courses/${id}`, 'PATCH', {
    ...COURSE,
    ...body,
    version: current.version,
  })
}

describe('Quem apresenta o curso', () => {
  test('sem o campo, o curso nasce sem quem apresenta', async () => {
    const { app } = buildApp()
    const created = await readJson(await send(app, '/members/admin/courses', 'POST', COURSE))
    expect([created.presenterName, created.presenterPhotoUrl]).toEqual([null, null])
  })

  test('grava, lê, preserva no PATCH sem o campo e apaga com null', async () => {
    const { app } = buildApp()
    const created = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        presenterName: '  Helena   Martins ',
        presenterPhotoUrl: PHOTO,
      }),
    )
    expect([created.presenterName, created.presenterPhotoUrl]).toEqual(['Helena Martins', PHOTO])

    const read = await readJson(await get(app, `/members/admin/courses/${created.id}`))
    expect([read.presenterName, read.presenterPhotoUrl]).toEqual(['Helena Martins', PHOTO])

    const kept = await readJson(await patchCourse(app, created.id, { title: 'Outro nome' }))
    expect([kept.presenterName, kept.presenterPhotoUrl]).toEqual(['Helena Martins', PHOTO])

    const renamed = await readJson(await patchCourse(app, created.id, { presenterName: 'Ana' }))
    expect([renamed.presenterName, renamed.presenterPhotoUrl]).toEqual(['Ana', PHOTO])

    const cleared = await readJson(
      await patchCourse(app, created.id, { presenterName: '   ', presenterPhotoUrl: null }),
    )
    expect([cleared.presenterName, cleared.presenterPhotoUrl]).toEqual([null, null])
  })

  test('recusa nome com mais de 80 caracteres e foto que não é endereço http(s)', async () => {
    const { app } = buildApp()
    const longName = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      presenterName: 'a'.repeat(81),
    })
    expect(longName.status).toBe(400)
    const badPhoto = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      presenterPhotoUrl: 'javascript:alert(1)',
    })
    expect(badPhoto.status).toBe(400)
    const ok = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      presenterName: 'a'.repeat(80),
    })
    expect(ok.status).toBe(201)
  })

  test('o clone leva quem apresenta junto', async () => {
    const { app } = buildApp()
    const created = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        presenterName: 'Helena',
        presenterPhotoUrl: PHOTO,
      }),
    )
    const res = await send(app, `/members/admin/courses/${created.id}/clone`, 'POST', {
      audience: 'kids',
    })
    expect(res.status).toBe(201)
    const clone = await readJson(res)
    expect([clone.presenterName, clone.presenterPhotoUrl]).toEqual(['Helena', PHOTO])
  })
})
