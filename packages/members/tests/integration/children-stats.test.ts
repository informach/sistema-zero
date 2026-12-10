import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp, grantAllKidsCourses, grantLifetime, seedSampleCourse } from '../helpers'

const TOKEN = 'internal-token-16-chars!!'

type ChildStats = {
  profileId: string
  xp: number
  streak: { current: number; best: number }
  badgesCount: number
  coursesInProgress: number
  coursesCompleted: number
  projectsCount: number
  submissionsCount: number
  rankingPosition: number | null
}

// A CONTA vem do header confiável `x-auth-user-id` (o gateway o injeta após o JWT) —
// NÃO de query. Em sessão de conta, x-auth-user-id = a conta do responsável.
function statsRequest(accountId: string, profileIds: string[], token = TOKEN): Request {
  const qs = new URLSearchParams({ profileIds: profileIds.join(','), audience: 'kids' })
  return new Request(`http://local/members/parents/children-stats?${qs}`, {
    headers: {
      ...(token ? { 'x-internal-token': token } : {}),
      'x-auth-user-id': accountId,
    },
  })
}

const today = '2026-06-18'
const now = new Date('2026-06-18T12:00:00.000Z')

// Serviço V1 do cron. A autorização HTTP atual tem provas em guardian-children-stats.test.
describe('projeção V1 periódica (serviço, sem autorização HTTP)', () => {
  test('irmãos da mesma conta voltam separados, sem o posto da Jornada', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const account = randomUUID()
    const first = randomUUID()
    const second = randomUUID()
    const foundation = seedSampleCourse(
      ctx.courses,
      'family-foundation',
      'published',
      'kids',
      false,
      'primeiros-passos',
      '2d',
    )
    grantAllKidsCourses(ctx.entitlements, { userId: account })
    grantLifetime(ctx.entitlements, { userId: account, courseRef: 'estudio-completo' })
    for (const userId of [first, second])
      await ctx.gamification.award({
        userId,
        accountId: account,
        audience: 'kids',
        events: [
          { sourceType: 'lesson_complete', sourceId: foundation.lessonIds[0], amount: 10 },
          { sourceType: 'course_complete', sourceId: foundation.courseId, amount: 0 },
        ],
        today,
        now,
        privileged: false,
      })
    await ctx.gamification.award({
      userId: first,
      accountId: account,
      audience: 'kids',
      events: [{ sourceType: 'course_showcased', sourceId: foundation.courseId, amount: 0 }],
      today,
      now,
      privileged: false,
    })
    // A admissão do Auth registra cada perfil na conta (lote FC2: o fake segue o registro real).
    for (const profile of [first, second]) ctx.kidsJourneySnapshots.owners.set(profile, account)
    const response = Response.json({
      children: await ctx.legacyChildrenStats.execute(account, [first, second], {
        audience: 'kids',
      }),
    })
    const body = (await response.json()) as { children: ChildStats[] }
    // Lote FK: sem o posto nem as ferramentas pela Jornada; cada irmão com o próprio progresso.
    expect(body.children.map((child) => child.profileId).sort()).toEqual([first, second].sort())
    for (const child of body.children) {
      expect(child).not.toHaveProperty('career')
      expect(child.xp).toBe(10)
    }
  })
  test('resume cada filho da CONTA; perfil de outra conta NÃO vaza', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const account = randomUUID()
    const otherAccount = randomUUID()
    const profileA = randomUUID()
    const profileB = randomUUID()
    const profileC = randomUUID() // de OUTRA conta — não pode voltar

    // Matrícula kids ESPECÍFICA da conta → coloca a conta na coorte do ranking.
    const kidsCourse = seedSampleCourse(ctx.courses, 'curso-kids', 'published', 'kids')
    grantLifetime(ctx.entitlements, { userId: account, courseRef: 'curso-kids' })

    // XP por perfil (kids): A=20 (2 aulas), B=10 (1 aula); C na outra conta.
    await ctx.gamification.award({
      userId: profileA,
      accountId: account,
      audience: 'kids',
      events: [
        { sourceType: 'lesson_complete', sourceId: 'la', amount: 10 },
        { sourceType: 'lesson_complete', sourceId: 'lb', amount: 10 },
      ],
      today,
      now,
      privileged: false,
    })
    await ctx.gamification.award({
      userId: profileB,
      accountId: account,
      audience: 'kids',
      events: [{ sourceType: 'lesson_complete', sourceId: 'lc', amount: 10 }],
      today,
      now,
      privileged: false,
    })
    await ctx.gamification.award({
      userId: profileC,
      accountId: otherAccount,
      audience: 'kids',
      events: [{ sourceType: 'lesson_complete', sourceId: 'ld', amount: 10 }],
      today,
      now,
      privileged: false,
    })

    // 2 projetos do Estúdio entregues pelo perfil A (no curso KIDS — contam na vitrine).
    for (const blockId of [randomUUID(), randomUUID()]) {
      await ctx.studioSubmissions.upsert({
        id: randomUUID(),
        userId: profileA,
        subjectKind: 'learner_profile' as const,
        accountId: account,
        blockId,
        lessonId: randomUUID(),
        courseId: kidsCourse.courseId,
        project: {},
        submittedAt: now,
      })
    }

    for (const profile of [profileA, profileB])
      ctx.kidsJourneySnapshots.owners.set(profile, account)
    ctx.kidsJourneySnapshots.owners.set(profileC, otherAccount)
    const res = Response.json({
      children: await ctx.legacyChildrenStats.execute(account, [profileA, profileB, profileC], {
        audience: 'kids',
      }),
    })
    const body = ((await res.json()) as { children: ChildStats[] }).children

    // Só A e B (C é de outra conta — autorização por account_id).
    expect(new Set(body.map((c) => c.profileId))).toEqual(new Set([profileA, profileB]))

    const a = body.find((c) => c.profileId === profileA)
    expect(a).toBeDefined()
    expect(a?.xp).toBe(20)
    expect(a?.streak.current).toBe(1)
    expect(typeof a?.badgesCount).toBe('number') // contagem reusa listBadges (testada à parte)
    expect(a?.projectsCount).toBe(2)
    expect(a?.submissionsCount).toBe(2)
    expect(a?.coursesCompleted).toBe(0) // sem conclusões semeadas
    expect(a?.coursesInProgress).toBe(0)
    expect(a?.rankingPosition).toBe(1) // mais XP que B

    const b = body.find((c) => c.profileId === profileB)
    expect(b?.xp).toBe(10)
    expect(b?.projectsCount).toBe(0)
    expect(b?.submissionsCount).toBe(0)
    expect(b?.rankingPosition).toBe(2)
  })

  test('a MESMA conta de C enxerga C (não é exclusão cega)', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const account = randomUUID()
    const profile = randomUUID()
    await ctx.gamification.award({
      userId: profile,
      accountId: account,
      audience: 'kids',
      events: [{ sourceType: 'lesson_complete', sourceId: 'l1', amount: 10 }],
      today,
      now,
      privileged: false,
    })
    ctx.kidsJourneySnapshots.owners.set(profile, account)
    const res = Response.json({
      children: await ctx.legacyChildrenStats.execute(account, [profile], { audience: 'kids' }),
    })
    const body = ((await res.json()) as { children: ChildStats[] }).children
    expect(body.map((c) => c.profileId)).toEqual([profile])
    expect(body[0]?.xp).toBe(10)
  })

  test('sem x-internal-token → 401', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const res = await ctx.app.handle(statsRequest(randomUUID(), [randomUUID()], ''))
    expect(res.status).toBe(401)
  })

  test('conta com SÓ a chave-mestra kids ainda entra na coorte (ranking não-nulo)', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const account = randomUUID()
    const profile = randomUUID()
    // ACESSO só pela chave-mestra kids (courseRef null) — antes a coorte exigia
    // matrícula de curso (join por slug) e o ranking sumia.
    seedSampleCourse(ctx.courses, 'curso-kids', 'published', 'kids')
    grantAllKidsCourses(ctx.entitlements, { userId: account })
    await ctx.gamification.award({
      userId: profile,
      accountId: account,
      audience: 'kids',
      events: [{ sourceType: 'lesson_complete', sourceId: 'l1', amount: 10 }],
      today,
      now,
      privileged: false,
    })
    ctx.kidsJourneySnapshots.owners.set(profile, account)
    const res = Response.json({
      children: await ctx.legacyChildrenStats.execute(account, [profile], { audience: 'kids' }),
    })
    const body = ((await res.json()) as { children: ChildStats[] }).children
    expect(body[0]?.rankingPosition).toBe(1) // único na coorte → não-nulo
  })

  test('streak é o de EXIBIÇÃO: sequência quebrada mostra 0 ao pai (não o valor cru)', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now })
    const account = randomUUID()
    const profile = randomUUID()
    seedSampleCourse(ctx.courses, 'curso-kids', 'published', 'kids')
    grantLifetime(ctx.entitlements, { userId: account, courseRef: 'curso-kids' })
    // Perfil com streak CRU "vivo" (5) mas última atividade 8 dias atrás, SEM freeze/férias:
    // a sequência já quebrou. Antes o dashboard mostrava 5 (cru); agora mostra 0 (effectiveStreak).
    const key = `${profile}:kids`
    ctx.gamification.profiles.set(key, {
      userId: profile,
      accountId: account,
      xp: 50,
      streakCurrent: 5,
      streakBest: 9,
      lastActivityDate: '2026-06-10', // 8 dias antes do clock (2026-06-18)
      coinBalance: 0,
      streakFreezes: 0,
      vacationFrom: null,
      vacationTo: null,
    })
    ctx.gamification.accountIds.set(key, account)

    ctx.kidsJourneySnapshots.owners.set(profile, account)
    const res = Response.json({
      children: await ctx.legacyChildrenStats.execute(account, [profile], { audience: 'kids' }),
    })
    const body = ((await res.json()) as { children: ChildStats[] }).children
    expect(body[0]?.streak.current).toBe(0) // quebrado → 0 (o +1 grátis do mês não cobre 7 dias)
    expect(body[0]?.streak.best).toBe(9) // best NUNCA regride
  })

  test('submissionsCount é só da audiência (entrega em curso adulto não conta no kids)', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const account = randomUUID()
    const profile = randomUUID()
    const kids = seedSampleCourse(ctx.courses, 'curso-kids', 'published', 'kids')
    const adult = seedSampleCourse(ctx.courses, 'curso-adulto', 'published', 'adult')
    grantLifetime(ctx.entitlements, { userId: account, courseRef: 'curso-kids' })
    await ctx.gamification.award({
      userId: profile,
      accountId: account,
      audience: 'kids',
      events: [{ sourceType: 'lesson_complete', sourceId: 'l1', amount: 10 }],
      today,
      now,
      privileged: false,
    })
    // 1 entrega kids (conta) + 1 entrega adulta (NÃO conta no dashboard kids).
    await ctx.studioSubmissions.upsert({
      id: randomUUID(),
      userId: profile,
      subjectKind: 'learner_profile' as const,
      accountId: account,
      blockId: randomUUID(),
      lessonId: randomUUID(),
      courseId: kids.courseId,
      project: {},
      submittedAt: now,
    })
    await ctx.studioSubmissions.upsert({
      id: randomUUID(),
      userId: profile,
      subjectKind: 'learner_profile' as const,
      accountId: account,
      blockId: randomUUID(),
      lessonId: randomUUID(),
      courseId: adult.courseId,
      project: {},
      submittedAt: now,
    })
    ctx.kidsJourneySnapshots.owners.set(profile, account)
    const res = Response.json({
      children: await ctx.legacyChildrenStats.execute(account, [profile], { audience: 'kids' }),
    })
    const body = ((await res.json()) as { children: ChildStats[] }).children
    expect(body[0]?.projectsCount).toBe(1) // só a entrega kids
    expect(body[0]?.submissionsCount).toBe(1)
  })
})

describe('Mapa de habilidades na área dos pais (lote 6)', () => {
  test('a semana e o mês de cada filho saem das partes e dos objetivos marcados', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: new Date('2026-11-25T15:00:00.000Z') })
    const account = randomUUID()
    const child = randomUUID()
    const course = seedSampleCourse(ctx.courses, 'curso-mapa', 'published', 'kids')
    grantLifetime(ctx.entitlements, { userId: account, courseRef: 'curso-mapa' })
    await ctx.gamification.award({
      userId: child,
      accountId: account,
      audience: 'kids',
      events: [{ sourceType: 'lesson_complete', sourceId: 'mapa-1', amount: 10 }],
      today: '2026-11-25',
      now: new Date('2026-11-25T12:00:00.000Z'),
      privileged: false,
    })
    const lessonId = course.lessonIds[0]!
    ctx.learningRepository.lessonTitles.set(lessonId, 'Nave Contra Asteroides, aula 5')
    ctx.learningRepository.structures.set(lessonId, {
      revision: 'r1',
      sections: [
        { id: 's-plano', skills: ['planejar'] },
        {
          id: 's-nave',
          completion: {
            version: 1,
            blockIds: [],
            projectChecks: [{ id: 'nave', label: 'Faça a nave atirar', skills: ['testar'] }],
          },
        },
      ] as never,
    })
    const owner = `${account}:${child}:${lessonId}`
    ctx.learningRepository.sectionProgress.set(owner, [
      {
        sectionId: 's-plano',
        revision: 'x',
        completedAt: '2026-11-10T12:00:00.000Z',
        projectPassed: false,
      },
    ])
    ctx.learningRepository.evidence.set(
      owner,
      [false, true].map((passed, n) => ({
        id: randomUUID(),
        kind: 'section_project' as const,
        blockId: null,
        sectionId: 's-nave',
        revision: 'x',
        createdAt: `2026-11-24T10:0${n}:00.000Z`,
        payload: { results: [{ checkId: 'nave', passed }], project: { grande: true } },
      })),
    )
    ctx.kidsJourneySnapshots.owners.set(child, account)
    const response = Response.json({
      children: await ctx.legacyChildrenStats.execute(account, [child], { audience: 'kids' }),
    })
    const body = (await response.json()) as { children: Array<{ skills: unknown }> }
    expect(body.children[0]?.skills).toEqual({
      week: [{ skill: 'testar', count: 1 }],
      month: [
        { skill: 'planejar', count: 1 },
        { skill: 'testar', count: 1 },
      ],
      highlight: {
        skill: 'testar',
        kind: 'objective',
        label: 'Faça a nave atirar',
        attempts: 2,
        lessonTitle: 'Nave Contra Asteroides, aula 5',
      },
    })
  })

  test('filho sem nada marcado recebe listas vazias, sem erro', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: new Date('2026-11-25T15:00:00.000Z') })
    const account = randomUUID()
    const child = randomUUID()
    seedSampleCourse(ctx.courses, 'curso-vazio', 'published', 'kids')
    grantLifetime(ctx.entitlements, { userId: account, courseRef: 'curso-vazio' })
    await ctx.gamification.award({
      userId: child,
      accountId: account,
      audience: 'kids',
      events: [{ sourceType: 'lesson_complete', sourceId: 'vazio-1', amount: 10 }],
      today: '2026-11-25',
      now: new Date('2026-11-25T12:00:00.000Z'),
      privileged: false,
    })
    ctx.kidsJourneySnapshots.owners.set(child, account)
    const response = Response.json({
      children: await ctx.legacyChildrenStats.execute(account, [child], { audience: 'kids' }),
    })
    const body = (await response.json()) as { children: Array<{ skills: unknown }> }
    expect(body.children[0]?.skills).toEqual({ week: [], month: [], highlight: null })
  })
})
