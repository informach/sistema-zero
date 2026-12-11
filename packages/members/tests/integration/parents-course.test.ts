/**
 * Cursos para pais (14/11/2026): no Kids, o curso tem "para quem" (`learner`). O curso para pais
 * é feito pela CONTA do responsável (sessão sem perfil), fica fora das vitrines da criança e da
 * Jornada, não dá XP nem moedas e abre pela chave dos cursos Kids ou por compra avulsa.
 */

import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { parentsLessonIssues } from '@sistemazero/core/course/learner'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { buildApp, grantAllKidsCourses, grantLifetime, seedSampleCourse } from '../helpers'

type Env = ReturnType<typeof buildApp>
const readJson = (res: Response): Promise<any> => res.json()

const NOW = new Date('2026-11-14T17:00:00.000Z')
const ACCOUNT = '77777777-7777-7777-7777-777777777777'
const CHILD = '88888888-8888-8888-8888-888888888888'

// Autoridade sintética explícita do buildApp; o probe separado qualifica Auth/PG reais.
const parentHeaders = {
  'x-auth-user-id': ACCOUNT,
  [REGULAR_SESSION_HEADER]: randomUUID(),
  [SESSION_EXPIRATION_HEADER]: new Date(NOW.getTime() + 60000).toISOString(),
}
const childHeaders = { 'x-auth-user-id': CHILD, 'x-auth-account-id': ACCOUNT }

const request = (
  env: Env,
  path: string,
  init: { method?: string; body?: unknown; headers?: Record<string, string> } = {},
) =>
  env.app.handle(
    new Request(`http://localhost${path}`, {
      method: init.method ?? 'GET',
      headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    }),
  )

function seedParentsCourse(env: Env, slug = 'ajudar-sem-fazer-por-eles') {
  const seeded = seedSampleCourse(env.courses, slug, 'published', 'kids')
  const course = env.courses.courses.find((item) => item.id === seeded.courseId)
  if (!course) throw new Error('curso não semeado')
  course.learner = 'parents'
  return { ...seeded, course }
}

describe('Curso para pais — autoria', () => {
  const COURSE = {
    slug: 'curso-dos-pais',
    title: 'Curso dos pais',
    subtitle: null,
    description: null,
    coverImageUrl: null,
    status: 'draft',
    audience: 'kids',
  }
  const create = (env: Env, over: Record<string, unknown> = {}) =>
    request(env, '/members/admin/courses', { method: 'POST', body: { ...COURSE, ...over } })

  test('nasce para pais e sobrevive à leitura', async () => {
    const env = buildApp({ now: NOW })
    const res = await create(env, { learner: 'parents' })
    expect(res.status).toBe(201)
    const created = await readJson(res)
    expect(created.learner).toBe('parents')
    expect('careerSlot' in created).toBe(false)
  })

  test('sem o campo, o curso é da criança', async () => {
    const env = buildApp({ now: NOW })
    expect((await readJson(await create(env))).learner).toBe('child')
  })

  test('recusa curso para pais no adulto, ao vivo ou liberando blocos do Estúdio', async () => {
    const env = buildApp({ now: NOW })
    expect((await create(env, { learner: 'parents', audience: 'adult' })).status).toBe(400)
    expect((await create(env, { learner: 'parents', modality: 'live' })).status).toBe(400)
    // A regra que ficou da antiga conferência da Jornada (lote FC1): o curso para pais não
    // libera blocos no Estúdio das crianças, ao criar e ao editar.
    const blocks = await create(env, { learner: 'parents', studioUnlockBlocks: ['sz_frame_start'] })
    expect(blocks.status).toBe(400)
    expect(JSON.stringify(await readJson(blocks))).toContain('não libera blocos no Estúdio')
    const created = await readJson(await create(env, { learner: 'parents' }))
    const patched = await request(env, `/members/admin/courses/${created.id}`, {
      method: 'PATCH',
      body: {
        ...COURSE,
        learner: 'parents',
        studioUnlockBlocks: ['sz_frame_start'],
        version: created.version,
      },
    })
    expect(patched.status).toBe(400)
    expect(env.courses.courses).toHaveLength(1)
  })

  test('virar curso para pais: recusa Estúdio ou Pinta em aula já publicada', async () => {
    const env = buildApp({ now: NOW })
    const seeded = seedSampleCourse(env.courses, 'curso-rascunho', 'draft', 'kids')
    const lessonId = seeded.lessonIds[0] as string
    const lesson = env.courses.lessons.find((item) => item.id === lessonId)
    if (!lesson) throw new Error('aula não semeada')
    env.courses.blocks.push({
      id: randomUUID(),
      lessonId,
      kind: 'studio',
      sortOrder: 9,
      content: { kind: 'studio' } as never,
    })
    const patch = async () => {
      const current = await readJson(
        await request(env, `/members/admin/courses/${seeded.courseId}`),
      )
      return request(env, `/members/admin/courses/${seeded.courseId}`, {
        method: 'PATCH',
        body: {
          ...COURSE,
          slug: 'curso-rascunho',
          learner: 'parents',
          version: current.version,
        },
      })
    }
    const refused = await patch()
    expect(refused.status).toBe(400)
    const body = JSON.stringify(await readJson(refused))
    expect(body).toContain('não usa Estúdio, Pinta nem Molda')
    expect(body).toContain(lesson.title)
    // Sem a atividade da criança, a troca passa.
    env.courses.blocks = env.courses.blocks.filter((block) => block.kind !== 'studio')
    expect((await patch()).status).toBe(200)
  })

  test('a listagem do Admin filtra por para quem', async () => {
    const env = buildApp({ now: NOW })
    await create(env, { learner: 'parents' })
    await create(env, { slug: 'curso-da-crianca', title: 'Curso da criança' })
    const parents = await readJson(
      await request(env, '/members/admin/courses?audience=kids&learner=parents'),
    )
    expect(parents.items.map((c: { slug: string }) => c.slug)).toEqual(['curso-dos-pais'])
  })
})

describe('Curso para pais — vitrines e acesso', () => {
  test.each([
    'subscription',
    'manual',
    'gift',
  ] as const)('chave Kids ativa abre os cursos dos pais, origem %s', async (source) => {
    const env = buildApp({ now: NOW })
    const { lessonIds } = seedParentsCourse(env)
    const grant = grantAllKidsCourses(env.entitlements, {
      userId: ACCOUNT,
      now: NOW,
      subscriptionId: source === 'subscription' ? 'subscription-1' : undefined,
    })
    if (source === 'gift')
      env.entitlements.seed(
        EntitlementAggregate.restore({
          ...grant.toSnapshot(),
          sourceId: 'scholarship:community-gift',
        }),
      )
    const catalog = await readJson(
      await request(env, '/members/catalog?audience=kids&learner=parents', {
        headers: parentHeaders,
      }),
    )
    expect(catalog.courses[0].hasAccess).toBe(true)
    const mine = await readJson(
      await request(env, '/members/courses?audience=kids&learner=parents', {
        headers: parentHeaders,
      }),
    )
    expect(mine.courses).toHaveLength(1)
    expect(
      (
        await request(env, `/members/courses/ajudar-sem-fazer-por-eles/lessons/${lessonIds[0]}`, {
          headers: parentHeaders,
        })
      ).status,
    ).toBe(200)
  })
  test('a criança não vê o curso para pais; a conta vê na lista dos pais', async () => {
    const env = buildApp({ now: NOW })
    seedParentsCourse(env)
    seedSampleCourse(env.courses, 'curso-da-crianca', 'published', 'kids')
    grantAllKidsCourses(env.entitlements, { userId: ACCOUNT, now: NOW })

    const parentCatalog = await readJson(
      await request(env, '/members/catalog?audience=kids&learner=parents', {
        headers: parentHeaders,
      }),
    )
    expect(parentCatalog.courses.map((c: { courseSlug: string }) => c.courseSlug)).toEqual([
      'ajudar-sem-fazer-por-eles',
    ])
    expect(parentCatalog.courses[0].hasAccess).toBe(true)
    expect(parentCatalog.courses[0].accessReason).toBe('parents')

    const parentCourses = await readJson(
      await request(env, '/members/courses?audience=kids&learner=parents', {
        headers: parentHeaders,
      }),
    )
    expect(parentCourses.courses).toHaveLength(1)

    // O perfil da criança pedindo a lista dos pais não recebe nada.
    const childAsking = await readJson(
      await request(env, '/members/catalog?audience=kids&learner=parents', {
        headers: childHeaders,
      }),
    )
    expect(childAsking.courses).toEqual([])
  })

  test('comprar só um curso para pais não libera perfil de filho; a chave Kids libera', async () => {
    const env = buildApp({ now: NOW })
    seedParentsCourse(env)
    grantLifetime(env.entitlements, {
      userId: ACCOUNT,
      courseRef: 'ajudar-sem-fazer-por-eles',
      now: NOW,
    })
    const teto = async () =>
      (
        await readJson(
          await request(env, `/members/internal/profile-allowance?accountId=${ACCOUNT}`),
        )
      ).maxProfiles
    expect(await teto()).toBe(0)
    grantAllKidsCourses(env.entitlements, { userId: ACCOUNT, now: NOW })
    expect(await teto()).toBeGreaterThan(0)
  })

  test('a conta abre a aula pela chave dos cursos Kids; o perfil da criança não abre', async () => {
    const env = buildApp({ now: NOW })
    const { lessonIds } = seedParentsCourse(env)
    grantAllKidsCourses(env.entitlements, { userId: ACCOUNT, now: NOW })
    const path = `/members/courses/ajudar-sem-fazer-por-eles/lessons/${lessonIds[0]}`
    expect((await request(env, path, { headers: parentHeaders })).status).toBe(200)
    expect((await request(env, path, { headers: childHeaders })).status).toBe(403)
  })

  test('sem assinatura nem compra, o curso aparece fechado; a compra avulsa abre', async () => {
    const env = buildApp({ now: NOW })
    const { lessonIds } = seedParentsCourse(env)
    const path = `/members/courses/ajudar-sem-fazer-por-eles/lessons/${lessonIds[0]}`
    expect((await request(env, path, { headers: parentHeaders })).status).toBe(403)
    const closed = await readJson(
      await request(env, '/members/catalog?audience=kids&learner=parents', {
        headers: parentHeaders,
      }),
    )
    expect(closed.courses[0].hasAccess).toBe(false)

    grantLifetime(env.entitlements, {
      userId: ACCOUNT,
      courseRef: 'ajudar-sem-fazer-por-eles',
      now: NOW,
    })
    expect((await request(env, path, { headers: parentHeaders })).status).toBe(200)
  })

  test('concluir a aula do curso para pais não dá XP nem moedas', async () => {
    const env = buildApp({ now: NOW })
    const { lessonIds } = seedParentsCourse(env)
    grantAllKidsCourses(env.entitlements, { userId: ACCOUNT, now: NOW })
    const done = await request(env, `/members/lessons/${lessonIds[0]}/complete`, {
      method: 'POST',
      headers: parentHeaders,
    })
    expect(done.status).toBe(200)
    expect((await readJson(done)).gamification ?? null).toBeNull()
    expect(env.gamification.events).toEqual([])
  })

  test('a conta do responsável não abre o curso da criança: recusa clara, não 503', async () => {
    const env = buildApp({ now: NOW })
    const child = seedSampleCourse(env.courses, 'curso-da-crianca', 'published', 'kids')
    grantAllKidsCourses(env.entitlements, { userId: ACCOUNT, now: NOW })
    // Como no registro real: a conta não é um perfil de criança da Jornada.
    env.kidsJourneySnapshots.unavailableProfiles.add(ACCOUNT)
    const res = await request(
      env,
      `/members/courses/curso-da-crianca/lessons/${child.lessonIds[0]}`,
      { headers: parentHeaders },
    )
    expect(res.status).toBe(403)
  })
})

describe('Curso para pais — regras de autoria', () => {
  test('trocar "Para quem" só com o curso em rascunho', async () => {
    const env = buildApp({ now: NOW })
    const { course } = seedParentsCourse(env)
    const current = await readJson(await request(env, `/members/admin/courses/${course.id}`))
    const res = await request(env, `/members/admin/courses/${course.id}`, {
      method: 'PATCH',
      body: {
        slug: current.slug,
        title: current.title,
        subtitle: null,
        description: null,
        coverImageUrl: null,
        status: 'published',
        audience: 'kids',
        learner: 'child',
        version: current.version,
      },
    })
    expect(res.status).toBe(400)
  })

  test('aula de curso para pais não publica Estúdio, Pinta nem Molda', () => {
    const issues = parentsLessonIssues([
      { id: 'b1', content: { kind: 'video' } },
      { id: 'b2', content: { kind: 'studio' } },
      { id: 'b3', content: { kind: 'pinta' } },
      { id: 'b4', content: { kind: 'molda' } },
    ])
    expect(issues.map((issue) => issue.blockId)).toEqual(['b2', 'b3', 'b4'])
  })
})

describe('Curso para pais — a oferta de venda (Lote 6, 25/11/2026)', () => {
  const COURSE = {
    slug: 'curso-dos-pais',
    title: 'Curso dos pais',
    subtitle: null,
    description: 'O que o curso mostra.',
    coverImageUrl: null,
    status: 'draft',
    audience: 'kids',
    learner: 'parents',
  }
  test('o curso guarda a oferta de venda; PATCH sem o campo preserva e null limpa', async () => {
    const env = buildApp({ now: NOW })
    const created = await readJson(
      await request(env, '/members/admin/courses', {
        method: 'POST',
        body: { ...COURSE, salesOfferRef: 'guia-pais-1-ano' },
      }),
    )
    expect(created.salesOfferRef).toBe('guia-pais-1-ano')
    const patch = (body: Record<string, unknown>, version: number) =>
      request(env, `/members/admin/courses/${created.id}`, {
        method: 'PATCH',
        body: { ...COURSE, ...body, version },
      })
    const kept = await readJson(await patch({ title: 'Outro título' }, created.version))
    expect(kept.salesOfferRef).toBe('guia-pais-1-ano')
    const cleared = await readJson(await patch({ salesOfferRef: null }, kept.version))
    expect(cleared.salesOfferRef).toBeNull()
    expect((await patch({ salesOfferRef: 'Oferta inválida!' }, cleared.version)).status).toBe(400)
  })
  test('"Você vai entregar" fica no curso: PATCH sem o campo preserva e vazio limpa', async () => {
    const env = buildApp({ now: NOW })
    const created = await readJson(
      await request(env, '/members/admin/courses', {
        method: 'POST',
        body: { ...COURSE, learner: 'child', deliverable: '  Um jogo com uma fase completa.  ' },
      }),
    )
    expect(created.deliverable).toBe('Um jogo com uma fase completa.')
    const patch = (body: Record<string, unknown>, version: number) =>
      request(env, `/members/admin/courses/${created.id}`, {
        method: 'PATCH',
        body: { ...COURSE, learner: 'child', ...body, version },
      })
    const kept = await readJson(await patch({ title: 'Outro título' }, created.version))
    expect(kept.deliverable).toBe('Um jogo com uma fase completa.')
    const cleared = await readJson(await patch({ deliverable: '' }, kept.version))
    expect(cleared.deliverable).toBeNull()
  })
  test('"Situações e mudanças" guarda até 6 linhas aparadas; ausente preserva e [] limpa', async () => {
    const env = buildApp({ now: NOW })
    const linhas = [
      '  Patrulha → vê a Bia → Perseguição ',
      '',
      ...Array.from({ length: 7 }, (_, i) => `L${i}`),
    ]
    const created = await readJson(
      await request(env, '/members/admin/courses', {
        method: 'POST',
        body: { ...COURSE, learner: 'child', situations: linhas },
      }),
    )
    expect(created.situations).toEqual([
      'Patrulha → vê a Bia → Perseguição',
      'L0',
      'L1',
      'L2',
      'L3',
      'L4',
    ])
    const patch = (body: Record<string, unknown>, version: number) =>
      request(env, `/members/admin/courses/${created.id}`, {
        method: 'PATCH',
        body: { ...COURSE, learner: 'child', ...body, version },
      })
    const kept = await readJson(await patch({ title: 'Outro' }, created.version))
    expect(kept.situations).toHaveLength(6)
    const cleared = await readJson(await patch({ situations: [] }, kept.version))
    expect(cleared.situations).toEqual([])
  })
  test('o catálogo dos pais leva a oferta, a descrição e as aulas publicadas', async () => {
    const env = buildApp({ now: NOW })
    const { course, lessonIds } = seedParentsCourse(env)
    course.metadata = { salesOfferRef: 'guia-pais-1-ano' }
    course.description = 'O que o curso mostra.'
    const catalog = await readJson(
      await request(env, '/members/catalog?audience=kids&learner=parents', {
        headers: parentHeaders,
      }),
    )
    expect(catalog.courses[0]).toMatchObject({
      salesOfferRef: 'guia-pais-1-ano',
      description: 'O que o curso mostra.',
      lessonsCount: lessonIds.length,
      hasAccess: false,
    })
  })
})
