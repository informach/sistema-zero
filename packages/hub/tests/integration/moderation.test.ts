import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessConfig } from '../../src/domain/access/access-config'
import { HubSubjectSnapshotSchema } from '../../src/domain/identity/hub-general-context'
import type {
  ChannelFields,
  SpaceFields,
} from '../../src/domain/ports/community-admin-repository.port'
import type { StudioArtifactGateway } from '../../src/domain/ports/studio-artifact-gateway.port'
import { adminHeaders, buildApp, jsonRequest, learnerHeaders, studentHeaders } from '../helpers'
import { historicalReport } from '../support/historical-report-fixture'

const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }

async function seed(
  ctx: ReturnType<typeof buildApp>,
  over: { space?: Partial<SpaceFields>; channel?: Partial<ChannelFields> } = {},
) {
  const space = await ctx.repo.createSpace({
    slug: `s-${randomUUID().slice(0, 6)}`,
    name: 'S',
    description: null,
    iconUrl: null,
    audience: 'adult',
    accessConfig: PUBLIC,
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
    ...over.space,
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: `c-${randomUUID().slice(0, 6)}`,
    name: 'C',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: null,
    status: 'active',
    ...over.channel,
  })
  return { spaceId: space.id, spaceSlug: space.slug, channelId: channel.id }
}

const postThread = (
  ctx: ReturnType<typeof buildApp>,
  channelId: string,
  headers: Record<string, string>,
) =>
  ctx.app.handle(
    jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
      headers,
      body: { title: 'T', body: 'corpo' },
    }),
  )

describe('moderação', () => {
  test('aprovação: pendente do kid aparece após aprovar', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { spaceId, channelId } = await seed(ctx, {
      space: { audience: 'kids', requiresApproval: true },
    })
    const kid = randomUUID()
    const threadId = (
      (await (await postThread(ctx, channelId, learnerHeaders(kid))).json()) as {
        id: string
      }
    ).id
    const pending = (await (
      await ctx.app.handle(
        jsonRequest('GET', `/hub/admin/pending?spaceId=${spaceId}`, { headers: adminHeaders() }),
      )
    ).json()) as { items: Array<{ id: string; type: string }>; total: number }
    expect(pending.total).toBe(1)
    expect(pending.items[0]).toMatchObject({ id: threadId, type: 'thread' })

    const approve = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${threadId}/approve`, { headers: adminHeaders() }),
    )
    expect(approve.status).toBe(200)

    const others = (await (
      await ctx.app.handle(
        jsonRequest('GET', `/hub/channels/${channelId}/threads`, {
          headers: learnerHeaders(randomUUID()),
        }),
      )
    ).json()) as { items: unknown[] }
    expect(others.items).toHaveLength(1)
  })

  test('audiência pagina pendências; denúncia órfã permanece retida', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const kids = await seed(ctx, {
      space: { audience: 'kids', requiresApproval: true },
    })
    const adult = await seed(ctx, {
      space: { audience: 'adult', requiresApproval: true },
    })
    await postThread(ctx, kids.channelId, learnerHeaders(randomUUID()))
    await postThread(ctx, adult.channelId, studentHeaders(randomUUID()))

    const pending = (await (
      await ctx.app.handle(
        jsonRequest('GET', '/hub/admin/pending?audience=kids&limit=1&offset=0', {
          headers: adminHeaders(),
        }),
      )
    ).json()) as { items: Array<{ spaceId: string }>; total: number }
    expect(pending.total).toBe(1)
    expect(pending.items.map((item) => item.spaceId)).toEqual([kids.spaceId])

    const kidsReportTarget = (
      (await (await postThread(ctx, kids.channelId, adminHeaders())).json()) as { id: string }
    ).id
    const adultReportTarget = (
      (await (await postThread(ctx, adult.channelId, adminHeaders())).json()) as { id: string }
    ).id
    for (const targetId of [kidsReportTarget, adultReportTarget]) {
      await historicalReport(ctx, targetId, studentHeaders(randomUUID()), 'revisar')
    }
    ctx.threadRepo.threads = ctx.threadRepo.threads.filter(
      (thread) => thread.id !== kidsReportTarget,
    )

    const before = structuredClone(ctx.moderationRepo.reports)
    for (const path of [
      '/hub/admin/reports?audience=kids&status=open&limit=1&offset=0',
      '/hub/admin/reports?audience=adult&status=open',
    ]) {
      const response = await ctx.app.handle(jsonRequest('GET', path, { headers: adminHeaders() }))
      expect(response.status).toBe(503)
    }
    await ctx.repo.deleteSpace(kids.spaceId)
    expect(
      (
        await ctx.app.handle(
          jsonRequest('GET', '/hub/admin/reports?audience=kids&status=open', {
            headers: adminHeaders(),
          }),
        )
      ).status,
    ).toBe(503)
    expect(ctx.moderationRepo.reports).toEqual(before)
  })

  test('fila traz servidor, canal, autores, tópico pai, resposta e anexos', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { spaceId, channelId } = await seed(ctx, {
      space: { name: 'Clube Kids', audience: 'kids', requiresApproval: true },
      channel: { name: 'Projetos' },
    })
    const parentAuthor = randomUUID()
    const threadId = (
      (await (
        await postThread(
          ctx,
          channelId,
          learnerHeaders(parentAuthor, {
            'x-auth-kids-context': 'student',
            'x-auth-account-id': parentAuthor,
            'x-auth-user-name': 'Lia',
          }),
        )
      ).json()) as { id: string }
    ).id
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${threadId}/approve`, { headers: adminHeaders() }),
    )

    const replyAuthor = randomUUID()
    const replyId = (
      (await (
        await ctx.app.handle(
          jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
            headers: learnerHeaders(replyAuthor, { 'x-auth-user-name': 'Bia' }),
            body: { body: 'x'.repeat(300) },
          }),
        )
      ).json()) as { id: string }
    ).id
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/comments/${replyId}/approve`, { headers: adminHeaders() }),
    )

    const targetAuthor = randomUUID()
    const accountId = randomUUID()
    const targetId = (
      (await (
        await ctx.app.handle(
          jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
            headers: learnerHeaders(targetAuthor, {
              'x-auth-kids-context': 'student',
              'x-auth-account-id': accountId,
              // A sessão de perfil leva o nome da criança em `x-auth-profile-name` (claim pfl).
              'x-auth-profile-name': 'Nina',
            }),
            body: { body: 'Minha resposta completa', replyToId: replyId },
          }),
        )
      ).json()) as { id: string }
    ).id
    const attachmentId = randomUUID()
    await ctx.attachmentRepo.create({
      id: attachmentId,
      ownerId: targetAuthor,
      kind: 'image',
      storageRef: `r2ugc:${attachmentId}`,
      mime: 'image/png',
      sizeBytes: 1234,
      originalName: 'desenho.png',
      now: new Date(),
    })
    ctx.attachmentRepo.linkMany([attachmentId], { commentId: targetId })

    const pending = (await (
      await ctx.app.handle(
        jsonRequest('GET', `/hub/admin/pending?spaceId=${spaceId}`, { headers: adminHeaders() }),
      )
    ).json()) as {
      items: Array<{
        id: string
        authorAccountId: string | null
        authorDisplayName: string | null
        attachments: Array<{ id: string; originalName: string }>
        context: {
          spaceName: string
          spaceAudience: string
          channelName: string
          thread: { id: string; body: string } | null
          replyTo: { id: string; body: string } | null
        }
      }>
    }
    expect(pending.items).toHaveLength(1)
    expect(pending.items[0]).toMatchObject({
      id: targetId,
      authorAccountId: null,
      authorKind: 'learner_profile',
      authorDisplayName: 'Nina',
      attachments: [{ id: attachmentId, originalName: 'desenho.png' }],
      context: {
        spaceName: 'Clube Kids',
        spaceAudience: 'kids',
        channelName: 'Projetos',
        thread: { id: threadId, body: 'corpo' },
        replyTo: { id: replyId, body: `${'x'.repeat(240)}…` },
      },
    })
  })

  test('serviço legado isolado mantém best-effort; não é o decisor das rotas nativas', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx, {
      space: { audience: 'kids', requiresApproval: true },
    })
    const threadId = (
      (await (await postThread(ctx, channelId, learnerHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id
    ctx.moderationRepo.logAction = async () => {
      throw new Error('auditoria indisponível')
    }

    // A autoridade/falha atômica nova é provada por SQL em general-subjects.test.ts.
    const approve = await ctx.legacyModerationProtocol.approveThread(
      '11111111-1111-1111-1111-111111111111',
      threadId,
    )
    expect(approve).toEqual({ ok: true })
    expect((await ctx.threadRepo.findThreadById(threadId))?.status).toBe('visible')
  })

  test('denúncia histórica não é lida nem resolvida pela moderação comum', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { spaceId, channelId } = await seed(ctx)
    const authorId = randomUUID()
    const threadId = (
      (await (
        await postThread(ctx, channelId, studentHeaders(authorId, { 'x-auth-user-name': 'Caio' }))
      ).json()) as {
        id: string
      }
    ).id
    const reportAttachmentId = randomUUID()
    await ctx.attachmentRepo.create({
      id: reportAttachmentId,
      ownerId: authorId,
      kind: 'document',
      storageRef: `r2ugc:${reportAttachmentId}`,
      mime: 'text/plain',
      sizeBytes: 42,
      originalName: 'evidencia.txt',
      now: new Date(),
    })
    ctx.attachmentRepo.linkMany([reportAttachmentId], { threadId })

    const reporterId = randomUUID()
    const reporterAccountId = randomUUID()
    await historicalReport(
      ctx,
      threadId,
      studentHeaders(reporterId, {
        'x-auth-kids-context': 'student',
        'x-auth-account-id': reporterAccountId,
        'x-auth-user-name': 'Luna',
      }),
      'spam',
    )

    const before = structuredClone(ctx.moderationRepo.reports)
    const response = await ctx.app.handle(
      jsonRequest('GET', `/hub/admin/reports?spaceId=${spaceId}&status=open`, {
        headers: adminHeaders(),
      }),
    )
    expect(response.status).toBe(503)
    expect(await response.text()).not.toContain('Luna')
    const report = ctx.moderationRepo.reports[0]
    if (!report) throw new Error('Fixture sem denúncia histórica')
    const resolved = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/reports/${report.id}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'resolve' },
      }),
    )
    expect(resolved.status).toBe(503)
    expect(ctx.moderationRepo.reports).toEqual(before)
  })

  test('denúncia permanece em hold quando o alvo não existe mais', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { spaceId, channelId } = await seed(ctx)
    const threadId = (
      (await (await postThread(ctx, channelId, studentHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id
    await historicalReport(ctx, threadId, studentHeaders(randomUUID()), 'conteúdo removido')
    ctx.threadRepo.threads = ctx.threadRepo.threads.filter((thread) => thread.id !== threadId)

    const response = await ctx.app.handle(
      jsonRequest('GET', `/hub/admin/reports?spaceId=${spaceId}&status=open`, {
        headers: adminHeaders(),
      }),
    )
    expect(response.status).toBe(503)
    expect(await response.text()).not.toContain('conteúdo removido')
    expect(ctx.moderationRepo.reports).toHaveLength(1)
  })

  test('ocultar tópico some da listagem do aluno', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx)
    const threadId = (
      (await (await postThread(ctx, channelId, studentHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${threadId}/hide`, { headers: adminHeaders() }),
    )
    const list = (await (
      await ctx.app.handle(
        jsonRequest('GET', `/hub/channels/${channelId}/threads`, {
          headers: studentHeaders(randomUUID()),
        }),
      )
    ).json()) as { items: unknown[] }
    expect(list.items).toHaveLength(0)
  })

  test('transições de moderação inválidas não reabrem conteúdo terminal ou repetem ação', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx, { space: { requiresApproval: true } })

    const pendingId = (
      (await (await postThread(ctx, channelId, studentHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id
    const rejected = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${pendingId}/reject`, { headers: adminHeaders() }),
    )
    expect(rejected.status).toBe(200)
    const hideRejected = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${pendingId}/hide`, { headers: adminHeaders() }),
    )
    expect(hideRejected.status).toBe(409)
    const approveRejected = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${pendingId}/approve`, { headers: adminHeaders() }),
    )
    expect(approveRejected.status).toBe(409)
    expect(ctx.threadRepo.threads.find((thread) => thread.id === pendingId)?.status).toBe(
      'rejected',
    )

    const visibleId = (
      (await (await postThread(ctx, channelId, adminHeaders())).json()) as { id: string }
    ).id
    const hidden = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${visibleId}/hide`, { headers: adminHeaders() }),
    )
    expect(hidden.status).toBe(200)
    const hiddenAgain = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${visibleId}/hide`, { headers: adminHeaders() }),
    )
    expect(hiddenAgain.status).toBe(409)
    const deleted = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${visibleId}/delete`, { headers: adminHeaders() }),
    )
    expect(deleted.status).toBe(200)
    const hideDeleted = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${visibleId}/hide`, { headers: adminHeaders() }),
    )
    expect(hideDeleted.status).toBe(409)
    expect(ctx.threadRepo.threads.find((thread) => thread.id === visibleId)?.status).toBe('deleted')
  })

  test('trancar tópico bloqueia comentário do aluno', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx)
    const threadId = (
      (await (await postThread(ctx, channelId, studentHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${threadId}/lock`, { headers: adminHeaders() }),
    )
    const comment = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
        headers: studentHeaders(randomUUID()),
        body: { body: 'oi' },
      }),
    )
    expect(comment.status).toBe(403)
  })

  test('silenciar bloqueia post mas permite reagir; banir bloqueia ambos; unmute libera', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { spaceId, channelId } = await seed(ctx)
    const user = randomUUID()
    const threadId = (
      (await (await postThread(ctx, channelId, studentHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id

    // mute
    await ctx.app.handle(
      jsonRequest('POST', '/hub/admin/mutes', {
        headers: adminHeaders(),
        body: { subject: { kind: 'adult_account', accountId: user }, spaceId },
      }),
    )
    const mutedPost = await postThread(ctx, channelId, studentHeaders(user))
    expect(mutedPost.status).toBe(403)
    const mutedReact = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${threadId}/reactions`, {
        headers: studentHeaders(user),
        body: { emoji: '👍' },
      }),
    )
    expect(mutedReact.status).toBe(200) // silenciado ainda reage

    // unmute → posta de novo
    await ctx.app.handle(
      jsonRequest('POST', '/hub/admin/mutes/remove', {
        headers: adminHeaders(),
        body: { subject: { kind: 'adult_account', accountId: user }, spaceId },
      }),
    )
    expect((await postThread(ctx, channelId, studentHeaders(user))).status).toBe(201)

    // ban → nem posta nem reage
    const banned = randomUUID()
    await ctx.app.handle(
      jsonRequest('POST', '/hub/admin/bans', {
        headers: adminHeaders(),
        body: { subject: { kind: 'adult_account', accountId: banned }, spaceId },
      }),
    )
    expect((await postThread(ctx, channelId, studentHeaders(banned))).status).toBe(403)
    const bannedReact = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${threadId}/reactions`, {
        headers: studentHeaders(banned),
        body: { emoji: '👍' },
      }),
    )
    expect(bannedReact.status).toBe(403)
  })

  test('apagar post de vitrine limpa o R2 (playId + capa); OCULTAR não', async () => {
    const calls: Array<{ authorId: string; playId: string; coverUrl: string | null }> = []
    const studioArtifacts: StudioArtifactGateway = {
      async cleanupShowcaseArtifacts(args) {
        calls.push(args)
        return true
      },
    }
    const ctx = buildApp({ fixturePersonalBand: 'construtor', studioArtifacts })
    const { channelId } = await seed(ctx, { space: { audience: 'kids' } })
    const cover = 'https://cdn.example/studio/cover/abc/def.webp'
    const playId = randomUUID()
    const { thread } = await ctx.threadRepo.createShowcaseThread({
      id: randomUUID(),
      channelId,
      authorId: randomUUID(),
      authorDisplayName: 'Mika',
      authorPublic: false,
      title: 'Meu Jogo',
      slug: `meu-jogo-${randomUUID().slice(0, 6)}`,
      body: 'oi',
      coverImageUrl: cover,
      playId,
      idempotencyKey: randomUUID(),
      now: new Date(),
    })

    // Ocultar é REVERSÍVEL → NÃO limpa (des-ocultar precisa do artefato).
    const hidden = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/hide`, { headers: adminHeaders() }),
    )
    expect(hidden.status).toBe(200)
    expect(calls).toHaveLength(0)

    // Apagar é TERMINAL → limpa com o playId + a capa.
    const deleted = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/delete`, { headers: adminHeaders() }),
    )
    expect(deleted.status).toBe(200)
    expect(calls).toEqual([{ authorId: thread.authorId, playId, coverUrl: cover }])
  })

  test('apagar tópico NÃO-vitrine não chama a limpeza de R2', async () => {
    const calls: unknown[] = []
    const studioArtifacts: StudioArtifactGateway = {
      async cleanupShowcaseArtifacts(args) {
        calls.push(args)
        return true
      },
    }
    const ctx = buildApp({ fixturePersonalBand: 'construtor', studioArtifacts })
    const { channelId } = await seed(ctx)
    const threadId = (
      (await (await postThread(ctx, channelId, studentHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id
    const deleted = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${threadId}/delete`, { headers: adminHeaders() }),
    )
    expect(deleted.status).toBe(200)
    expect(calls).toHaveLength(0)
  })

  test('aprovar tópico do Clube kids RECOMPENSA a criança (webhook de contribuição)', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx, {
      space: { audience: 'kids', requiresApproval: true },
    })
    const kid = randomUUID()
    ctx.members.learnerCreatorsByProfile.set(kid, kid)
    const threadId = (
      (await (await postThread(ctx, channelId, learnerHeaders(kid))).json()) as { id: string }
    ).id
    // Pendente ainda não rende — só a APROVAÇÃO.
    expect(ctx.members.clubContributions).toHaveLength(0)

    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${threadId}/approve`, { headers: adminHeaders() }),
    )
    expect(ctx.members.clubContributions).toEqual([
      { userId: kid, accountId: kid, audience: 'kids', kind: 'thread', contentId: threadId },
    ])
  })

  test('rejeitar NÃO recompensa; aprovação adulta recompensa somente o público adulto', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const kids = await seed(ctx, { space: { audience: 'kids', requiresApproval: true } })
    const rejected = (
      (await (await postThread(ctx, kids.channelId, learnerHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${rejected}/reject`, { headers: adminHeaders() }),
    )
    expect(ctx.members.clubContributions).toHaveLength(0)

    const adult = await seed(ctx, { space: { audience: 'adult', requiresApproval: true } })
    const t2 = (
      (await (await postThread(ctx, adult.channelId, studentHeaders(randomUUID()))).json()) as {
        id: string
      }
    ).id
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${t2}/approve`, { headers: adminHeaders() }),
    )
    expect(ctx.members.clubContributions).toHaveLength(1)
    expect(ctx.members.clubContributions[0]?.audience).toBe('adult')
  })

  test('silenciar com expiresAt inválido → 400', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { spaceId } = await seed(ctx)
    const res = await ctx.app.handle(
      jsonRequest('POST', '/hub/admin/mutes', {
        headers: adminHeaders(),
        body: {
          subject: { kind: 'adult_account', accountId: randomUUID() },
          spaceId,
          expiresAt: 'not-a-date',
        },
      }),
    )
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR')
  })
})

describe('motivo da moderação do Mural → recado ao aluno', () => {
  const seedShowcase = async (ctx: ReturnType<typeof buildApp>, authorId: string) => {
    const { channelId } = await seed(ctx, { space: { audience: 'kids' } })
    const created = await ctx.threadRepo.createShowcaseThread({
      id: randomUUID(),
      channelId,
      authorId,
      authorDisplayName: 'Bento',
      authorPublic: false,
      title: 'Meu jogo de nave',
      slug: `jogo-${randomUUID().slice(0, 6)}`,
      body: 'joguinho',
      coverImageUrl: null,
      playId: randomUUID(),
      idempotencyKey: randomUUID(),
      now: new Date(),
    })
    // O repositório de publicação devolve a linha sem o vínculo de sujeito; o vínculo sintético
    // desta fixture vai no registro guardado, que é o que a moderação relê.
    const thread = ctx.threadRepo.threads.find((row) => row.id === created.thread.id)
    if (!thread) throw new Error('Fixture de vitrine ausente.')
    thread.authorAccountId = ctx.members.fixtureCreatorAccountId
    thread.authorSubject = HubSubjectSnapshotSchema.parse({
      subjectKind: 'learner_profile',
      subjectId: authorId,
      creatorAccountSnapshotId: ctx.members.fixtureCreatorAccountId,
      subjectCreatedAt: '2020-01-01T00:00:00.123456Z',
    })
    return thread
  }

  test('esconder um jogo COM motivo notifica o members (recado ao aluno)', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const kid = randomUUID()
    const thread = await seedShowcase(ctx, kid)

    const res = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/hide`, {
        headers: adminHeaders({ 'x-auth-user-name': 'Helena Oliveira' }),
        body: { reason: 'Escondi porque a capa tinha um palavrão. Troque e publique de novo!' },
      }),
    )
    expect(res.status).toBe(200)
    expect(ctx.members.moderationMessages).toHaveLength(1)
    const msg = ctx.members.moderationMessages[0]
    expect(msg?.userId).toBe(kid)
    expect(msg?.contextRef).toBe(thread.id)
    expect(msg?.audience).toBe('kids')
    expect(msg?.moderatorName).toBe('Helena')
    expect(msg?.title).toBe('Meu jogo de nave')
  })

  test('recusar COM motivo também notifica', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const thread = await seedShowcase(ctx, randomUUID())
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/reject`, {
        headers: adminHeaders(),
        body: { reason: 'Este não é seu jogo — publique um que você fez.' },
      }),
    )
    expect(ctx.members.moderationMessages).toHaveLength(1)
  })

  test('esconder SEM motivo NÃO notifica (comportamento antigo)', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const thread = await seedShowcase(ctx, randomUUID())
    const res = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/hide`, { headers: adminHeaders() }),
    )
    expect(res.status).toBe(200)
    expect(ctx.members.moderationMessages).toHaveLength(0)
  })

  test('post do fórum (não-vitrine) com motivo NÃO gera recado de Mural', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx, { space: { audience: 'kids' } })
    const created = (await (await postThread(ctx, channelId, adminHeaders())).json()) as {
      id: string
    }
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${created.id}/hide`, {
        headers: adminHeaders(),
        body: { reason: 'oi' },
      }),
    )
    expect(ctx.members.moderationMessages).toHaveLength(0)
  })
})
