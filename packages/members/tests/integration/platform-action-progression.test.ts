import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection, type PlatformAction } from '@sistemazero/core/learning'
import { ResolvedLearnerStorageScopeSchema } from '@sistemazero/core/learning-identity'
import { PALETTES } from '@sistemazero/core/palette'
import { defaultAvatarConfig } from '../../src/domain/avatar/avatar-config'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { DEFAULT_ROOM_WALL_COLORS, defaultRoomState } from '../../src/domain/room/room-catalog'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

function setup(action: PlatformAction) {
  let identityState: 'resolved' | 'denied' | 'unavailable' = 'resolved'
  const now = new Date(),
    creator = randomUUID(),
    env = buildApp({
      now,
      internalToken: 'members-private',
      learnerStorageAuthority: {
        async read(actor) {
          if (identityState === 'denied') return { state: 'denied', actor }
          if (identityState === 'unavailable') throw new LearningIdentityUnavailableError()
          return ResolvedLearnerStorageScopeSchema.parse({
            state: 'resolved',
            actor,
            verifiedActor: {
              kind: 'learner',
              actorId: actor.userId,
              sessionId: actor.sessionId,
              effectiveProfileId: actor.profileId,
              familyId: null,
              supportCaseId: null,
              authorizationVersion: 1,
            },
            identity: {
              kind: 'learner_profile',
              profileId: actor.profileId,
              creatorAccountSnapshotId: creator,
            },
            authorizationVersion: 1,
            checkedAt: now.toISOString(),
            validUntil: new Date(now.getTime() + 2000).toISOString(),
          })
        },
      },
    }),
    course = seedSampleCourse(env.courses, 'tour', 'published', 'kids')
  const owner = { userId: randomUUID(), accountId: randomUUID() },
    sibling = randomUUID()
  const sessionId = randomUUID()
  let authorizer: string = owner.accountId
  const lessonId = course.lessonIds[0],
    sectionId = randomUUID(),
    nextId = randomUUID(),
    revision = randomUUID()
  grantLifetime(env.entitlements, { userId: owner.accountId, courseRef: course.slug })
  env.courses.blocks = env.courses.blocks.filter((block) => block.lessonId !== lessonId)
  const dialogueId = randomUUID()
  env.courses.blocks.push({
    id: dialogueId,
    lessonId,
    kind: 'dialogue',
    contentRevision: 'a'.repeat(32),
    sortOrder: 0,
    content: { kind: 'dialogue', pose: 'speaking', text: 'Deixe do seu jeito!' },
  })
  env.learningRepository.structures.set(lessonId, {
    revision,
    sections: [
      {
        ...defaultLessonSection(sectionId, 'Sua missão', [dialogueId]),
        completion: { version: 1, blockIds: [], platformAction: action },
      },
      {
        ...defaultLessonSection(nextId, 'Outra missão', []),
        completion: { version: 1, blockIds: [], platformAction: 'customize-room' },
      },
    ],
  })
  const request = (path: string, method = 'GET', body?: unknown, userId = owner.userId) =>
    env.app.handle(
      new Request(`http://localhost/members${path}`, {
        method,
        headers: {
          'x-internal-token': 'members-private',
          'x-auth-user-status': 'active',
          'x-auth-kids-context': 'student',
          'x-auth-kids-session-id': sessionId,
          'x-auth-user-id': userId,
          'x-auth-account-id': authorizer,
          'content-type': 'application/json',
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  const verify = (target = sectionId, rev = revision, userId = owner.userId) =>
    request(
      `/lessons/${lessonId}/sections/${target}/action-check`,
      'POST',
      { revision: rev },
      userId,
    )
  const ownAccountRequest = (method = 'GET', body?: unknown) =>
    env.app.handle(
      new Request('http://localhost/members/preferences', {
        method,
        headers: {
          'x-internal-token': 'members-private',
          'x-auth-user-status': 'active',
          'x-auth-user-id': owner.userId,
          'content-type': 'application/json',
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  return {
    ...env,
    course,
    owner,
    sibling,
    lessonId,
    sectionId,
    nextId,
    revision,
    request,
    verify,
    ownAccountRequest,
    setAuthorizer(value: string) {
      authorizer = value
    },
    setIdentityState(value: typeof identityState) {
      identityState = value
    },
  }
}

describe('platform actions as section criteria', () => {
  test('the composed color writer and lesson reader distinguish adult and child with the same UUID', async () => {
    const ctx = setup('change-theme')
    expect((await ctx.ownAccountRequest('PUT', { palette: 'pink' })).status).toBe(200)
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: false })
    expect((await ctx.request('/preferences', 'PUT', { palette: 'green' })).status).toBe(200)
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: true, palette: 'green' })
    expect(await (await ctx.ownAccountRequest()).json()).toEqual({ palette: 'pink' })
    expect((await ctx.request('/preferences', 'PUT', { palette: null })).status).toBe(200)
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: false })
    expect(await (await ctx.ownAccountRequest()).json()).toEqual({ palette: 'pink' })
  })
  test('a different current authorizer does not move the child preference or reset the lesson criterion', async () => {
    const ctx = setup('change-theme'),
      nextAuthorizer = randomUUID()
    expect((await ctx.request('/preferences', 'PUT', { palette: 'teal' })).status).toBe(200)
    grantLifetime(ctx.entitlements, { userId: nextAuthorizer, courseRef: ctx.course.slug })
    ctx.setAuthorizer(nextAuthorizer)
    expect(await (await ctx.request('/preferences')).json()).toEqual({ palette: 'teal' })
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: true, palette: 'teal' })
  })
  test.each([
    ['denied', 403],
    ['unavailable', 503],
  ] as const)('an identity %s prevents palette writes and completion evidence', async (state, status) => {
    const ctx = setup('change-theme')
    expect((await ctx.request('/preferences', 'PUT', { palette: 'green' })).status).toBe(200)
    ctx.setIdentityState(state)
    expect((await ctx.request('/preferences')).status).toBe(status)
    expect((await ctx.request('/preferences', 'PUT', { palette: 'pink' })).status).toBe(status)
    expect((await ctx.verify()).status).toBe(status)
    expect(await ctx.learningRepository.listEvidence(ctx.owner, ctx.lessonId)).toEqual([])
    ctx.setIdentityState('resolved')
    expect(await (await ctx.request('/preferences')).json()).toEqual({ palette: 'green' })
  })
  test('the drawn avatar does not pass, even saved by the swap; a choice the child saved passes', async () => {
    const ctx = setup('customize-avatar')
    expect(await (await ctx.verify()).json()).toMatchObject({
      passed: false,
      sectionProgress: {
        completed: 0,
        // O item TIPADO da faixa do rodapé (30/09/2026): a ação da plataforma, na voz da criança.
        sections: [
          {
            pendingItems: [
              {
                kind: 'platform-action',
                text: 'Depois de personalizar o avatar, toque em "Verificar minha ação"',
              },
            ],
            pending: ['Depois de personalizar o avatar, toque em "Verificar minha ação"'],
          },
          {
            status: 'locked',
            pendingItems: [{ kind: 'locked', text: 'Conclua a parte anterior' }],
          },
        ],
      },
    })
    // O sorteado gravado pela troca (sem `customized`) não conta.
    await ctx.avatar.upsertConfig(
      ctx.owner.userId,
      ctx.owner.accountId,
      'kids',
      defaultAvatarConfig(ctx.owner.userId),
      new Date(),
    )
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: false })
    const config = { ...defaultAvatarConfig(ctx.owner.userId), customized: true }
    await ctx.avatar.upsertConfig(ctx.owner.userId, ctx.owner.accountId, 'kids', config, new Date())
    expect(await (await ctx.verify()).json()).toMatchObject({
      passed: true,
      avatarSlots: config.slots,
      sectionProgress: { completed: 1 },
    })
    expect(await (await ctx.verify(ctx.sectionId, ctx.revision, ctx.sibling)).json()).toMatchObject(
      { passed: false },
    )
    const evidence = await ctx.learningRepository.listEvidence(ctx.owner, ctx.lessonId)
    expect(evidence.some((item) => item.kind === 'platform_action')).toBe(true)
    await ctx.avatar.upsertConfig(
      ctx.owner.userId,
      ctx.owner.accountId,
      'kids',
      defaultAvatarConfig(ctx.owner.userId),
      new Date(),
    )
    expect(
      await (await ctx.request(`/courses/${ctx.course.slug}/lessons/${ctx.lessonId}`)).json(),
    ).toMatchObject({ sectionProgress: { completed: 1 } })
  })
  test('locked and stale checks cannot create completion', async () => {
    const ctx = setup('customize-avatar')
    expect((await ctx.verify(ctx.nextId)).status).toBe(423)
    expect((await ctx.verify(ctx.sectionId, randomUUID())).status).toBe(409)
    expect((await ctx.verify(randomUUID())).status).toBe(404)
  })
  test('room defaults explicitly saved still do not pass; a different saved wall does', async () => {
    const ctx = setup('customize-room')
    await ctx.room.upsertState(
      ctx.owner.userId,
      ctx.owner.accountId,
      'kids',
      {
        ...defaultRoomState(),
        floor: 'piso-madeira-clara',
        lighting: 'dia',
        wallColors: DEFAULT_ROOM_WALL_COLORS,
      },
      new Date(),
    )
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: false })
    await ctx.room.upsertState(
      ctx.owner.userId,
      ctx.owner.accountId,
      'kids',
      { ...defaultRoomState(), wallColors: { left: '#a6d8b9' } },
      new Date(),
    )
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: true })
  })
  test('a acao passa com QUALQUER cor escolhida, e nao passa sem escolha', async () => {
    const ctx = setup('change-theme')
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: false })
    // Formato invalido morre na borda, com a uniao derivada de PALETTES.
    expect((await ctx.request('/preferences', 'PUT', { palette: 'roxo' })).status).toBe(400)
    // O irmao escolher nao faz esta crianca passar: a preferencia e por PERFIL.
    expect(
      (await ctx.request('/preferences', 'PUT', { palette: 'pink' }, ctx.sibling)).status,
    ).toBe(200)
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: false })
    // ⭐ TODA paleta do catalogo passa. O laco e o que impede um swatch novo de reprovar em
    // silencio: a regua e "escolheu uma cor", nunca "escolheu a cor X".
    for (const palette of PALETTES) {
      expect((await ctx.request('/preferences', 'PUT', { palette })).status).toBe(200)
      expect(await (await ctx.request('/preferences')).json()).toEqual({ palette })
      expect(await (await ctx.verify()).json()).toMatchObject({ passed: true, palette })
    }
    // E voltar para "nunca escolhi" reprova de novo.
    expect((await ctx.request('/preferences', 'PUT', { palette: null })).status).toBe(200)
    expect(await (await ctx.verify()).json()).toMatchObject({ passed: false })
  })
})
