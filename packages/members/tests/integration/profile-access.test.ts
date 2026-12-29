import { describe, expect, test } from 'bun:test'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

const ACCOUNT = 'a0000000-0000-4000-8000-000000000001'
const PROFILE_A = 'b0000000-0000-4000-8000-000000000002'
const PROFILE_B = 'c0000000-0000-4000-8000-000000000003'

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()
// Sessão de perfil: x-auth-user-id = PERFIL (dados/progresso); x-auth-account-id = CONTA (acesso).
const prof = (profileId: string) => ({ 'x-auth-user-id': profileId, 'x-auth-account-id': ACCOUNT })

const get = (app: App, path: string, headers: Record<string, string>) =>
  app.handle(new Request(`http://localhost${path}`, { headers }))
const post = (app: App, path: string, headers: Record<string, string>) =>
  app.handle(new Request(`http://localhost${path}`, { method: 'POST', headers }))

describe('Sessão de perfil — acesso pela CONTA, dados pelo PERFIL', () => {
  test('acesso resolve pela conta; só o id do perfil (sem a conta) não tem matrícula → 403', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug } = seedSampleCourse(courses, 'kids-curso', 'published', 'kids')
    // A matrícula é da CONTA (o responsável comprou) — kids exige matrícula específica.
    grantLifetime(entitlements, { userId: ACCOUNT, courseRef: slug })

    expect((await get(app, `/members/courses/${slug}`, prof(PROFILE_A))).status).toBe(200)
    // Sem x-auth-account-id, o id efetivo é o perfil — que não tem matrícula → 403.
    expect(
      (await get(app, `/members/courses/${slug}`, { 'x-auth-user-id': PROFILE_A })).status,
    ).toBe(403)
  })

  test('progresso é POR PERFIL: A conclui, B (mesma conta) continua zerado — ambos acessam', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, lessonIds } = seedSampleCourse(courses, 'kids-curso', 'published', 'kids')
    grantLifetime(entitlements, { userId: ACCOUNT, courseRef: slug })

    // Perfil A conclui a aula 1 (acesso pela conta; conclusão keyada no perfil A).
    expect(
      (await post(app, `/members/lessons/${lessonIds[0]}/complete`, prof(PROFILE_A))).status,
    ).toBe(200)

    const progA = await readJson(
      await get(app, `/members/courses/${slug}/progress`, prof(PROFILE_A)),
    )
    const progB = await readJson(
      await get(app, `/members/courses/${slug}/progress`, prof(PROFILE_B)),
    )
    expect(progA.completedLessons).toBe(1)
    // B tem ACESSO (mesma conta) mas NÃO herda o progresso de A.
    expect(progB.completedLessons).toBe(0)
  })

  test('"Meus cursos" da vitrine kids lista o curso da conta para o perfil', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug } = seedSampleCourse(courses, 'kids-curso', 'published', 'kids')
    grantLifetime(entitlements, { userId: ACCOUNT, courseRef: slug })
    const body = await readJson(await get(app, '/members/courses?audience=kids', prof(PROFILE_A)))
    expect(body.courses.map((c: { courseSlug: string }) => c.courseSlug)).toContain(slug)
  })

  test('ranking kids: perfis da MESMA conta competem juntos; conta sem matrícula → sem ranking', async () => {
    const { app, courses, entitlements, kidsJourneySnapshots } = buildApp()
    const { slug, lessonIds } = seedSampleCourse(courses, 'kids-curso', 'published', 'kids')
    grantLifetime(entitlements, { userId: ACCOUNT, courseRef: slug })

    // Perfil A conclui as 2 aulas (mais XP); perfil B conclui 1 (menos XP).
    await post(app, `/members/lessons/${lessonIds[0]}/complete`, prof(PROFILE_A))
    await post(app, `/members/lessons/${lessonIds[1]}/complete`, prof(PROFILE_A))
    await post(app, `/members/lessons/${lessonIds[0]}/complete`, prof(PROFILE_B))

    // A posição vem do ranking da vitrine (a rota do placar): os dois perfis da MESMA conta
    // disputam a mesma lista, cada um vendo a própria colocação.
    const rank = async (p: Record<string, string>) => {
      const res = await get(app, '/members/gamification/ranking?audience=kids&limit=20', p)
      return { status: res.status, body: await readJson(res) }
    }
    const a = await rank(prof(PROFILE_A))
    expect(a.status).toBe(200)
    expect(a.body.total).toBe(2)
    expect(a.body.me).toMatchObject({ position: 1, isMe: true })
    expect(
      a.body.items.map((i: { position: number; isMe: boolean }) => [i.position, i.isMe]),
    ).toEqual([
      [1, true],
      [2, false],
    ])
    const b = await rank(prof(PROFILE_B))
    expect(b.status).toBe(200)
    expect(b.body.total).toBe(2)
    expect(b.body.me).toMatchObject({ position: 2, isMe: true })

    // Perfil de OUTRA conta sem matrícula kids → não está na vitrine → sem ranking (403).
    const other = {
      'x-auth-user-id': 'e0000000-0000-4000-8000-000000000005',
      'x-auth-account-id': 'd0000000-0000-4000-8000-000000000004',
    }
    const denied = await rank(other)
    expect(denied.status).toBe(403)
    expect(denied.body.error.code).toBe('ACCESS_DENIED')

    // ⚠️ Corte G3 (03/12/2026): a posição embutida no "Meu perfil" (`me?ranking=true`) aguarda a
    // conferência da coorte nativa: a Jornada responde com posição explicitamente indisponível.
    for (const session of [prof(PROFILE_A), prof(PROFILE_B)]) {
      const me = await get(app, '/members/gamification/me?audience=kids&ranking=true', session)
      expect(me.status).toBe(200)
      const body = await readJson(me)
      expect(body.rankingUnavailable).toBe(true)
      expect(body.ranking).toBeUndefined()
    }
    // O perfil sem registro no members (sem admissão) segue indisponível (lote FK: sem o posto, o
    // /me confere o registro do perfil na conta). A fixture admite o perfil de toda sessão de
    // estudo (lote FC1); o não admitido é marcado.
    kidsJourneySnapshots.unavailableProfiles.add(other['x-auth-user-id'])
    expect(
      (await get(app, '/members/gamification/me?audience=kids&ranking=true', other)).status,
    ).toBe(503)
  })

  test('admin member-detail: progresso POR PERFIL (A concluiu 1, B zerado)', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, lessonIds } = seedSampleCourse(courses, 'kids-curso', 'published', 'kids')
    grantLifetime(entitlements, { userId: ACCOUNT, courseRef: slug })
    await post(app, `/members/lessons/${lessonIds[0]}/complete`, prof(PROFILE_A))

    const detail = await readJson(
      await get(app, `/members/admin/members/${ACCOUNT}?profileIds=${PROFILE_A},${PROFILE_B}`, {}),
    )
    const byId = new Map(
      (
        detail.profilesProgress as { userId: string; progress: { completedLessons: number }[] }[]
      ).map((p) => [p.userId, p.progress]),
    )
    expect(byId.get(PROFILE_A)?.[0]?.completedLessons).toBe(1)
    expect(byId.get(PROFILE_B)?.[0]?.completedLessons).toBe(0)
    // Sem profileIds → comportamento de sempre (só progresso da conta, sem profilesProgress).
    const plain = await readJson(await get(app, `/members/admin/members/${ACCOUNT}`, {}))
    expect(plain.profilesProgress).toBeUndefined()
  })
})
