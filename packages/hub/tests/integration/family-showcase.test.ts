import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FamilyShowcaseRoster } from '@sistemazero/core/family-membership'
import { KIDS_IDENTITY_HEADERS, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import type { FamilyShowcaseRosterV2Source } from '../../src/domain/ports/family-showcase-roster-v2-source.port'
import { buildApp, jsonRequest, studentHeaders } from '../helpers'
import {
  adultSubject,
  childSubject,
  familyRosterFrame,
} from '../support/family-showcase-v2-fixture'

const viewer = randomUUID()
const partner = randomUUID()
const child = randomUUID()
const stranger = randomUUID()
const session = '90000000-0000-4000-8000-000000000003'

function roster(over: Partial<FamilyShowcaseRoster> = {}) {
  const calls: { userId: string; sessionId: string }[] = []
  const source: FamilyShowcaseRosterV2Source & { calls: typeof calls; fail: boolean } = {
    calls,
    fail: false,
    async read(request) {
      calls.push({ ...request.actor })
      if (source.fail) throw new Error('auth fora')
      const current = { adults: [viewer, partner], children: [child], ...over }
      return familyRosterFrame(request, [
        ...current.adults.map(adultSubject),
        ...current.children.map((id) => childSubject(id)),
      ])
    },
  }
  return source
}

async function preparar(source?: FamilyShowcaseRosterV2Source) {
  const ctx = buildApp({ familyRoster: source })
  const canais: Record<string, string> = {}
  for (const audience of ['kids', 'adult'] as const) {
    const space = await ctx.repo.createSpace({
      slug: `mural-${audience}`,
      name: 'Mural',
      description: null,
      iconUrl: null,
      audience,
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      requiresApproval: true,
      teaserWhenLocked: true,
      status: 'active',
    })
    const canal = await ctx.repo.createChannel(space.id, {
      slug: 'parede',
      name: 'Parede',
      topic: null,
      accessConfig: null,
      postingPolicy: 'staff_only',
      requiresApproval: null,
      status: 'active',
    })
    canais[audience] = canal.id
  }
  let indice = 0
  const publicar = async (
    autor: string,
    audience: 'kids' | 'adult',
    extra: { cover?: string } = {},
  ) => {
    indice += 1
    const row = await ctx.threadRepo.createThread({
      id: randomUUID(),
      channelId: canais[audience] as string,
      authorId: autor,
      authorAccountId: autor,
      authorDisplayName: 'Nome antigo',
      authorPublic: false,
      title: `Jogo ${indice}`,
      slug: `jogo-${indice}`,
      body: '',
      status: 'visible',
      attachmentIds: [],
      playId: randomUUID(),
      now: new Date(2026, 11, 1, 0, 0, indice),
    })
    row.authorSubject = audience === 'adult' ? adultSubject(autor) : childSubject(autor)
    row.isShowcase = true
    row.coverImageUrl = extra.cover ?? null
    return row
  }
  const ler = (headers: Record<string, string> = studentHeaders(viewer)) =>
    ctx.app.handle(jsonRequest('GET', '/hub/showcase/family', { headers }))
  return { ...ctx, publicar, ler }
}

describe('GET /hub/showcase/family', () => {
  test('adultos da família na Mostra adulta e a criança no Mural Kids, do mais novo', async () => {
    const source = roster()
    const ctx = await preparar(source)
    ctx.adultNicknames.set(viewer, 'Mãe da Lia')
    ctx.adultNicknames.set(partner, 'Pai')
    ctx.members.publicIdentities.set(child, { publicNickname: 'Lia', publicProfileEnabled: false })
    const meu = await ctx.publicar(viewer, 'adult', { cover: 'https://cdn.test/capa.png' })
    const doPai = await ctx.publicar(partner, 'adult', { cover: 'javascript:alert(1)' })
    const daCrianca = await ctx.publicar(child, 'kids')
    // Fora: o adulto no Mural Kids (perfil-padrão antigo tem o id da conta), a criança na
    // Mostra adulta, gente de fora, rascunho, post sem jogo e o mesmo jogo republicado.
    await ctx.publicar(viewer, 'kids')
    await ctx.publicar(child, 'adult')
    await ctx.publicar(stranger, 'adult')
    const oculto = await ctx.publicar(partner, 'adult')
    oculto.status = 'hidden'
    const semJogo = await ctx.publicar(partner, 'adult')
    semJogo.playId = null
    const conversa = await ctx.publicar(partner, 'adult')
    conversa.isShowcase = false
    const repetido = await ctx.publicar(viewer, 'adult')
    repetido.playId = meu.playId

    const resposta = await ctx.ler()
    expect(resposta.status).toBe(200)
    expect(resposta.headers.get('cache-control')).toBe('private, no-store')
    const { items } = (await resposta.json()) as { items: Record<string, unknown>[] }
    expect(items.map((item) => item.threadId)).toEqual([repetido.id, daCrianca.id, doPai.id])
    expect(items[0]).toEqual({
      threadId: repetido.id,
      playId: meu.playId,
      title: repetido.title,
      coverImageUrl: null,
      createdAt: repetido.createdAt.toISOString(),
      authorKind: 'adult',
      authorId: viewer,
      displayName: 'Mãe da Lia',
      isViewer: true,
      // Mesa da família, lote 5: as jogadas do jogo.
      playsCount: 0,
    })
    expect(items[1]).toMatchObject({ authorKind: 'child', displayName: 'Lia', isViewer: false })
    expect(items[2]).toMatchObject({ displayName: 'Pai', coverImageUrl: null, isViewer: false })
    expect(source.calls).toEqual([{ userId: viewer, sessionId: session }])
  })

  test('Mesa da família, lote 5: cada jogo traz as jogadas do post', async () => {
    const ctx = await preparar(roster())
    const meu = await ctx.publicar(viewer, 'adult')
    meu.playsCount = 42
    const daCrianca = await ctx.publicar(child, 'kids')
    daCrianca.playsCount = 3
    const resposta = await ctx.ler()
    expect(resposta.status).toBe(200)
    const { items } = (await resposta.json()) as { items: Record<string, unknown>[] }
    expect(items.map((item) => [item.threadId, item.playsCount])).toEqual([
      [daCrianca.id, 3],
      [meu.id, 42],
    ])
  })

  test('sem apelido, moderado ou criança sem identidade: "Criador(a)", nunca o snapshot', async () => {
    const ctx = await preparar(roster())
    ctx.adultNicknames.set(partner, null)
    ctx.adultNicknames.moderate(viewer)
    await ctx.publicar(partner, 'adult')
    await ctx.publicar(viewer, 'adult')
    await ctx.publicar(child, 'kids')
    const { items } = (await (await ctx.ler()).json()) as { items: { displayName: string }[] }
    expect(items.map((item) => item.displayName)).toEqual([
      'Criador(a)',
      'Criador(a)',
      'Criador(a)',
    ])
  })

  test('quem sai do roster some na próxima leitura (referência, não cópia)', async () => {
    const source = roster()
    const ctx = await preparar(source)
    await ctx.publicar(partner, 'adult')
    await ctx.publicar(child, 'kids')
    expect(((await (await ctx.ler()).json()) as { items: unknown[] }).items).toHaveLength(2)
    source.read = async (request) => familyRosterFrame(request, [adultSubject(viewer)])
    expect(((await (await ctx.ler()).json()) as { items: unknown[] }).items).toEqual([])
  })

  test('mural de instituição nunca entra', async () => {
    const ctx = await preparar(roster())
    const row = await ctx.publicar(partner, 'adult')
    ctx.threadRepo.institutionForChannel = (id) => id === row.channelId
    expect(((await (await ctx.ler()).json()) as { items: unknown[] }).items).toEqual([])
  })

  test('só a sessão regular própria do adulto: perfil, Kids, suporte e desktop são recusados', async () => {
    const source = roster()
    const ctx = await preparar(source)
    const recusas = [
      studentHeaders(viewer, { 'x-auth-account-id': randomUUID() }),
      studentHeaders(viewer, { [KIDS_IDENTITY_HEADERS.context]: 'student' }),
      studentHeaders(viewer, { 'x-auth-impersonator-id': randomUUID() }),
      studentHeaders(viewer, { 'x-auth-impersonation-mode': 'support_readonly' }),
      studentHeaders(viewer, { 'x-auth-desktop-device-id': randomUUID() }),
    ]
    const semSessao = studentHeaders(viewer)
    delete semSessao['x-auth-regular-session-id']
    recusas.push(semSessao)
    const semPrazo = studentHeaders(viewer)
    delete semPrazo[SESSION_EXPIRATION_HEADER]
    recusas.push(semPrazo)
    for (const headers of recusas) expect((await ctx.ler(headers)).status).toBe(403)
    const semToken = studentHeaders(viewer)
    delete semToken['x-internal-token']
    expect((await ctx.ler(semToken)).status).toBe(401)
    expect(source.calls).toEqual([])
  })

  test('Auth fora do ar ou não configurado: 503, nunca uma lista vazia', async () => {
    const source = roster()
    source.fail = true
    expect((await (await preparar(source)).ler()).status).toBe(503)
    expect((await (await preparar()).ler()).status).toBe(503)
  })

  test('fonte de nomes fora do ar: os jogos aparecem com o rótulo neutro', async () => {
    const ctx = await preparar(roster())
    ctx.adultNicknames.fail = true
    ctx.members.getPublicProfileIdentities = async () => {
      throw new Error('members fora')
    }
    await ctx.publicar(partner, 'adult')
    await ctx.publicar(child, 'kids')
    const { items } = (await (await ctx.ler()).json()) as { items: { displayName: string }[] }
    expect(items.map((item) => item.displayName)).toEqual(['Criador(a)', 'Criador(a)'])
  })
})
