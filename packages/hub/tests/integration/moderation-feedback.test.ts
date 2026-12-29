import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canAppealModerated,
  reportOutcome,
} from '../../src/application/moderation/feedback.service'
import type { AccessConfig } from '../../src/domain/access/access-config'
import {
  adminHeaders,
  buildApp,
  jsonRequest,
  learnerHeaders,
  postApprovedThreadRequest,
} from '../helpers'
import { historicalReport } from '../support/historical-report-fixture'

// Relatos ficam protegidos; quem teve a publicação
// tirada do ar vê o motivo e pode pedir revisão uma vez; a equipe decide na fila de pedidos.

const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }

async function seed(ctx: ReturnType<typeof buildApp>) {
  const space = await ctx.repo.createSpace({
    slug: `s-${randomUUID().slice(0, 6)}`,
    name: 'Clube',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: PUBLIC,
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: `c-${randomUUID().slice(0, 6)}`,
    name: 'Geral',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: false,
    status: 'active',
  })
  return { spaceId: space.id, channelId: channel.id }
}

async function json<T>(res: Response): Promise<T> {
  return (await res.json()) as T
}

type MyModeration = {
  unseen: number
  reportsState: 'protected_hold'
  reports: []
  removed: Array<{
    targetType: string
    targetId: string
    status: string
    excerpt: string
    reason: string | null
    canAppeal: boolean
    appeal: { status: string; note: string | null } | null
  }>
}

describe('retorno da moderação e pedido de revisão', () => {
  test('autor qualificado não reabre comentário ocultado por troca de mural', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' }),
      { channelId } = await seed(ctx),
      author = randomUUID(),
      headers = learnerHeaders(author)
    const threadResponse = await postApprovedThreadRequest(
      ctx.app,
      jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
        headers,
        body: { title: 'Projeto para comentar', body: 'corpo' },
      }),
    )
    expect(threadResponse.status).toBe(201)
    const thread = await json<{ id: string }>(threadResponse)
    const response = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${thread.id}/comments`, {
        headers,
        body: { body: 'Comentário do autor' },
      }),
    )
    expect(response.status).toBe(201)
    const created = await json<{ id: string }>(response),
      comment = ctx.threadRepo.comments.find((row) => row.id === created.id)
    if (!comment) throw new Error('Comentário qualificado não criado.')
    comment.status = 'hidden'
    comment.hiddenByMove = true
    const appeal = await ctx.app.handle(
      jsonRequest('POST', `/hub/comments/${comment.id}/appeal`, {
        headers,
        body: { message: 'Quero rever' },
      }),
    )
    expect(appeal.status).toBe(409)
    expect(ctx.moderationRepo.appeals).toHaveLength(0)
    expect(comment.status).toBe('hidden')
  })
  test('esconder preserva o histórico protegido; autor vê motivo próprio e recurso', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx)
    const author = randomUUID()
    const reporter = randomUUID()
    const thread = await json<{ id: string }>(
      await postApprovedThreadRequest(
        ctx.app,
        jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
          headers: learnerHeaders(author),
          body: { title: 'Meu jogo de nave', body: 'corpo' },
        }),
      ),
    )
    await historicalReport(ctx, thread.id, learnerHeaders(reporter), 'palavrão no título')
    // Antes da decisão: em análise, nada novo.
    const before = await json<MyModeration>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-moderation', { headers: learnerHeaders(reporter) }),
      ),
    )
    expect(before.reportsState).toBe('protected_hold')
    expect(before.reports).toEqual([])
    expect(before.unseen).toBe(0)

    const hide = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/hide`, {
        headers: adminHeaders(),
        body: { reason: 'O título tem uma palavra que não usamos aqui.' },
      }),
    )
    expect(hide.status).toBe(200)
    // A denúncia foi fechada junto (sem a equipe precisar resolvê-la à mão).
    expect(ctx.moderationRepo.reports[0]?.status).toBe('resolved')

    const reporterView = await json<MyModeration>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-moderation', { headers: learnerHeaders(reporter) }),
      ),
    )
    expect(reporterView.reportsState).toBe('protected_hold')
    expect(reporterView.reports).toEqual([])
    expect(reporterView.unseen).toBe(0)
    // Quem denunciou nunca recebe o conteúdo de outra pessoa.
    expect(JSON.stringify(reporterView)).not.toContain('Meu jogo de nave')

    const authorView = await json<MyModeration>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-moderation', { headers: learnerHeaders(author) }),
      ),
    )
    expect(authorView.removed).toMatchObject([
      {
        targetType: 'thread',
        targetId: thread.id,
        status: 'hidden',
        excerpt: 'Meu jogo de nave',
        reason: 'O título tem uma palavra que não usamos aqui.',
        canAppeal: true,
        appeal: null,
      },
    ])
    expect(authorView.unseen).toBe(1)

    const seen = await ctx.app.handle(
      jsonRequest('POST', '/hub/my-moderation/seen', { headers: learnerHeaders(reporter) }),
    )
    expect(seen.status).toBe(200)
    const after = await json<MyModeration>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-moderation', { headers: learnerHeaders(reporter) }),
      ),
    )
    expect(after.unseen).toBe(0)
  })

  test('pedido de revisão aceito volta o tópico ao ar; um por publicação; só do autor', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx)
    const author = randomUUID()
    const thread = await json<{ id: string }>(
      await postApprovedThreadRequest(
        ctx.app,
        jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
          headers: learnerHeaders(author),
          body: { title: 'Dúvida do laço', body: 'como repete?' },
        }),
      ),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/hide`, { headers: adminHeaders() }),
    )
    // Outra pessoa não pede revisão do que não é dela (responde como inexistente).
    const stranger = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${thread.id}/appeal`, {
        headers: learnerHeaders(randomUUID()),
        body: { message: 'volta' },
      }),
    )
    expect(stranger.status).toBe(404)

    const appeal = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${thread.id}/appeal`, {
        headers: learnerHeaders(author),
        body: { message: 'Era só uma dúvida sobre o laço.' },
      }),
    )
    expect(appeal.status).toBe(200)
    const again = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${thread.id}/appeal`, {
        headers: learnerHeaders(author),
        body: { message: 'de novo' },
      }),
    )
    expect(again.status).toBe(409)
    expect((await json<{ error: { code: string } }>(again)).error.code).toBe('APPEAL_EXISTS')

    const queue = await json<{
      items: Array<{ id: string; message: string; targetId: string }>
      total: number
    }>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/admin/appeals?status=open&audience=kids', {
          headers: adminHeaders(),
        }),
      ),
    )
    expect(queue.total).toBe(1)
    expect(queue.items[0]).toMatchObject({
      message: 'Era só uma dúvida sobre o laço.',
      targetId: thread.id,
    })

    const accept = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/appeals/${queue.items[0]?.id}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'accept' },
      }),
    )
    expect(accept.status).toBe(200)
    expect(ctx.threadRepo.threads.find((t) => t.id === thread.id)?.status).toBe('visible')
    // Decidir de novo o mesmo pedido: já não está aberto.
    const twice = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/appeals/${queue.items[0]?.id}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'deny' },
      }),
    )
    expect(twice.status).toBe(404)

    const authorView = await json<MyModeration>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-moderation', { headers: learnerHeaders(author) }),
      ),
    )
    expect(authorView.removed[0]).toMatchObject({
      status: 'visible',
      canAppeal: false,
      appeal: { status: 'accepted' },
    })
  })

  test('comentário escondido: pedido negado com a nota da equipe; apagado não tem pedido', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { channelId } = await seed(ctx)
    const author = randomUUID()
    const thread = await json<{ id: string }>(
      await postApprovedThreadRequest(
        ctx.app,
        jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
          headers: learnerHeaders(randomUUID()),
          body: { title: 'Mostra', body: 'corpo' },
        }),
      ),
    )
    const comment = await json<{ id: string }>(
      await ctx.app.handle(
        jsonRequest('POST', `/hub/threads/${thread.id}/comments`, {
          headers: learnerHeaders(author),
          body: { body: 'seu jogo é ruim' },
        }),
      ),
    )
    expect(
      (
        await ctx.app.handle(
          jsonRequest('POST', `/hub/admin/comments/${comment.id}/approve`, {
            headers: adminHeaders(),
          }),
        )
      ).status,
    ).toBe(200)
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/comments/${comment.id}/hide`, {
        headers: adminHeaders(),
        body: { reason: 'Aqui a gente comenta com gentileza.' },
      }),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/comments/${comment.id}/appeal`, {
        headers: learnerHeaders(author),
        body: { message: 'Eu estava brincando.' },
      }),
    )
    const [pending] = ctx.moderationRepo.appeals
    const deny = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/appeals/${pending?.id}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'deny', note: 'Mesmo brincando, magoa quem fez o jogo.' },
      }),
    )
    expect(deny.status).toBe(200)
    expect(ctx.threadRepo.comments.find((c) => c.id === comment.id)?.status).toBe('hidden')
    const authorView = await json<MyModeration>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-moderation', { headers: learnerHeaders(author) }),
      ),
    )
    expect(authorView.removed[0]).toMatchObject({
      targetType: 'comment',
      reason: 'Aqui a gente comenta com gentileza.',
      canAppeal: false,
      appeal: { status: 'denied', note: 'Mesmo brincando, magoa quem fez o jogo.' },
    })

    // Apagado é final.
    const other = await json<{ id: string }>(
      await ctx.app.handle(
        jsonRequest('POST', `/hub/threads/${thread.id}/comments`, {
          headers: learnerHeaders(author),
          body: { body: 'outro' },
        }),
      ),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/comments/${other.id}/delete`, { headers: adminHeaders() }),
    )
    const deleted = await ctx.app.handle(
      jsonRequest('POST', `/hub/comments/${other.id}/appeal`, {
        headers: learnerHeaders(author),
        body: { message: 'volta' },
      }),
    )
    expect(deleted.status).toBe(409)
    expect((await json<{ error: { code: string } }>(deleted)).error.code).toBe('APPEAL_NOT_ALLOWED')
  })

  test('revisão do lote: desfecho fixo, motivo preservado, pedido fecha ao apagar, filtro por espaço', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const { spaceId, channelId } = await seed(ctx)
    const author = randomUUID()
    const reporter = randomUUID()
    const post = async (title: string) =>
      json<{ id: string }>(
        await postApprovedThreadRequest(
          ctx.app,
          jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
            headers: learnerHeaders(author),
            body: { title, body: 'corpo' },
          }),
        ),
      )
    const restored = await post('Volta depois')
    await historicalReport(ctx, restored.id, learnerHeaders(reporter), 'spam')
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${restored.id}/hide`, {
        headers: adminHeaders(),
        body: { reason: 'Parecia propaganda.' },
      }),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${restored.id}/appeal`, {
        headers: learnerHeaders(author),
        body: { message: 'Não era propaganda.' },
      }),
    )
    // A fila filtra pelo espaço escolhido.
    const otherSpace = await ctx.app.handle(
      jsonRequest('GET', `/hub/admin/appeals?spaceId=${randomUUID()}`, { headers: adminHeaders() }),
    )
    expect((await json<{ total: number }>(otherSpace)).total).toBe(0)
    const inSpace = await json<{ items: Array<{ id: string }> }>(
      await ctx.app.handle(
        jsonRequest('GET', `/hub/admin/appeals?spaceId=${spaceId}`, { headers: adminHeaders() }),
      ),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/appeals/${inSpace.items[0]?.id}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'accept' },
      }),
    )
    // A revisão da publicação não abre o relato protegido ao denunciante.
    const reporterView = await json<MyModeration>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-moderation', { headers: learnerHeaders(reporter) }),
      ),
    )
    expect(reporterView.reportsState).toBe('protected_hold')
    expect(reporterView.reports).toEqual([])

    // Apagar sem escrever motivo não apaga o motivo dado antes, e o pedido aberto fecha negado.
    const gone = await post('Some de vez')
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${gone.id}/hide`, {
        headers: adminHeaders(),
        body: { reason: 'Dados pessoais no texto.' },
      }),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${gone.id}/appeal`, {
        headers: learnerHeaders(author),
        body: { message: 'tirei os dados' },
      }),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${gone.id}/delete`, { headers: adminHeaders() }),
    )
    const authorView = await json<MyModeration>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-moderation', { headers: learnerHeaders(author) }),
      ),
    )
    expect(authorView.removed.find((r) => r.targetId === gone.id)).toMatchObject({
      status: 'deleted',
      reason: 'Dados pessoais no texto.',
      canAppeal: false,
      appeal: { status: 'denied' },
    })
    const open = await json<{ total: number }>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/admin/appeals?status=open', { headers: adminHeaders() }),
      ),
    )
    expect(open.total).toBe(0)
  })

  test('aceitar o pedido de um comentário recusado antes de publicar volta como aprovação', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const space = await ctx.repo.createSpace({
      slug: `k-${randomUUID().slice(0, 6)}`,
      name: 'Clube',
      description: null,
      iconUrl: null,
      audience: 'kids',
      accessConfig: PUBLIC,
      requiresApproval: true,
      teaserWhenLocked: false,
      status: 'active',
    })
    const channel = await ctx.repo.createChannel(space.id, {
      slug: 'geral',
      name: 'Geral',
      topic: null,
      accessConfig: null,
      postingPolicy: 'members',
      requiresApproval: true,
      status: 'active',
    })
    const author = randomUUID(),
      accountId = randomUUID()
    ctx.members.learnerCreatorsByProfile.set(author, accountId)
    const authorHeaders = learnerHeaders(author, {
      'x-auth-account-id': accountId,
      'x-auth-kids-context': 'student',
    })
    const thread = await json<{ id: string }>(
      await ctx.app.handle(
        jsonRequest('POST', `/hub/channels/${channel.id}/threads`, {
          headers: authorHeaders,
          body: { title: 'Pergunta', body: 'corpo' },
        }),
      ),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/reject`, {
        headers: adminHeaders(),
        body: { reason: 'Parecia fora do assunto.' },
      }),
    )
    await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${thread.id}/appeal`, {
        headers: authorHeaders,
        body: { message: 'É sobre o curso, sim.' },
      }),
    )
    const [appeal] = ctx.moderationRepo.appeals
    const accept = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/appeals/${appeal?.id}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'accept' },
      }),
    )
    expect(accept.status).toBe(200)
    expect(ctx.threadRepo.threads.find((t) => t.id === thread.id)?.status).toBe('visible')
    // A recompensa do Clube que uma aprovação dá (o tópico nunca tinha sido publicado).
    expect(ctx.members.clubContributions.some((c) => c.contentId === thread.id)).toBe(true)
  })

  test('as réguas: desfecho da denúncia e quando cabe pedir revisão', () => {
    expect(reportOutcome({ status: 'open', contentStatus: 'visible' })).toBe('open')
    expect(reportOutcome({ status: 'dismissed', contentStatus: 'visible' })).toBe('kept')
    expect(reportOutcome({ status: 'resolved', contentStatus: 'hidden' })).toBe('removed')
    expect(reportOutcome({ status: 'resolved', contentStatus: null })).toBe('removed')
    expect(reportOutcome({ status: 'resolved', contentStatus: 'visible' })).toBe('handled')
    // A decisão gravada vence o estado de agora.
    expect(
      reportOutcome({ status: 'resolved', contentStatus: 'visible', outcome: 'removed' }),
    ).toBe('removed')
    expect(canAppealModerated({ status: 'hidden', isShowcase: true, appeal: null })).toBe(true)
    // Post de vitrine recusado não volta: a recusa já aposentou o jogo publicado.
    expect(canAppealModerated({ status: 'rejected', isShowcase: true, appeal: null })).toBe(false)
    expect(canAppealModerated({ status: 'rejected', isShowcase: false, appeal: null })).toBe(true)
    expect(canAppealModerated({ status: 'deleted', isShowcase: false, appeal: null })).toBe(false)
  })
})
