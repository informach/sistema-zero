import { describe, expect, test } from 'bun:test'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

const TARGET = '11111111-1111-1111-1111-111111111111'
// A conta do responsável: a matrícula é dela, o estudo (e o XP Kids) é do PERFIL `TARGET`.
const ACCOUNT = '11111111-1111-4111-8111-1111111111aa'
type App = ReturnType<typeof buildApp>['app']
const readJson = (r: Response): Promise<any> => r.json()

const getPublic = (app: App, id: string) =>
  app.handle(new Request(`http://localhost/members/profiles/${id}/public?audience=kids`))

const completeAsTarget = (app: App, lessonId: string) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers: { 'x-auth-user-id': TARGET, 'x-auth-account-id': ACCOUNT },
    }),
  )

/** Admitted Auth profile without activity; arbitrary unknown IDs stay unavailable. */
function publicFixture() {
  const ctx = buildApp()
  ctx.kidsJourneySnapshots.owners.set(TARGET, ACCOUNT)
  return ctx
}

describe('Perfil público (GET /members/profiles/:id/public)', () => {
  test('xp + conquistas QUE TEM (não o catálogo) + avatar default + ranking; quarto null', async () => {
    const { app, courses, entitlements } = publicFixture()
    const course = seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    grantLifetime(entitlements, { userId: ACCOUNT, courseRef: course.slug })
    // +10 XP kids + badge first-lesson, na sessão de estudo do perfil.
    expect((await completeAsTarget(app, course.lessonIds[0])).status).toBe(200)

    const body = await readJson(await getPublic(app, TARGET))
    expect(body.profileId).toBe(TARGET)
    expect(body.xp).toBe(10)
    // SÓ a conquista conquistada (≠ do /gamification/me, que traz o catálogo inteiro).
    expect(body.badges.map((b: { slug: string }) => b.slug)).toEqual(['first-lesson'])
    expect(body.ranking).toEqual({ position: 1, totalStudents: 1 })
    // Avatar 3D: nunca configurado → default grátis preenchido (slot = {asset, color?}).
    expect(body.avatar.style).toBe('cute-v1')
    expect(body.avatar.slots.corpo).toBeDefined()
    expect(body.room).toBeNull()
  })

  test('perfil sem atividade → zeros, sem conquistas, sem ranking, avatar default', async () => {
    const { app } = publicFixture()
    const body = await readJson(await getPublic(app, TARGET))
    expect(body.xp).toBe(0)
    expect(body.badges).toEqual([])
    expect(body.ranking).toBeNull()
    expect(body.avatar.slots.rosto).toBeDefined()
    expect(body.room).toBeNull()
  })

  test('jogos publicados no Mural vêm do hub (com capa e link de jogar)', async () => {
    const { app, hubGamesByAuthor } = publicFixture()
    hubGamesByAuthor.set(TARGET, [
      {
        title: 'Nave',
        playId: 'play-1',
        coverUrl: 'https://cdn/x.webp',
        publishedAt: '2026-07-20T00:00:00.000Z',
      },
      { title: 'Dino', playId: null, coverUrl: null, publishedAt: '2026-07-19T00:00:00.000Z' },
    ])
    const body = await readJson(await getPublic(app, TARGET))
    expect(body.games).toEqual([
      {
        title: 'Nave',
        playId: 'play-1',
        coverUrl: 'https://cdn/x.webp',
        publishedAt: '2026-07-20T00:00:00.000Z',
      },
      { title: 'Dino', playId: null, coverUrl: null, publishedAt: '2026-07-19T00:00:00.000Z' },
    ])
  })

  test('hub indisponível → games vazio (best-effort, não derruba o perfil)', async () => {
    const { app } = publicFixture()
    const body = await readJson(await getPublic(app, TARGET))
    expect(body.games).toEqual([])
  })

  test('id inválido (não uuid) → 400 na borda', async () => {
    const { app } = publicFixture()
    const res = await app.handle(new Request('http://localhost/members/profiles/nao-uuid/public'))
    expect(res.status).toBe(400)
  })
})
