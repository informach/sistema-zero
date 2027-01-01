import { describe, expect, test } from 'bun:test'
import { distributionChoiceRefusal } from '../../src/domain/course/course-distribution'
import { buildApp } from '../helpers'

/**
 * Jornada única (J6): o cadastro do curso pede a origem, "curso da Jornada compartilhada" ou
 * "curso específico" do Kids, do Família ou do Escola. O servidor confere a escolha contra o
 * público, o "Para quem" e a modalidade; a troca só vale em rascunho.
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
  slug: 'curso-com-origem',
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
    audience: current.audience,
    ...body,
    version: current.version,
  })
}

describe('Origem do curso no cadastro (J6)', () => {
  test('a regra da escolha', () => {
    const kids = { audience: 'kids', learner: 'child', modality: 'recorded' } as const
    expect(distributionChoiceRefusal(kids, 'shared_journey')).toBeNull()
    expect(distributionChoiceRefusal(kids, 'kids')).toBeNull()
    expect(distributionChoiceRefusal({ ...kids, modality: 'live' }, 'shared_journey')).toContain(
      'gravado',
    )
    expect(distributionChoiceRefusal({ ...kids, learner: 'parents' }, 'familia')).toBeNull()
    expect(distributionChoiceRefusal(kids, 'familia')).toContain('adulto ou um curso para pais')
    expect(distributionChoiceRefusal({ audience: 'adult' }, 'escola')).toBeNull()
    expect(distributionChoiceRefusal(kids, 'escola')).toContain('formação do professor')
  })

  test('cadastro da Escola aceita formação e recusa uma nova Jornada compartilhada', async () => {
    const { app } = buildApp()
    const shared = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      audience: 'kids',
      distribution: 'shared_journey',
    })
    expect(shared.status).toBe(400)
    const school = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        slug: 'formacao-do-professor',
        audience: 'adult',
        distribution: 'escola',
      }),
    )
    expect(school).toMatchObject({ origin: 'app_specific', destination: 'escola' })
    const refused = await send(app, '/members/admin/courses', 'POST', {
      ...COURSE,
      slug: 'adulto-na-jornada',
      audience: 'adult',
      distribution: 'shared_journey',
    })
    expect(refused.status).toBe(400)
    expect((await readJson(refused)).error?.message ?? '').toContain('Kids gravado')
  })

  test('busca Família une os dois cadastros antes da paginação e isola os outros destinos', async () => {
    const { app } = buildApp()
    const create = async (
      slug: string,
      audience: 'kids' | 'adult',
      learner: 'child' | 'parents',
      distribution: 'kids' | 'familia' | 'escola',
    ) => {
      const reply = await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        title: `Série ${slug}`,
        slug,
        audience,
        learner,
        distribution,
      })
      expect(reply.ok).toBe(true)
      return readJson(reply)
    }
    const pilot = await create('piloto', 'kids', 'parents', 'familia')
    await create('anterior', 'adult', 'child', 'familia')
    await create('crianca', 'kids', 'child', 'kids')
    await create('formacao', 'adult', 'child', 'escola')
    const list = (param: string) => get(app, `/members/admin/courses?${param}`).then(readJson)
    const page = await list('catalog=familia&q=Série&limit=1&offset=1')
    expect(page.total).toBe(2)
    expect(page.items.map((i: { id: string }) => i.id)).toEqual([pilot.id])
    expect((await list(`catalog=all&q=${pilot.id}`)).total).toBe(1)
    expect((await list('catalog=kids&q=piloto')).total).toBe(0)
    expect((await list('catalog=escola&q=Série')).total).toBe(1)
    expect((await get(app, '/members/admin/courses?catalog=naoexiste')).status).toBe(400)
  })
  test('não habilita compartilhamento ao editar um rascunho', async () => {
    const { app } = buildApp()
    const created = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        audience: 'kids',
        distribution: 'kids',
      }),
    )
    const moved = await patchCourse(app, created.id, { distribution: 'shared_journey' })
    expect(moved.status).toBe(400)
  })

  test('curso publicado não muda de aplicativo por mudança de público', async () => {
    const { app, courses } = buildApp()
    const created = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        slug: 'curso-que-muda-de-comunidade',
        audience: 'kids',
        distribution: 'kids',
      }),
    )
    // Publicado (direto no fake: publicar pede aula).
    const row = courses.courses.find((course: { id: string }) => course.id === created.id)
    if (!row) throw new Error('Curso ausente')
    row.status = 'published'
    courses.lessons.push({
      id: crypto.randomUUID(),
      moduleId: crypto.randomUUID(),
      courseId: created.id,
      isPublished: true,
    } as never)
    const moved = await patchCourse(app, created.id, {
      slug: 'curso-que-muda-de-comunidade',
      status: 'published',
      audience: 'adult',
      distribution: 'familia',
    })
    expect(moved.status).toBe(400)
    // A troca de verdade continua só em rascunho.
    const refused = await patchCourse(app, created.id, {
      slug: 'curso-que-muda-de-comunidade',
      status: 'published',
      audience: 'adult',
      distribution: 'escola',
    })
    expect(refused.status).toBe(400)
  })

  test('curso da Jornada ao vivo (promovido pela regra do banco) ainda edita o título', async () => {
    const { app, courses } = buildApp()
    const created = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        slug: 'jornada-ao-vivo',
        audience: 'kids',
        modality: 'live',
      }),
    )
    const row = courses.courses.find((course: { id: string }) => course.id === created.id)
    if (!row) throw new Error('Curso ausente')
    row.origin = 'shared_journey'
    row.destination = null
    const renamed = await patchCourse(app, created.id, {
      slug: 'jornada-ao-vivo',
      title: 'Outro nome',
      modality: 'live',
    })
    expect(renamed.status).toBe(200)
  })
})
