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

  test('cadastro com a Jornada compartilhada e com o Escola; a escolha errada é recusada', async () => {
    const { app } = buildApp()
    const shared = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        audience: 'kids',
        distribution: 'shared_journey',
      }),
    )
    expect(shared).toMatchObject({ origin: 'shared_journey', destination: null })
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

  test('a origem muda só em rascunho, e o curso da Jornada não vira adulto', async () => {
    const { app } = buildApp()
    const created = await readJson(
      await send(app, '/members/admin/courses', 'POST', {
        ...COURSE,
        audience: 'kids',
        distribution: 'kids',
      }),
    )
    const moved = await readJson(
      await patchCourse(app, created.id, { distribution: 'shared_journey' }),
    )
    expect(moved).toMatchObject({ origin: 'shared_journey', destination: null })
    // Curso da Jornada compartilhada continua Kids para a criança.
    const adult = await patchCourse(app, created.id, { audience: 'adult' })
    expect(adult.status).toBe(400)
    // Mandar a mesma escolha não é troca.
    const same = await patchCourse(app, created.id, {
      title: 'Outro nome',
      distribution: 'shared_journey',
    })
    expect(same.status).toBe(200)
  })
})
