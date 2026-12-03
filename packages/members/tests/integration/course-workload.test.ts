import { describe, expect, test } from 'bun:test'
import { buildApp } from '../helpers'

/**
 * Carga horária do certificado (30/11/2026, decisão da dona): horas inteiras, de 1 a 200, com 1
 * hora como mínimo e padrão. Mesma régua de autoria do `videoBeforeActivity`: o PATCH sem o campo
 * preserva o valor guardado.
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

const COURSE = {
  slug: 'curso-com-carga',
  title: 'Curso',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  status: 'draft',
}

async function patchCourse(app: App, id: string, body: Record<string, unknown>) {
  const current = await readJson(await get(app, `/members/admin/courses/${id}`))
  return send(app, `/members/admin/courses/${id}`, 'PATCH', {
    ...COURSE,
    ...body,
    version: current.version,
  })
}

describe('Carga horária do curso', () => {
  test('nasce com 1 hora quando o admin não manda o campo', async () => {
    const { app } = buildApp()
    const created = await readJson(await send(app, '/members/admin/courses', 'POST', COURSE))
    expect(created.workloadHours).toBe(1)
  })

  test('o create guarda o valor e o PATCH sem o campo PRESERVA (build antigo do admin)', async () => {
    const { app } = buildApp()
    const created = await readJson(
      await send(app, '/members/admin/courses', 'POST', { ...COURSE, workloadHours: 12 }),
    )
    expect(created.workloadHours).toBe(12)

    const kept = await readJson(await patchCourse(app, created.id, { title: 'Outro nome' }))
    expect(kept.workloadHours).toBe(12)

    const changed = await readJson(await patchCourse(app, created.id, { workloadHours: 40 }))
    expect(changed.workloadHours).toBe(40)

    const nullKeeps = await readJson(await patchCourse(app, created.id, { workloadHours: null }))
    expect(nullKeeps.workloadHours).toBe(40)
  })

  test.each([0, 201, 1.5, -3])('recusa %p horas (inteiro de 1 a 200)', async (hours) => {
    const { app } = buildApp()
    const res = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      workloadHours: hours,
    })
    expect(res.status).toBe(400)
  })

  test('o clone para a outra plataforma leva a carga horária junto', async () => {
    const { app } = buildApp()
    const created = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        audience: 'adult',
        workloadHours: 6,
      }),
    )
    const res = await send(app, `/members/admin/courses/${created.id}/clone`, 'POST', {
      audience: 'kids',
    })
    expect(res.status).toBe(201)
    expect((await readJson(res)).workloadHours).toBe(6)
  })
})
