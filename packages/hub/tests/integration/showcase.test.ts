import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { conviteDoJogo, modelosDoMural } from '@sistemazero/core/mural/triagem'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { z } from 'zod'
import type { AccessConfig } from '../../src/domain/access/access-config'
import {
  buildApp,
  jsonRequest,
  publishApprovedLessonRequest,
  publishApprovedStudioRequest,
  publishStudioRequest,
  readStudioPublication,
  studentHeaders,
} from '../helpers'

const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }
const INTERNAL = 'showcase-internal-token-0001'
const LESSON_ID = '11111111-1111-1111-1111-111111111111'
const BLOCK_ID = '22222222-2222-2222-2222-222222222222'

/** Cria o servidor do Mural (público no teste) + 1 canal staff_only (a parede). */
async function seedMural(ctx: ReturnType<typeof buildApp>) {
  const space = await ctx.repo.createSpace({
    slug: 'mural-dos-criadores',
    name: 'Mural dos Criadores',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: PUBLIC,
    requiresApproval: true,
    teaserWhenLocked: true,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: 'parede',
    name: 'Parede',
    topic: null,
    accessConfig: null,
    postingPolicy: 'staff_only',
    requiresApproval: null,
    status: 'active',
  })
  return { space, channel }
}

// O corpo só diz QUAL projeto (lessonId/blockId) e a capa capturada. Título/resumo/
// nome/idempotência são resolvidos no hub (members S2S + header de perfil do gateway).
function showcaseBody(over: Record<string, unknown> = {}) {
  return {
    spaceSlug: 'mural-dos-criadores',
    lessonId: LESSON_ID,
    blockId: BLOCK_ID,
    coverImageUrl: 'https://cdn.example.com/capa.png',
    ...over,
  }
}

describe('vitrine (Mural dos Criadores)', () => {
  let ctx: ReturnType<typeof buildApp>
  beforeEach(async () => {
    ctx = buildApp({ fixturePersonalBand: 'construtor', internalToken: INTERNAL })
    await seedMural(ctx)
  })

  // Criança: token interno (gateway) + nome do PERFIL no header confiável (x-auth-profile-name).
  const child = (id: string) => {
    ctx.members.publicIdentities.set(id, { publicNickname: 'Sofia', publicProfileEnabled: false })
    return studentHeaders(id, {
      'x-internal-token': INTERNAL,
      'x-auth-kids-context': 'student',
      'x-auth-account-id': id,
      'x-auth-profile-name': 'Sofia',
    })
  }

  test('retirada assinada e restrita ao autor interrompe o jogo público', async () => {
    const anterior = { ...process.env }
    try {
      process.env.RAILWAY_PROJECT_ID = '415d5a1c-5f75-432c-8445-b395d0977ce3'
      process.env.RAILWAY_ENVIRONMENT_ID = 'f634cff6-aafb-4804-8b69-172fad4e946e'

      const profileId = randomUUID()
      const headers = child(profileId)
      const r = await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
          headers,
          body: studioBody(),
        }),
      )
      const { thread } = await readStudioPublication(r)
      const playId = thread.playId
      const acesso = async () =>
        (
          await ctx.app.handle(
            jsonRequest('GET', `/hub/internal/studio-play/${playId}`, { headers }),
          )
        ).json()
      const retirar = async (perfil: string, tempo: number, assinar = true) => {
        const path = '/hub/internal/family-withdraw'
        const body = JSON.stringify({
          playId,
          profileId: perfil,
          validUntil: new Date(Date.now() + tempo).toISOString(),
        })
        const ts = Math.floor(Date.now() / 1000)
        const sig = signHmac(
          'test-gateway-hmac-secret-0001',
          canonicalHmacMessage({ method: 'POST', path, body }),
          ts,
        )
        return ctx.app.handle(
          new Request(`http://localhost${path}`, {
            method: 'POST',
            body,
            headers: {
              'content-type': 'application/json',
              ...(assinar ? { 'x-signature': `t=${ts},v1=${sig}` } : {}),
            },
          }),
        )
      }
      expect(await acesso()).toMatchObject({ visible: true })
      expect((await retirar(profileId, 5000, false)).ok).toBe(false)
      expect(await (await retirar(randomUUID(), 5000)).json()).toEqual({ playId, retirado: false })
      expect(await (await retirar(profileId, -5000)).json()).toEqual({ playId, retirado: false })
      expect(await acesso()).toMatchObject({ visible: true })
      expect(await (await retirar(profileId, 5000)).json()).toMatchObject({
        retirado: true,
        playId,
      })
      expect(await acesso()).toMatchObject({ visible: false })
      expect(await (await retirar(profileId, 5000)).json()).toMatchObject({
        retirado: true,
        playId,
      })
    } finally {
      for (const k of ['RAILWAY_PROJECT_ID', 'RAILWAY_ENVIRONMENT_ID']) {
        if (anterior[k] === undefined) delete process.env[k]
        else process.env[k] = anterior[k]
      }
    }
  })

  test('Mural, comentários e jogo público usam apelido atual mesmo com nome privado no snapshot', async () => {
    const authorId = randomUUID(),
      parentId = randomUUID()
    const headers = {
      ...child(authorId),
      'x-auth-account-id': parentId,
      'x-auth-profile-name': 'Maria Silva Santos',
    }
    ctx.members.publicIdentities.set(authorId, {
      publicNickname: 'Fada Azul',
      publicProfileEnabled: false,
    })
    const published = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', { headers, body: studioBody() }),
    )
    expect(published.status).toBe(200)
    const { thread } = await readStudioPublication(published)
    // A resposta da publicação sai do repositório de publicação, que não projeta o vínculo de
    // sujeito: genérica. O nome privado do cabeçalho fica só no snapshot guardado.
    expect(thread.authorDisplayName).toBe('Criador(a)')
    expect(JSON.stringify(thread)).not.toContain('Maria Silva Santos')
    expect(ctx.threadRepo.threads.find((row) => row.id === thread.id)).toMatchObject({
      authorDisplayName: 'Maria Silva Santos',
      authorSubject: { subjectKind: 'learner_profile', subjectId: authorId },
    })
    const comment = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${thread.id}/comments`, {
        headers,
        body: { body: 'Meu jogo ficou pronto!' },
      }),
    )
    expect(comment.status).toBe(201)
    expect(await comment.json()).toMatchObject({
      authorDisplayName: 'Fada Azul',
      authorPublic: false,
    })
    ctx.members.publicIdentities.set(authorId, {
      publicNickname: 'Inventora Azul',
      publicProfileEnabled: false,
    })
    for (const path of [
      `/hub/threads/${thread.id}`,
      `/hub/threads/${thread.id}/comments`,
      `/hub/internal/studio-play/${thread.playId}`,
    ]) {
      const result = await ctx.app.handle(jsonRequest('GET', path, { headers }))
      expect(result.status).toBe(200)
      const text = await result.text()
      expect(text).toContain('Inventora Azul')
      expect(text).not.toContain('Maria Silva Santos')
    }
    ctx.members.publicIdentities.delete(authorId)
    const unavailable = await ctx.app.handle(
      jsonRequest('GET', `/hub/internal/studio-play/${thread.playId}`, { headers }),
    )
    expect(await unavailable.json()).toMatchObject({ authorDisplayName: 'Criador(a)' })
  })

  test('publicação da aula conserva origem A do envelope com Study B e perfil de UUID igual a A', async () => {
    const profileId = randomUUID(),
      authorizer = randomUUID()
    ctx.members.learnerCreatorsByProfile.set(profileId, profileId)
    const response = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: { ...child(profileId), 'x-auth-account-id': authorizer },
        body: showcaseBody(),
      }),
    )
    expect(response.status).toBe(200)
    const text = await response.clone().text(),
      result = z.object({ thread: z.object({ id: z.uuid() }) }).parse(await response.json())
    expect(ctx.members.eligibilityCalls.at(-1)?.actor).toMatchObject({
      kind: 'learner_profile',
      actor: { userId: authorizer, profileId },
    })
    expect(ctx.threadRepo.showcaseDeliveries.get(result.thread.id)).toMatchObject({
      userId: profileId,
      accountId: profileId,
    })
    expect(ctx.members.showcaseNotifications).toHaveLength(0)
    // O envelope é privado: a projeção pública nunca leva SID, prova ou origem.
    expect(text).not.toContain('sessionId')
    expect(text).not.toContain('creatorAccountSnapshotId')
    expect(text).not.toContain('learningAuthority')
  })

  test('projeto aguarda aprovação; depois fica visível com autor e conteúdo autoritativos', async () => {
    const authorId = randomUUID()
    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(authorId),
        body: showcaseBody(),
      }),
    )
    expect(res.status).toBe(200)
    const { thread, deduped } = (await res.json()) as {
      thread: {
        id: string
        isShowcase: boolean
        authorDisplayName: string
        coverImageUrl: string
        status: string
        pending: boolean
        title: string
      }
      deduped: boolean
    }
    expect(deduped).toBe(false)
    expect(thread.isShowcase).toBe(true)
    // O snapshot do nome vem do header de perfil (gateway), NÃO do corpo; a resposta da
    // publicação não o expõe (sem vínculo projetado, a identidade pública é genérica).
    expect(thread.authorDisplayName).toBe('Criador(a)')
    expect(ctx.threadRepo.threads[0]?.authorDisplayName).toBe('Sofia')
    // Quem lê o Mural recebe o apelido ATUAL da fonte de identidade, pelo vínculo da prova da aula.
    ctx.members.publicIdentities.set(authorId, {
      publicNickname: 'Estrela',
      publicProfileEnabled: false,
    })
    const read = await ctx.app.handle(
      jsonRequest('GET', `/hub/threads/${thread.id}`, { headers: child(randomUUID()) }),
    )
    expect(read.status).toBe(200)
    expect(await read.json()).toMatchObject({
      authorDisplayName: 'Estrela',
      authorKind: 'learner_profile',
      isOwn: false,
    })
    // Título vem do members (autoritativo), não do corpo.
    expect(thread.title).toBe('Meu joguinho')
    // Capa capturada (corpo) prevalece sobre a padrão do members.
    expect(thread.coverImageUrl).toBe('https://cdn.example.com/capa.png')
    expect(thread.status).toBe('pending')
    expect(thread.pending).toBe(true)
    // O hub RE-VALIDOU a elegibilidade no members (acesso pela conta, entrega pelo perfil).
    expect(ctx.members.eligibilityCalls.length).toBe(1)
    // A entrega durável conserva o curso; quem envia é o worker após aprovação.
    expect(ctx.members.showcaseNotifications).toHaveLength(0)
    expect(ctx.threadRepo.showcaseDeliveries.get(thread.id)).toMatchObject({
      courseId: '90000000-0000-4000-8000-000000000001',
      audience: 'kids',
    })
  })

  test('presenteado visitante não publica ao concluir curso; assinatura ativa libera', async () => {
    const accountId = randomUUID()
    ctx.members.communitiesByUser.set(accountId, new Set(['mural-dos-criadores-visitante']))
    const publish = () =>
      publishApprovedLessonRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread', {
          headers: child(accountId),
          body: showcaseBody(),
        }),
      )
    expect((await publish()).status).toBe(403)
    expect(ctx.members.showcaseNotifications).toHaveLength(0)

    ctx.members.communitiesByUser.set(
      accountId,
      new Set(['mural-dos-criadores-visitante', 'mural-dos-criadores']),
    )
    expect((await publish()).status).toBe(200)
  })

  test('projeto NÃO elegível → não publica nem notifica o nível do aluno', async () => {
    ctx.members.showcaseEligibility = { ...ctx.members.showcaseEligibility, eligible: false }
    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody(),
      }),
    )
    expect(res.status).toBe(403)
    expect(ctx.members.showcaseNotifications.length).toBe(0)
  })

  test('capa AUSENTE no corpo → cai na capa padrão do members', async () => {
    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody({ coverImageUrl: null }),
      }),
    )
    expect(res.status).toBe(200)
    const { thread } = (await res.json()) as { thread: { coverImageUrl: string } }
    expect(thread.coverImageUrl).toBe('https://cdn.example.com/capa-padrao.png')
  })

  test('publica no canal parede mesmo quando outro canal vem antes na ordenação', async () => {
    const sp = await ctx.repo.findActiveSpaceBySlug('mural-dos-criadores')
    const extra = await ctx.repo.createChannel(sp!.id, {
      slug: 'avisos',
      name: 'Avisos',
      topic: null,
      accessConfig: null,
      postingPolicy: 'staff_only',
      requiresApproval: null,
      status: 'active',
    })
    const storedExtra = ctx.repo.channels.find((c) => c.id === extra.id)
    if (storedExtra) storedExtra.sortOrder = -1
    const parede = ctx.repo.channels.find((c) => c.spaceId === sp!.id && c.slug === 'parede')
    if (!parede) throw new Error('canal parede ausente no teste')

    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody(),
      }),
    )
    expect(res.status).toBe(200)
    const { thread } = (await res.json()) as { thread: { channelId: string } }
    expect(thread.channelId).toBe(parede.id)
  })

  test('idempotente: mesma criança/projeto devolve o post existente', async () => {
    const headers = child(randomUUID())
    const first = (await (
      await publishApprovedLessonRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread', { headers, body: showcaseBody() }),
      )
    ).json()) as { thread: { id: string } }
    const second = (await (
      await publishApprovedLessonRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread', { headers, body: showcaseBody() }),
      )
    ).json()) as { thread: { id: string }; deduped: boolean }
    expect(second.deduped).toBe(true)
    expect(second.thread.id).toBe(first.thread.id)
  })

  test('projeto NÃO elegível (não concluído) → 403 (o hub re-valida, não confia no corpo)', async () => {
    ctx.members.showcaseEligibility = { ...ctx.members.showcaseEligibility, eligible: false }
    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody(),
      }),
    )
    expect(res.status).toBe(403)
  })

  test('canal staff_only barra post normal da criança, mas a vitrine passa', async () => {
    const sp = await ctx.repo.findActiveSpaceBySlug('mural-dos-criadores')
    const channels = await ctx.repo.listActiveChannels(sp!.id)
    const channelId = channels[0]?.id as string
    const denied = await ctx.app.handle(
      jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
        headers: child(randomUUID()),
        body: { title: 'Oi', body: 'Posso postar?' },
      }),
    )
    expect(denied.status).toBe(403)
    const ok = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody(),
      }),
    )
    expect(ok.status).toBe(200)
  })

  test('recusa publicar em servidor ADULTO (defesa em profundidade)', async () => {
    await ctx.repo.createSpace({
      slug: 'forum-adulto',
      name: 'Fórum',
      description: null,
      iconUrl: null,
      audience: 'adult',
      accessConfig: PUBLIC,
      requiresApproval: false,
      teaserWhenLocked: false,
      status: 'active',
    })
    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody({ spaceSlug: 'forum-adulto' }),
      }),
    )
    expect(res.status).toBe(403)
  })

  test('recusa publicar em canal de postagem livre (não staff_only)', async () => {
    const sp = await ctx.repo.createSpace({
      slug: 'mural-aberto',
      name: 'Aberto',
      description: null,
      iconUrl: null,
      audience: 'kids',
      accessConfig: PUBLIC,
      requiresApproval: true,
      teaserWhenLocked: false,
      status: 'active',
    })
    await ctx.repo.createChannel(sp.id, {
      slug: 'parede',
      name: 'Geral',
      topic: null,
      accessConfig: null,
      postingPolicy: 'members',
      requiresApproval: null,
      status: 'active',
    })
    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody({ spaceSlug: 'mural-aberto' }),
      }),
    )
    expect(res.status).toBe(403)
  })

  test('sem x-internal-token → 401 (chamada interna)', async () => {
    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: studentHeaders(randomUUID(), { 'x-internal-token': '' }),
        body: showcaseBody(),
      }),
    )
    expect(res.status).toBe(401)
  })

  test('projetos AVULSOS (sem cadeia) do mesmo curso NÃO colidem na idempotência', async () => {
    // Sem `chain` a chave caía em `autor:curso:` → 2 projetos avulsos do mesmo curso
    // colidiam e o 2º sumia. Agora o blockId desambigua.
    ctx.members.showcaseEligibility = { ...ctx.members.showcaseEligibility, chain: null }
    const headers = child(randomUUID())
    const blockA = '33333333-3333-3333-3333-333333333333'
    const blockB = '44444444-4444-4444-4444-444444444444'
    const pub = (blockId: string) =>
      ctx.app
        .handle(
          jsonRequest('POST', '/hub/internal/showcase-thread', {
            headers,
            body: showcaseBody({ blockId }),
          }),
        )
        .then((r) => r.json() as Promise<{ thread: { id: string }; deduped: boolean }>)

    const a = await pub(blockA)
    const b = await pub(blockB)
    const aAgain = await pub(blockA)

    expect(a.deduped).toBe(false)
    expect(b.deduped).toBe(false)
    expect(b.thread.id).not.toBe(a.thread.id) // dois projetos avulsos distintos
    expect(aAgain.deduped).toBe(true) // re-publicar o MESMO avulso ainda dedupe
    expect(aAgain.thread.id).toBe(a.thread.id)
  })

  test('capa padrão NÃO-https do members é descartada (parede infantil é HTTPS)', async () => {
    ctx.members.showcaseEligibility = {
      ...ctx.members.showcaseEligibility,
      defaultCoverUrl: 'http://inseguro.example.com/capa.png',
    }
    const res = await publishApprovedLessonRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody({ coverImageUrl: null }),
      }),
    )
    expect(res.status).toBe(200)
    const { thread } = (await res.json()) as { thread: { coverImageUrl: string | null } }
    expect(thread.coverImageUrl).toBeNull()
  })

  // ── Variação KID-DRIVEN (botão "Compartilhar" do Estúdio) ──
  const studioBody = (over: Record<string, unknown> = {}) => ({
    spaceSlug: 'mural-dos-criadores',
    lessonId: LESSON_ID,
    blockId: BLOCK_ID,
    description: 'Um jogo de nave que desvia de asteroides.',
    coverImageUrl: 'https://cdn.example.com/capa.png',
    playId: randomUUID(),
    clientIdempotencyKey: randomUUID(),
    ...over,
  })

  test('studio: exige identidade assinada pelo BFF e confere autor e audiência com o JWT', async () => {
    const authorId = randomUUID()
    const headers = child(authorId)
    const missing = await ctx.app.handle(
      new Request('http://local/hub/internal/showcase-thread-studio', {
        method: 'POST',
        headers,
        body: JSON.stringify(studioBody()),
      }),
    )
    expect(missing.status).toBe(400)
    for (const publisher of [
      { authorId: randomUUID(), accountId: authorId, audience: 'kids' },
      { authorId, accountId: authorId, audience: 'adult' },
    ] as const) {
      const result = await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
          headers,
          body: studioBody({ publisher }),
        }),
      )
      expect(result.status).toBe(403)
    }
  })

  test('studio: corpo = descrição da criança, título do members, playId persistido', async () => {
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: child(randomUUID()),
        body: studioBody({ playId: '55555555-5555-5555-5555-555555555555' }),
      }),
    )
    expect(res.status).toBe(200)
    const { thread, deduped } = (await res.json()) as {
      thread: {
        isShowcase: boolean
        title: string
        body: string
        authorDisplayName: string
        playId: string | null
        status: string
      }
      deduped: boolean
    }
    expect(deduped).toBe(false)
    expect(thread.isShowcase).toBe(true)
    // Descrição da criança vira o body; título continua autoritativo do members.
    expect(thread.body).toBe('Um jogo de nave que desvia de asteroides.')
    expect(thread.title).toBe('Meu joguinho')
    // A resposta da publicação é genérica; o snapshot guarda o nome do header e o `/jogar`
    // público mostra o apelido atual pelo vínculo da prova da aula.
    expect(thread.authorDisplayName).toBe('Criador(a)')
    expect(ctx.threadRepo.threads[0]?.authorDisplayName).toBe('Sofia')
    const play = await ctx.app.handle(
      jsonRequest('GET', `/hub/internal/studio-play/${thread.playId}`, {
        headers: { 'x-internal-token': INTERNAL },
      }),
    )
    expect(await play.json()).toEqual({ visible: true, authorDisplayName: 'Sofia' })
    expect(thread.playId).toMatch(/^[0-9a-f-]{36}$/)
    expect(thread.playId).not.toBe('55555555-5555-5555-5555-555555555555')
    expect(thread.status).toBe('pending')
  })

  test('studio: visitante não usa publicação kid-driven mesmo com curso elegível', async () => {
    const accountId = randomUUID()
    ctx.members.communitiesByUser.set(accountId, new Set(['mural-dos-criadores-visitante']))
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: child(accountId),
        body: studioBody(),
      }),
    )
    expect(res.status).toBe(403)
  })

  test('presente com Mural completo publica; depois volta a visitante e mantém o jogo público', async () => {
    const accountId = randomUUID()
    let playId: string = randomUUID()
    ctx.members.communitiesByUser.set(
      accountId,
      new Set(['mural-dos-criadores-visitante', 'mural-dos-criadores']),
    )
    const publish = () =>
      publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
          headers: child(accountId),
          body: studioBody({ playId }),
        }),
      )
    const published = await publish()
    expect(published.status).toBe(200)
    playId = (await readStudioPublication(published)).thread.playId
    // O Members deixa de retornar o direito completo quando seu prazo acaba.
    ctx.members.communitiesByUser.set(accountId, new Set(['mural-dos-criadores-visitante']))
    expect((await publish()).status).toBe(403)
    const play = await ctx.app.handle(
      jsonRequest('GET', `/hub/internal/studio-play/${playId}`, {
        headers: { 'x-internal-token': INTERNAL },
      }),
    )
    expect(play.status).toBe(200)
    expect(await play.json()).toMatchObject({ visible: true, authorDisplayName: 'Sofia' })
  })

  test('studio: studioMeta persiste saneado (dedupe) e volta na view; ausente → null', async () => {
    const withMeta = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: child(randomUUID()),
        body: studioBody({
          studioMeta: { pro: false, extensions: ['world-3d', 'game-2d', 'world-3d'] },
        }),
      }),
    )
    expect(withMeta.status).toBe(200)
    const meta = (await withMeta.json()) as {
      thread: { studioMeta: { pro: boolean; extensions: string[] } | null }
    }
    expect(meta.thread.studioMeta).toEqual({ pro: false, extensions: ['world-3d', 'game-2d'] })

    const without = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: child(randomUUID()),
        body: studioBody(),
      }),
    )
    expect(without.status).toBe(200)
    const noMeta = (await without.json()) as { thread: { studioMeta: unknown } }
    expect(noMeta.thread.studioMeta).toBeNull()
  })

  test('studio: extensão ainda em construção (Multiplayer) não vira post', async () => {
    const refused = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: child(randomUUID()),
        body: studioBody({
          studioMeta: { pro: false, extensions: ['game-2d', 'multiplayer'] },
        }),
      }),
    )
    expect(refused.status).toBe(400)
    expect(JSON.stringify(await refused.json())).toContain('ainda está em construção')
  })

  test('studio-play: só valida playId enquanto o post está visível', async () => {
    let playId = '55555555-5555-5555-5555-555555555555'
    const create = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: child(randomUUID()),
        body: studioBody({ playId }),
      }),
    )
    expect(create.status).toBe(200)
    playId = (await readStudioPublication(create.clone())).thread.playId

    const visible = await ctx.app.handle(
      jsonRequest('GET', `/hub/internal/studio-play/${playId}`, {
        headers: { 'x-internal-token': INTERNAL },
      }),
    )
    expect(visible.status).toBe(200)
    expect(await visible.json()).toEqual({ visible: true, authorDisplayName: 'Sofia' })

    const { thread } = (await create.json()) as { thread: { id: string } }
    ctx.threadRepo.threads = ctx.threadRepo.threads.map((t) =>
      t.id === thread.id ? { ...t, status: 'hidden' } : t,
    )

    const hidden = await ctx.app.handle(
      jsonRequest('GET', `/hub/internal/studio-play/${playId}`, {
        headers: { 'x-internal-token': INTERNAL },
      }),
    )
    expect(hidden.status).toBe(200)
    expect(await hidden.json()).toEqual({ visible: false, authorDisplayName: null })
  })

  test('studio: mesmo clientIdempotencyKey dedup-a; republicar o MESMO projeto devolve o post existente', async () => {
    const headers = child(randomUUID())
    const sameKey = randomUUID()
    const first = (await (
      await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
          headers,
          body: studioBody({ clientIdempotencyKey: sameKey }),
        }),
      )
    ).json()) as { thread: { id: string }; deduped: boolean }
    const retry = (await (
      await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
          headers,
          body: studioBody({ clientIdempotencyKey: sameKey }),
        }),
      )
    ).json()) as { thread: { id: string }; deduped: boolean }
    const republish = (await (
      await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
          headers,
          body: studioBody({ clientIdempotencyKey: randomUUID() }),
        }),
      )
    ).json()) as { thread: { id: string }; deduped: boolean }
    expect(retry.deduped).toBe(true)
    expect(retry.thread.id).toBe(first.thread.id)
    // A aula é um projeto só: a próxima publicação ATUALIZA o post (prepare → existing).
    expect(republish.deduped).toBe(true)
    expect(republish.thread.id).toBe(first.thread.id)
  })

  test('studio: projeto NÃO elegível → 403 (re-valida no members)', async () => {
    ctx.members.showcaseEligibility = { ...ctx.members.showcaseEligibility, eligible: false }
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: child(randomUUID()),
        body: studioBody(),
      }),
    )
    expect(res.status).toBe(403)
  })

  test('studio: sem x-internal-token → 401', async () => {
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: studentHeaders(randomUUID(), { 'x-internal-token': '' }),
        body: studioBody(),
      }),
    )
    expect(res.status).toBe(401)
  })

  test('sem a marca do mural: recusa space kids staff_only que NÃO é a parede', async () => {
    // Lote 17: a marca do espaço (`wall_kind`) substituiu a lista em variável.
    const gated = buildApp({ fixturePersonalBand: 'construtor', internalToken: INTERNAL })
    await seedMural(gated)
    // Outra vitrine kids com canal staff_only — antes passaria pela heurística.
    const outra = await gated.repo.createSpace({
      slug: 'vitrine-curada',
      name: 'Vitrine curada',
      description: null,
      iconUrl: null,
      audience: 'kids',
      accessConfig: PUBLIC,
      requiresApproval: true,
      teaserWhenLocked: false,
      status: 'active',
    })
    await gated.repo.createChannel(outra.id, {
      slug: 'parede',
      name: 'Parede',
      topic: null,
      accessConfig: null,
      postingPolicy: 'staff_only',
      requiresApproval: null,
      status: 'active',
    })
    const denied = await gated.app.handle(
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody({ spaceSlug: 'vitrine-curada' }),
      }),
    )
    expect(denied.status).toBe(403)
    // A parede designada segue passando.
    const ok = await gated.app.handle(
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: child(randomUUID()),
        body: showcaseBody(),
      }),
    )
    expect(ok.status).toBe(200)
  })

  // ── Estúdio COMPLETO (produto vendável, SEM aula) ──
  const standaloneBody = (over: Record<string, unknown> = {}) => ({
    spaceSlug: 'mural-dos-criadores',
    title: 'Meu jogo livre',
    description: 'Fiz no Estúdio Completo!',
    coverImageUrl: 'https://cdn.example.com/capa.png',
    playId: randomUUID(),
    clientIdempotencyKey: randomUUID(),
    ...over,
  })

  test('Faísca compartilha o modelo conferido só com aceite vigente e sem pedido por jogo', async () => {
    const anterior = { ...process.env }
    try {
      process.env.RAILWAY_PROJECT_ID = '415d5a1c-5f75-432c-8445-b395d0977ce3'
      process.env.RAILWAY_ENVIRONMENT_ID = 'f634cff6-aafb-4804-8b69-172fad4e946e'

      let autorizado = false
      ctx = buildApp({
        fixturePersonalBand: 'faisca',
        internalToken: INTERNAL,
        publicationConsent: { current: async () => (autorizado ? 'allowed' : 'pending') },
      })
      await seedMural(ctx)
      const pessoa = randomUUID()
      ownsStudio(pessoa)
      const headers = child(pessoa)
      const [title, modelo] = modelosDoMural[0]
      const publicar = (extra: Record<string, unknown> = {}) =>
        publishStudioRequest(
          ctx.app,
          jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
            headers,
            body: standaloneBody({
              title,
              description: conviteDoJogo,
              coverImageUrl: undefined,
              sourceProjectId: '01HZX3EBQ6T18JVMH819DZ1ADT',
              studioMeta: { pro: false, extensions: [], programmingLanguage: 'javascript' },
              triagem: { versao: 'a'.repeat(64), modelo },
              ...extra,
            }),
          }),
        )
      expect((await publicar()).status).toBe(403)
      autorizado = true
      expect((await publicar({ title: 'Outro jogo' })).status).toBe(403)
      const resultado = await publicar()
      expect(await resultado.json()).toMatchObject({ thread: { status: 'visible' } })
    } finally {
      for (const k of ['RAILWAY_PROJECT_ID', 'RAILWAY_ENVIRONMENT_ID']) {
        if (anterior[k] === undefined) delete process.env[k]
        else process.env[k] = anterior[k]
      }
    }
  })

  test('oficina publica com prova do snapshot, deduplica e não concede marco de curso ou desafio', async () => {
    const accountId = randomUUID(),
      learnerId = randomUUID()
    const headers = { ...child(learnerId), 'x-auth-account-id': accountId }
    ctx.members.liveEligibility = { eligible: true, title: 'Projeto da oficina' }
    const body = standaloneBody({
      liveWorkspace: { id: randomUUID(), revision: 3, publicationToken: 'proof' },
      challengeKey: 'm:2026-10',
    })
    const publish = () =>
      publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', { headers, body }),
      )
    const first = await publish()
    expect(first.status).toBe(200)
    const created = (await first.json()) as {
      thread: { id: string; challengeKey: string | null }
      deduped: boolean
    }
    const retry = await publish()
    expect(retry.status).toBe(200)
    expect(await retry.json()).toMatchObject({ thread: { id: created.thread.id }, deduped: true })
    expect(created.thread.challengeKey).toBeNull()
    expect(ctx.members.showcaseNotifications).toHaveLength(0)
    expect(ctx.members.challengeNotifications).toHaveLength(0)
    expect(ctx.members.standaloneShowcases).toHaveLength(0)
    ctx.members.liveEligibility = { eligible: false, title: '' }
    expect((await publish()).status).toBe(403)
  })
  /** Concede o produto do Estúdio à conta (a elegibilidade do standalone é a posse). */
  const ownsStudio = (accountId: string) =>
    ctx.members.communitiesByUser.set(accountId, new Set(['estudio-completo']))

  test('standalone: com produto → publica título E descrição da criança + playId', async () => {
    const accountId = randomUUID()
    ownsStudio(accountId)
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: child(accountId),
        body: standaloneBody({ playId: '66666666-6666-6666-6666-666666666666' }),
      }),
    )
    expect(res.status).toBe(200)
    const { thread } = (await res.json()) as {
      thread: { isShowcase: boolean; title: string; body: string; playId: string | null }
    }
    expect(thread.isShowcase).toBe(true)
    // SEM aula → título E corpo vêm da criança (não há payload do members).
    expect(thread.title).toBe('Meu jogo livre')
    expect(thread.body).toBe('Fiz no Estúdio Completo!')
    expect(thread.playId).toMatch(/^[0-9a-f-]{36}$/)
    expect(thread.playId).not.toBe('66666666-6666-6666-6666-666666666666')
  })

  test('C4: standalone na sessão de perfil confere a posse do PERFIL (o perfil da escola não herda a conta)', async () => {
    const accountId = randomUUID(),
      learnerId = randomUUID()
    ownsStudio(accountId)
    const headers = { ...child(learnerId), 'x-auth-account-id': accountId }
    const publish = () =>
      publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers,
          body: standaloneBody(),
        }),
      )
    const ok = await publish()
    expect(ok.status).toBe(200)
    expect(ctx.members.profileCalls.includes(learnerId)).toBe(true)
    // A leitura do perfil fora do ar fecha (nunca cai na conta).
    ctx.members.failingProfiles.add(learnerId)
    expect((await publish()).status).toBe(403)
    ctx.members.failingProfiles.delete(learnerId)
    // O perfil legado (o id é o da conta) segue publicando pela conta.
    const legacy = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: child(accountId),
        body: standaloneBody(),
      }),
    )
    expect(legacy.status).toBe(200)
  })

  test('revisão do C4: a publicação simples de um perfil Kids não depende da chave dos pais do Clube', async () => {
    const accountId = randomUUID(),
      learnerId = randomUUID()
    ownsStudio(accountId)
    // A leitura da chave dos pais está fora do ar para este perfil: o Estúdio sem desafio não a pede.
    ctx.members.failingClubeReads.add(learnerId)
    try {
      const res = await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers: { ...child(learnerId), 'x-auth-account-id': accountId },
          body: standaloneBody(),
        }),
      )
      expect(res.status).toBe(200)
      // O carry-over do S01 continua: a posse foi conferida no perfil.
      expect(ctx.members.profileCalls.includes(learnerId)).toBe(true)
    } finally {
      ctx.members.failingClubeReads.delete(learnerId)
    }
  })

  test('standalone: visitante com Estúdio separado ainda precisa assinar para publicar no Mural', async () => {
    const accountId = randomUUID()
    ctx.members.communitiesByUser.set(
      accountId,
      new Set(['estudio-completo', 'mural-dos-criadores-visitante']),
    )
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: child(accountId),
        body: standaloneBody(),
      }),
    )
    expect(res.status).toBe(403)
  })

  test('standalone: studioMeta persiste ({pro:true} do modo Código) e volta na view', async () => {
    const accountId = randomUUID()
    ownsStudio(accountId)
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: child(accountId),
        body: standaloneBody({ studioMeta: { pro: true, extensions: [] } }),
      }),
    )
    expect(res.status).toBe(200)
    const { thread } = (await res.json()) as {
      thread: { studioMeta: { pro: boolean; extensions: string[] } | null }
    }
    expect(thread.studioMeta).toEqual({ pro: true, extensions: [] })
  })

  test('standalone: o "De onde veio" vira dado do post (normalizado), sem ele o post fica como antes', async () => {
    const accountId = randomUUID()
    ownsStudio(accountId)
    const publicar = (over: Record<string, unknown>) =>
      publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers: child(accountId),
          body: standaloneBody(over),
        }),
      )
    const com = await publicar({
      sourceProjectId: 'projeto-origem',
      origem: [
        { tipo: 'recorded', quantidade: 1 },
        { tipo: 'pinta', quantidade: 2 },
        { tipo: 'pinta', quantidade: 1 },
      ],
    })
    expect(com.status).toBe(200)
    const criado = (await com.json()) as {
      thread: { body: string; playId: string; origem?: unknown }
    }
    expect(criado.thread.origem).toEqual([
      { tipo: 'pinta', quantidade: 3 },
      { tipo: 'recorded', quantidade: 1 },
    ])
    // A descrição é só a da criança: a origem não é mais colada no texto.
    expect(criado.thread.body).toBe('Fiz no Estúdio Completo!')

    // Republicar o mesmo projeto troca a origem inteira (aqui: tudo feito no Estúdio).
    const atualizado = await ctx.app.handle(
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone/update', {
        headers: child(accountId),
        body: {
          spaceSlug: 'mural-dos-criadores',
          title: 'Meu jogo livre',
          description: 'Agora com fase nova',
          coverImageUrl: null,
          playId: criado.thread.playId,
          clientIdempotencyKey: randomUUID(),
          sourceProjectId: 'projeto-origem',
          origem: [],
        },
      }),
    )
    expect(atualizado.status).toBe(200)
    const depois = (await atualizado.json()) as { thread: { origem?: unknown } }
    expect(depois.thread.origem).toEqual([])

    // Sem origem (cliente antigo, outra faixa): o post não ganha o campo.
    const sem = await publicar({})
    expect(sem.status).toBe(200)
    expect('origem' in ((await sem.json()) as { thread: object }).thread).toBe(false)

    // Tipo desconhecido é recusado na borda.
    expect((await publicar({ origem: [{ tipo: 'internet', quantidade: 1 }] })).status).toBe(400)
  })

  test('standalone Python retains language/runtime metadata, deduplicates extensions and rejects missing runtime', async () => {
    const accountId = randomUUID()
    ownsStudio(accountId)
    const metadata = {
      pro: true,
      programmingLanguage: 'python',
      runtime: { profileId: 'python-browser', releaseId: '1.0.0', manifestSha256: 'a'.repeat(64) },
      extensions: ['python-turtle', 'python-turtle'],
    }
    const request = (studioMeta: unknown) =>
      publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers: child(accountId),
          body: standaloneBody({ studioMeta }),
        }),
      )
    const response = await request(metadata)
    expect(response.status).toBe(200)
    const body = (await response.json()) as { thread: { studioMeta: unknown } }
    expect(body.thread.studioMeta).toEqual({ ...metadata, extensions: ['python-turtle'] })
    expect((await request({ ...metadata, runtime: undefined })).status).toBe(400)
    expect((await request({ ...metadata, programmingLanguage: 'ruby' })).status).toBe(400)
  })

  test('standalone: SEM o produto → 403 (elegibilidade = posse, re-validada no hub)', async () => {
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: child(randomUUID()),
        body: standaloneBody(),
      }),
    )
    expect(res.status).toBe(403)
  })

  test('standalone: EQUIPE (privileged) publica SEM o produto — chave-mestra virtual p/ testar o Mural', async () => {
    // Ator com role de equipe (o gateway injeta; aqui simulamos) → `actor.privileged` →
    // bypass da posse do Estúdio. É como o admin testa a publicação sem comprar o produto.
    const staff = studentHeaders(randomUUID(), {
      'x-internal-token': INTERNAL,
      'x-auth-profile-name': 'Prof',
      'x-auth-user-role': 'admin',
    })
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: staff,
        body: standaloneBody(),
      }),
    )
    expect(res.status).toBe(200)
    const { thread } = (await res.json()) as { thread: { isShowcase: boolean } }
    expect(thread.isShowcase).toBe(true)
  })

  test('standalone: chave-mestra KIDS cobre a publicação', async () => {
    const accountId = randomUUID()
    ctx.members.mastersKids.add(accountId)
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: child(accountId),
        body: standaloneBody(),
      }),
    )
    expect(res.status).toBe(200)
  })

  test('standalone: mesmo clientKey dedup-a; key novo = post NOVO', async () => {
    const accountId = randomUUID()
    ownsStudio(accountId)
    const headers = child(accountId)
    const sameKey = randomUUID()
    const first = (await (
      await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers,
          body: standaloneBody({ clientIdempotencyKey: sameKey }),
        }),
      )
    ).json()) as { thread: { id: string }; deduped: boolean }
    const retry = (await (
      await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers,
          body: standaloneBody({ clientIdempotencyKey: sameKey }),
        }),
      )
    ).json()) as { thread: { id: string }; deduped: boolean }
    const republish = (await (
      await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers,
          body: standaloneBody({ clientIdempotencyKey: randomUUID() }),
        }),
      )
    ).json()) as { thread: { id: string }; deduped: boolean }
    expect(retry.deduped).toBe(true)
    expect(retry.thread.id).toBe(first.thread.id)
    expect(republish.deduped).toBe(false)
    expect(republish.thread.id).not.toBe(first.thread.id)
  })

  test('standalone: sem x-internal-token → 401', async () => {
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: studentHeaders(randomUUID(), { 'x-internal-token': '' }),
        body: standaloneBody(),
      }),
    )
    expect(res.status).toBe(401)
  })

  // ── Contador de jogadas + agregado da jornada (Fase 5, 07/2026) ──

  test('studio-play com count=1 conta a jogada; sem count só valida', async () => {
    const accountId = randomUUID()
    ownsStudio(accountId)
    let playId = '77777777-7777-7777-7777-777777777777'
    const published = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers: child(accountId),
        body: standaloneBody({ playId }),
      }),
    )
    expect(published.status).toBe(200)
    playId = (await readStudioPublication(published)).thread.playId
    const resolve = (qs = '') =>
      ctx.app.handle(
        jsonRequest('GET', `/hub/internal/studio-play/${playId}${qs}`, {
          headers: { 'x-internal-token': INTERNAL },
        }),
      )
    // Desde os achados 1 e 2 do Hub (aec64adb11), a publicação do Estúdio livre grava o vínculo do
    // sujeito na mesma transação do tópico: com o vínculo, o `/jogar` devolve o apelido público do
    // perfil ('Sofia' na fonte), nunca o nome do snapshot.
    const named = { visible: true, authorDisplayName: 'Sofia' }
    expect(ctx.members.publicIdentities.get(accountId)?.publicNickname).toBe('Sofia')
    expect(await (await resolve('?count=1')).json()).toEqual(named)
    expect(await (await resolve('?count=1')).json()).toEqual(named)
    // Sem `count` (revalidações/refetches) NÃO infla o contador.
    expect(await (await resolve()).json()).toEqual(named)
    const t = ctx.threadRepo.threads.find((x) => x.playId === playId)
    expect(t?.playsCount).toBe(2)
  })

  // ── Desafio do MÊS (game jam — tag validada com drop silencioso) ──

  describe('desafio do mês (challengeKey no standalone)', () => {
    // Clock FIXO: 2026-06-15 12:00Z → mês civil de SP = 2026-06 → 'm:2026-06'.
    const NOW = new Date('2026-06-15T12:00:00.000Z')
    const MONTH = 'm:2026-06'

    const challengeCtx = async () => {
      const gated = buildApp({
        fixturePersonalBand: 'construtor',
        internalToken: INTERNAL,
        clock: () => NOW,
      })
      await seedMural(gated)
      return gated
    }
    const ownsBoth = (gated: Awaited<ReturnType<typeof challengeCtx>>, accountId: string) =>
      gated.members.communitiesByUser.set(
        accountId,
        new Set(['estudio-completo', 'clube-dos-criadores']),
      )
    const publish = (
      gated: Awaited<ReturnType<typeof challengeCtx>>,
      accountId: string,
      over: Record<string, unknown> = {},
    ) =>
      publishApprovedStudioRequest(
        gated.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers: child(accountId),
          body: standaloneBody(over),
        }),
      )

    test('posse Clube+Estúdio + mês corrente → tag entra e evento fica na fila durável', async () => {
      const gated = await challengeCtx()
      const accountId = randomUUID()
      ownsBoth(gated, accountId)
      const res = await publish(gated, accountId, { challengeKey: MONTH })
      expect(res.status).toBe(200)
      const { thread } = (await res.json()) as { thread: { challengeKey: string | null } }
      expect(thread.challengeKey).toBe(MONTH)
      expect(gated.members.challengeNotifications).toHaveLength(0)
      expect(
        [...gated.threadRepo.studioEvents.values()].filter((event) => event.kind === 'challenge'),
      ).toMatchObject([{ kind: 'challenge', payload: { audience: 'kids', challengeKey: MONTH } }])
    })

    test('SEM o Clube: publica normal, mas a tag cai em silêncio (sem notificação)', async () => {
      const gated = await challengeCtx()
      const accountId = randomUUID()
      gated.members.communitiesByUser.set(accountId, new Set(['estudio-completo']))
      const res = await publish(gated, accountId, { challengeKey: MONTH })
      expect(res.status).toBe(200)
      const { thread } = (await res.json()) as { thread: { challengeKey: string | null } }
      expect(thread.challengeKey).toBeNull()
      expect(gated.members.challengeNotifications.length).toBe(0)
    })

    test('mês ERRADO/formato inválido: publica normal, tag cai em silêncio', async () => {
      const gated = await challengeCtx()
      const accountId = randomUUID()
      ownsBoth(gated, accountId)
      for (const bad of ['m:2026-05', 'lixo', 'm:26-06']) {
        const res = await publish(gated, accountId, { challengeKey: bad })
        expect(res.status).toBe(200)
        const { thread } = (await res.json()) as { thread: { challengeKey: string | null } }
        expect(thread.challengeKey).toBeNull()
      }
      expect(gated.members.challengeNotifications.length).toBe(0)
    })

    test('listagem com ?challenge= devolve SÓ os posts do desafio do mês', async () => {
      const gated = await challengeCtx()
      const accountId = randomUUID()
      ownsBoth(gated, accountId)
      await publish(gated, accountId, { challengeKey: MONTH })
      await publish(gated, accountId, {}) // post normal, sem tag
      const sp = await gated.repo.findActiveSpaceBySlug('mural-dos-criadores')
      const channels = await gated.repo.listActiveChannels(sp?.id ?? '')
      const channelId = channels[0]?.id as string
      const res = await gated.app.handle(
        jsonRequest('GET', `/hub/channels/${channelId}/threads?challenge=${MONTH}`, {
          headers: child(accountId),
        }),
      )
      expect(res.status).toBe(200)
      const page = (await res.json()) as { items: { challengeKey: string | null }[] }
      expect(page.items.length).toBe(1)
      expect(page.items[0]?.challengeKey).toBe(MONTH)
    })
  })

  test('agregado privado antigo por authorIds foi retirado mesmo com HMAC válido', async () => {
    const path = '/hub/internal/showcase-by-authors',
      body = JSON.stringify({
        authorIds: [randomUUID()],
        from: new Date(Date.now() - 1000).toISOString(),
        to: new Date().toISOString(),
      })
    const ts = Math.floor(Date.now() / 1000),
      signature = signHmac(
        'test-gateway-hmac-secret-0001',
        canonicalHmacMessage({ method: 'POST', path, body }),
        ts,
      )
    const response = await ctx.app.handle(
      new Request(`http://local${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-signature': `t=${ts},v1=${signature}` },
        body,
      }),
    )
    expect(response.status).toBe(404)
    expect(await response.json()).not.toHaveProperty('items')
  })

  describe('gamificação do standalone (retenção pós-cursos)', () => {
    const flush = () => new Promise((r) => setTimeout(r, 0))

    test('publicar standalone guarda evento durável com playId para o worker de gamificação', async () => {
      const accountId = randomUUID()
      ownsStudio(accountId)
      let playId: string = randomUUID()
      const res = await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers: child(accountId),
          body: standaloneBody({ playId }),
        }),
      )
      expect(res.status).toBe(200)
      playId = (await readStudioPublication(res)).thread.playId
      expect(ctx.members.standaloneShowcases).toHaveLength(0)
      expect([...ctx.threadRepo.studioEvents.values()]).toMatchObject([
        { kind: 'standalone', payload: { playId, audience: 'kids' } },
      ])
    })

    test('o hit que CRUZA 10 jogadas dispara o marco de plays (1× — nem antes, nem depois)', async () => {
      const accountId = randomUUID()
      ownsStudio(accountId)
      let playId: string = randomUUID()
      const published = await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers: child(accountId),
          body: standaloneBody({ playId }),
        }),
      )
      expect(published.status).toBe(200)
      playId = (await readStudioPublication(published)).thread.playId
      const hit = () =>
        ctx.app.handle(
          jsonRequest('GET', `/hub/internal/studio-play/${playId}?count=1`, {
            headers: { 'x-internal-token': INTERNAL },
          }),
        )
      for (let i = 0; i < 9; i++) await hit()
      await flush()
      expect(ctx.members.playsMilestones.length).toBe(0)

      await hit() // 10º play → crossing exato
      await flush()
      expect(ctx.members.playsMilestones.length).toBe(1)
      expect(ctx.members.playsMilestones[0]).toMatchObject({ playId, milestone: 10 })

      await hit() // 11º → sem novo marco
      await flush()
      expect(ctx.members.playsMilestones.length).toBe(1)
    })

    test('play-check (S2S HMAC): visível → {visible, authorId, authorAccountId}; oculto → false; sem HMAC → 401', async () => {
      const PATH = '/hub/internal/play-check'
      const signedPlayCheck = (bodyStr: string, secret = 'test-gateway-hmac-secret-0001') => {
        const ts = Math.floor(Date.now() / 1000)
        const sig = signHmac(
          secret,
          canonicalHmacMessage({ method: 'POST', path: PATH, body: bodyStr }),
          ts,
        )
        return new Request(`http://local${PATH}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-signature': `t=${ts},v1=${sig}` },
          body: bodyStr,
        })
      }

      const authorProfile = randomUUID()
      ctx.members.communitiesByUser.set(authorProfile, new Set(['estudio-completo']))
      let playId: string = randomUUID()
      const create = await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers: child(authorProfile),
          body: standaloneBody({ playId }),
        }),
      )
      expect(create.status).toBe(200)
      playId = (await readStudioPublication(create.clone())).thread.playId

      const ok = await ctx.app.handle(signedPlayCheck(JSON.stringify({ playId })))
      expect(ok.status).toBe(200)
      const body = (await ok.json()) as {
        visible: boolean
        authorId: string | null
        authorAccountId: string | null
      }
      expect(body.visible).toBe(true)
      expect(body.authorId).toBe(authorProfile)
      // MP-26: a conta do autor vai junto quando o post a guarda. O jogo da criança no Estúdio livre
      // não guarda a conta: `null`, e o Members resolve o dono pelo registro dos perfis.
      expect(body.authorAccountId).toBeNull()

      // Oculta o post → play-check nega (e não vaza o autor).
      const { thread } = (await create.json()) as { thread: { id: string } }
      ctx.threadRepo.threads = ctx.threadRepo.threads.map((t) =>
        t.id === thread.id ? { ...t, status: 'hidden' } : t,
      )
      const hidden = await ctx.app.handle(signedPlayCheck(JSON.stringify({ playId })))
      expect(await hidden.json()).toEqual({ visible: false, authorId: null, authorAccountId: null })

      // Assinatura errada → 401.
      const bad = await ctx.app.handle(
        signedPlayCheck(JSON.stringify({ playId }), 'segredo-errado-123456'),
      )
      expect(bad.status).toBe(401)
    })

    test('MP-56: o cliente real do Members (checkPlay) contra a rota real, pela assinatura de verdade', async () => {
      const { createHubHttpGateway } = await import(
        '../../../members/src/infrastructure/gateways/hub-http.gateway'
      )
      const client = (secret: string) =>
        createHubHttpGateway({
          baseUrl: 'http://hub.internal',
          hmacSecret: secret,
          fetchImpl: (input, init) => ctx.app.handle(new Request(String(input), init)),
        })
      const authorProfile = randomUUID()
      ctx.members.communitiesByUser.set(authorProfile, new Set(['estudio-completo']))
      const create = await publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers: child(authorProfile),
          body: standaloneBody({ playId: randomUUID() }),
        }),
      )
      expect(create.status).toBe(200)
      const { playId } = (await readStudioPublication(create.clone())).thread
      expect(await client('test-gateway-hmac-secret-0001').checkPlay(playId, 'kids')).toEqual({
        visible: true,
        authorId: authorProfile,
        authorAccountId: null,
      })
      // Jogo que não existe: visível falso, sem autor.
      expect(await client('test-gateway-hmac-secret-0001').checkPlay(randomUUID(), 'kids')).toEqual(
        { visible: false, authorId: null, authorAccountId: null },
      )
      // Segredo errado: o Hub recusa (401) e o cliente responde "não sei" (null), nunca "visível".
      expect(await client('segredo-errado-do-ensaio-123456').checkPlay(playId, 'kids')).toBeNull()
    })
  })

  test('my-showcase-stats agrega SÓ os posts visíveis do próprio autor', async () => {
    const accountId = randomUUID()
    ownsStudio(accountId)
    const headers = child(accountId)
    let p1: string = randomUUID()
    const publish = (playId: string) =>
      publishApprovedStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
          headers,
          body: standaloneBody({ playId }),
        }),
      )
    const first = await publish(p1)
    expect(first.status).toBe(200)
    p1 = (await readStudioPublication(first)).thread.playId
    await publish(randomUUID())
    await ctx.app.handle(
      jsonRequest('GET', `/hub/internal/studio-play/${p1}?count=1`, {
        headers: { 'x-internal-token': INTERNAL },
      }),
    )
    const stats = await ctx.app.handle(jsonRequest('GET', '/hub/my-showcase-stats', { headers }))
    expect(stats.status).toBe(200)
    expect(await stats.json()).toEqual({ published: 2, plays: 1 })
    // Outro aluno NÃO vê os números de ninguém (agregado por autor).
    const other = await ctx.app.handle(
      jsonRequest('GET', '/hub/my-showcase-stats', { headers: child(randomUUID()) }),
    )
    expect(await other.json()).toEqual({ published: 0, plays: 0 })
  })
})
