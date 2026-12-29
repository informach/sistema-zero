import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  buildApp,
  grantAllCourses,
  grantAllKidsCourses,
  grantLifetime,
  offerWithAllCourses,
  seedSampleCourse,
  signedWebhookHeaders,
} from '../helpers'

const USER = '44444444-4444-4444-4444-444444444444'
const PROFILE = '33333333-3333-4333-8333-333333333333'
const kidsHeaders = () => ({ 'x-auth-user-id': PROFILE, 'x-auth-account-id': USER })
const NOW = new Date('2026-06-02T12:00:00.000Z')

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()
const authHeaders = (userId = USER) => ({ 'x-auth-user-id': userId })

const get = (app: App, path: string, headers: Record<string, string> = {}) =>
  app.handle(new Request(`http://localhost${path}`, { headers }))
const send = (app: App, path: string, method: string, body: unknown) =>
  app.handle(
    new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

describe('Chave-mestra (all_courses) — acesso', () => {
  test('libera QUALQUER curso publicado, sem matrícula específica', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-a')
    seedSampleCourse(courses, 'curso-b')
    grantAllCourses(entitlements, { userId: USER })

    for (const slug of ['curso-a', 'curso-b']) {
      const res = await get(app, `/members/courses/${slug}`, authHeaders())
      expect(res.status).toBe(200)
    }
  })

  test('curso publicado DEPOIS do grant já nasce liberado (atuais e futuros)', async () => {
    const { app, courses, entitlements } = buildApp()
    grantAllCourses(entitlements, { userId: USER, now: new Date('2026-06-01T00:00:00.000Z') })
    // Curso criado depois da concessão — nenhum reprocessamento necessário.
    seedSampleCourse(courses, 'curso-novo')

    const res = await get(app, '/members/courses/curso-novo', authHeaders())
    expect(res.status).toBe(200)
  })

  test('chave-mestra expirada não dá acesso (403); draft continua 404', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-a')
    seedSampleCourse(courses, 'rascunho', 'draft')
    grantAllCourses(entitlements, {
      userId: USER,
      expiresAt: new Date('2026-01-01T00:00:00.000Z'), // antes de NOW
      subscriptionId: randomUUID(),
    })

    expect((await get(app, '/members/courses/curso-a', authHeaders())).status).toBe(403)
    // Chave-mestra ATIVA também não vaza curso não publicado.
    grantAllCourses(entitlements, { userId: USER })
    expect((await get(app, '/members/courses/rascunho', authHeaders())).status).toBe(404)
  })
})

describe('Chave-mestra — "meus cursos" e catálogo', () => {
  test('meus cursos lista TODOS os publicados; acesso mais forte por curso', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-a')
    seedSampleCourse(courses, 'curso-b')
    // Matrícula específica VITALÍCIA no curso-a + chave-mestra com validade.
    grantLifetime(entitlements, { userId: USER, courseRef: 'curso-a' })
    grantAllCourses(entitlements, {
      userId: USER,
      expiresAt: new Date('2027-01-01T00:00:00.000Z'),
      subscriptionId: randomUUID(),
    })

    const res = await get(app, '/members/courses', authHeaders())
    expect(res.status).toBe(200)
    const body = await readJson(res)
    const bySlug = new Map(body.courses.map((c: any) => [c.courseSlug, c]))
    expect(bySlug.size).toBe(2)
    // curso-a: vence a vitalícia específica (expiresAt null); curso-b: vem da chave-mestra.
    expect((bySlug.get('curso-a') as any)?.access.expiresAt).toBeNull()
    expect((bySlug.get('curso-b') as any)?.access.expiresAt).toBe('2027-01-01T00:00:00.000Z')
  })

  test('catálogo "Todos os cursos" destrava tudo com a chave-mestra', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-a')
    seedSampleCourse(courses, 'curso-b')
    grantAllCourses(entitlements, { userId: USER })

    const res = await get(app, '/members/catalog', authHeaders())
    const body = await readJson(res)
    expect(body.courses).toHaveLength(2)
    for (const c of body.courses) expect(c.hasAccess).toBe(true)
  })
})

describe('Audiência (kids) — vitrines e chave-mestra', () => {
  test('detalhe do aluno inclui a ilustração configurada no módulo', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    const animation = {
      format: 'edi-animation' as const,
      version: 1 as const,
      url: 'https://media.example.com/nave.edi-animation.json',
      title: 'Nave',
      bytes: 1200,
      sha256: 'a'.repeat(64),
      poster: {
        url: 'https://media.example.com/nave.webp',
        width: 512,
        height: 512,
        sha256: 'b'.repeat(64),
      },
    }
    courses.modules[0]!.animation = animation
    grantLifetime(entitlements, { userId: USER, courseRef: 'curso-kids' })

    const response = await get(app, '/members/courses/curso-kids', kidsHeaders())
    expect(response.status).toBe(200)
    const detail = await readJson(response)
    expect(detail.modules[0].animation).toEqual(animation)
  })

  test('chave-mestra NÃO abre curso kids (403 no detalhe); matrícula específica abre', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    grantAllCourses(entitlements, { userId: USER })

    // all_courses cobre só cursos adult — deep-link em curso kids é 403.
    expect((await get(app, '/members/courses/curso-kids', kidsHeaders())).status).toBe(403)

    // Matrícula ESPECÍFICA do curso kids libera normalmente.
    grantLifetime(entitlements, { userId: USER, courseRef: 'curso-kids' })
    expect((await get(app, '/members/courses/curso-kids', kidsHeaders())).status).toBe(200)
  })

  test('listagens filtram por vitrine: default adult; ?audience=kids só kids', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-adulto')
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    grantLifetime(entitlements, { userId: USER, courseRef: 'curso-adulto' })
    grantLifetime(entitlements, { userId: USER, courseRef: 'curso-kids' })

    // Sem query → vitrine adult (zero regressão no community atual).
    const adult = await readJson(await get(app, '/members/courses', authHeaders()))
    expect(adult.courses.map((c: any) => c.courseSlug)).toEqual(['curso-adulto'])

    const kids = await readJson(await get(app, '/members/courses?audience=kids', kidsHeaders()))
    expect(kids.courses.map((c: any) => c.courseSlug)).toEqual(['curso-kids'])
    expect(kids.courses[0].audience).toBe('kids')
  })

  test('catálogo kids: chave-mestra real NÃO destrava (hasAccess=false sem matrícula)', async () => {
    const { app, courses, entitlements, kidsJourneySnapshots } = buildApp()
    kidsJourneySnapshots.owners.set(USER, USER) // a fixture usa a conta como perfil admitido
    seedSampleCourse(courses, 'curso-adulto')
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    grantAllCourses(entitlements, { userId: USER })

    // Catálogo adult: destravado pela chave-mestra; curso kids não aparece.
    const adult = await readJson(await get(app, '/members/catalog', authHeaders()))
    expect(adult.courses.map((c: any) => c.courseSlug)).toEqual(['curso-adulto'])
    expect(adult.courses[0].hasAccess).toBe(true)

    // Catálogo kids: só kids, e a chave-mestra adulta não conta como acesso.
    const kids = await readJson(await get(app, '/members/catalog?audience=kids', authHeaders()))
    expect(kids.courses.map((c: any) => c.courseSlug)).toEqual(['curso-kids'])
    expect(kids.courses[0].hasAccess).toBe(false)
  })

  test('chave-mestra com "meus cursos" kids: vitrine vazia sem matrícula específica', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-adulto')
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    grantAllCourses(entitlements, { userId: USER })

    const kids = await readJson(await get(app, '/members/courses?audience=kids', kidsHeaders()))
    expect(kids.courses).toHaveLength(0)
  })

  test('?audience inválida → 400 na borda', async () => {
    const { app, courses } = buildApp()
    seedSampleCourse(courses, 'curso-a')
    expect((await get(app, '/members/courses?audience=teen', authHeaders())).status).toBe(400)
    expect((await get(app, '/members/catalog?audience=foo', authHeaders())).status).toBe(400)
  })
})

describe('Chave-mestra KIDS (all_kids_courses) — acesso por audiência', () => {
  test('libera QUALQUER curso kids publicado (atuais e futuros); NÃO abre curso adult', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'kids-a', 'published', 'kids')
    seedSampleCourse(courses, 'adulto-a') // adult
    grantAllKidsCourses(entitlements, { userId: USER })
    // Curso kids criado DEPOIS do grant já nasce liberado.
    seedSampleCourse(courses, 'kids-novo', 'published', 'kids')

    expect((await get(app, '/members/courses/kids-a', kidsHeaders())).status).toBe(200)
    expect((await get(app, '/members/courses/kids-novo', kidsHeaders())).status).toBe(200)
    // A chave KIDS não cobre cursos adult.
    expect((await get(app, '/members/courses/adulto-a', authHeaders())).status).toBe(403)
  })

  test('chave ADULTA não abre kids; chave KIDS não abre adult (simétrico)', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    seedSampleCourse(courses, 'curso-adulto')
    grantAllCourses(entitlements, { userId: USER }) // só adult

    expect((await get(app, '/members/courses/curso-kids', kidsHeaders())).status).toBe(403)
    expect((await get(app, '/members/courses/curso-adulto', authHeaders())).status).toBe(200)
  })

  test('catálogo e "meus cursos" kids destravam com a chave KIDS', async () => {
    const { app, courses, entitlements, kidsJourneySnapshots } = buildApp()
    kidsJourneySnapshots.owners.set(USER, USER) // a fixture usa a conta como perfil admitido
    seedSampleCourse(courses, 'curso-adulto')
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    grantAllKidsCourses(entitlements, { userId: USER })

    // Catálogo kids: destravado; catálogo adult: a chave kids não conta como acesso.
    const cat = await readJson(await get(app, '/members/catalog?audience=kids', authHeaders()))
    expect(cat.courses.map((c: any) => c.courseSlug)).toEqual(['curso-kids'])
    expect(cat.courses[0].hasAccess).toBe(true)
    const catAdult = await readJson(await get(app, '/members/catalog', authHeaders()))
    expect(catAdult.courses[0].hasAccess).toBe(false)

    // "Meus cursos" kids lista todos os kids publicados.
    const mine = await readJson(await get(app, '/members/courses?audience=kids', kidsHeaders()))
    expect(mine.courses.map((c: any) => c.courseSlug)).toEqual(['curso-kids'])
  })

  test('"meus cursos" kids expõe só o prazo do acesso efetivo mais forte', async () => {
    const { app, courses, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    grantLifetime(entitlements, {
      userId: USER,
      courseRef: 'curso-kids',
      expiresAt: new Date('2026-07-01T00:00:00.000Z'),
      subscriptionId: randomUUID(),
      key: 'specific-temporary',
    })
    grantAllKidsCourses(entitlements, {
      userId: USER,
      expiresAt: new Date('2026-08-01T00:00:00.000Z'),
      subscriptionId: randomUUID(),
    })

    const temporary = await readJson(
      await get(app, '/members/courses?audience=kids', kidsHeaders()),
    )
    expect(temporary.courses[0].access).toMatchObject({
      accessType: 'all_kids_courses',
      expiresAt: '2026-08-01T00:00:00.000Z',
    })

    // A chave vitalícia passa a ser o acesso efetivo; o prazo da compra avulsa
    // deixa de chegar à UI e, portanto, não produz uma urgência enganosa.
    grantAllKidsCourses(entitlements, { userId: USER })
    const lifetime = await readJson(await get(app, '/members/courses?audience=kids', kidsHeaders()))
    expect(lifetime.courses[0].access).toMatchObject({
      accessType: 'all_kids_courses',
      expiresAt: null,
    })
  })

  test('manual (admin): mode all_kids_courses concede a chave kids', async () => {
    const { app, courses } = buildApp()
    seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    const r = await send(app, '/members/admin/entitlements', 'POST', {
      mode: 'all_kids_courses',
      userId: USER,
    })
    expect(r.status).toBe(201)
    const b = await readJson(r)
    expect(b.granted[0]).toMatchObject({ accessType: 'all_kids_courses', courseRef: null })
    // E o acesso ao curso kids funciona de ponta a ponta.
    expect((await get(app, '/members/courses/curso-kids', kidsHeaders())).status).toBe(200)
  })
})

describe('Chave-mestra — concessão', () => {
  test('manual (admin): mode all_courses concede; re-conceder é idempotente', async () => {
    const { app } = buildApp()
    const r1 = await send(app, '/members/admin/entitlements', 'POST', {
      mode: 'all_courses',
      userId: USER,
    })
    expect(r1.status).toBe(201)
    const b1 = await readJson(r1)
    expect(b1.granted).toHaveLength(1)
    expect(b1.granted[0]).toMatchObject({
      accessType: 'all_courses',
      courseRef: null,
      status: 'active',
    })

    const r2 = await send(app, '/members/admin/entitlements', 'POST', {
      mode: 'all_courses',
      userId: USER,
    })
    expect(r2.status).toBe(201)
    expect((await readJson(r2)).granted[0].id).toBe(b1.granted[0].id)
  })

  test('via oferta (webhook de compra): item all_courses materializa a chave-mestra', async () => {
    const { app, courses, catalog, entitlements } = buildApp()
    seedSampleCourse(courses, 'curso-a')
    catalog.set('acesso-total', offerWithAllCourses('acesso-total'))

    const raw = JSON.stringify({
      userId: USER,
      offerRef: 'acesso-total',
      paymentId: 'pay-master-1',
      paidAt: NOW.toISOString(),
    })
    const res = await app.handle(
      new Request('http://localhost/members/webhooks/grant', {
        method: 'POST',
        headers: signedWebhookHeaders('/members/webhooks/grant', raw, randomUUID()),
        body: raw,
      }),
    )
    expect(res.status).toBe(200)

    const active = await entitlements.listActiveByUser(USER, NOW)
    expect(active).toHaveLength(1)
    expect(active[0]?.accessType).toBe('all_courses')
    // E o acesso funciona de ponta a ponta:
    expect((await get(app, '/members/courses/curso-a', authHeaders())).status).toBe(200)
  })
})
