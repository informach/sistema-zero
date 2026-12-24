import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { FRASES_DO_MURAL } from '@sistemazero/core/mural/frases'
import { adminHeaders, buildApp, jsonRequest, learnerHeaders } from '../helpers'

// Convívio do Explorador (24/12/2026): no Mural o elogio é uma frase pronta, conferida aqui; no
// Clube a conversa é livre e a resposta pode citar um jogo que esteja no Mural.

async function cena(band: AgeBand, autor: string = randomUUID(), leitor = randomUUID()) {
  const ctx = buildApp({ fixturePersonalBand: band })
  const space = await ctx.repo.createSpace({
    slug: `s-${randomUUID().slice(0, 6)}`,
    name: 'Mural',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: { visibility: 'public', courses: [], roles: [] },
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: 'geral',
    name: 'Geral',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: false,
    status: 'active',
  })
  const playId = randomUUID()
  const { thread: jogo } = await ctx.threadRepo.createShowcaseThread({
    id: randomUUID(),
    channelId: channel.id,
    authorId: autor,
    authorDisplayName: 'Mika',
    authorPublic: false,
    title: 'Pulo da Maré',
    slug: 'pulo-da-mare',
    body: 'Um jogo.',
    coverImageUrl: 'https://capas.test/pulo.webp',
    playId,
    publishedKidsBand: band,
    idempotencyKey: randomUUID(),
    now: new Date(),
  })
  const headers = learnerHeaders(leitor)
  const pedir = async (method: string, path: string, body?: unknown) => {
    const response = await ctx.app.handle(jsonRequest(method, path, { headers, body }))
    return { status: response.status, body: (await response.json()) as any }
  }
  return { ctx, channelId: channel.id, playId, jogo, pedir }
}

test('no Mural do Explorador só entra frase pronta; o texto livre é recusado', async () => {
  const { jogo, pedir } = await cena('explorador')
  const livre = await pedir('POST', `/hub/threads/${jogo.id}/comments`, { body: 'Moro na rua 7' })
  expect(livre.status).toBe(403)
  const frase = await pedir('POST', `/hub/threads/${jogo.id}/comments`, {
    body: `${FRASES_DO_MURAL[0].texto}!`,
  })
  expect(frase.status).toBe(201)
  // Editar a frase para um texto livre também não passa.
  const editado = await pedir('PATCH', `/hub/comments/${frase.body.id}`, {
    body: 'Moro na rua 7',
    version: frase.body.version,
  })
  expect(editado.status).toBe(403)
})

test('as outras faixas seguem comentando com as próprias palavras', async () => {
  const { jogo, pedir } = await cena('construtor')
  const livre = await pedir('POST', `/hub/threads/${jogo.id}/comments`, { body: 'Adorei a fase 2' })
  expect(livre.status).toBe(201)
})

test('no Clube a resposta cita um jogo do Mural, e a miniatura some quando ele sai do ar', async () => {
  const { ctx, channelId, playId, jogo, pedir } = await cena('explorador')
  const conversa = await pedir('POST', `/hub/channels/${channelId}/threads`, {
    title: 'Joguem o meu',
    body: 'Fiz ontem',
    playId,
  })
  expect(conversa.status).toBe(201)
  const miniatura = { playId, titulo: 'Pulo da Maré', capa: 'https://capas.test/pulo.webp' }
  expect(conversa.body.jogo).toEqual(miniatura)
  // A conversa da criança espera a equipe; aprovada, recebe respostas.
  const aprovada = ctx.threadRepo.threads.find((row) => row.id === conversa.body.id)
  if (!aprovada) throw new Error('conversa ausente')
  aprovada.status = 'visible'
  const falso = await pedir('POST', `/hub/threads/${conversa.body.id}/comments`, {
    body: 'Olha',
    playId: randomUUID(),
  })
  expect(falso.status).toBe(403)
  const resposta = await pedir('POST', `/hub/threads/${conversa.body.id}/comments`, {
    body: 'Que legal!',
    playId,
  })
  expect(resposta.status).toBe(201)
  expect(resposta.body.jogo).toEqual(miniatura)
  const lista = await pedir('GET', `/hub/threads/${conversa.body.id}/comments`)
  expect(lista.body.items[0].jogo).toEqual(miniatura)
  const guardado = ctx.threadRepo.threads.find((row) => row.id === jogo.id)
  if (!guardado) throw new Error('jogo ausente')
  guardado.status = 'hidden'
  const depois = await pedir('GET', `/hub/threads/${conversa.body.id}/comments`)
  expect('jogo' in depois.body.items[0]).toBe(false)
  expect('jogo' in (await pedir('GET', `/hub/threads/${conversa.body.id}`)).body).toBe(false)
})

test('a criança vê a capa do próprio jogo na lista dela e no aviso de quando ele saiu do ar', async () => {
  const eu = randomUUID()
  const { ctx, playId, jogo, pedir } = await cena('explorador', eu, eu)
  const capa = 'https://capas.test/pulo.webp'
  const meus = await pedir('GET', '/hub/my-threads')
  expect(meus.body.items).toMatchObject([{ id: jogo.id, playId, coverImageUrl: capa }])
  const tirou = await ctx.app.handle(
    jsonRequest('POST', `/hub/admin/threads/${jogo.id}/hide`, {
      headers: adminHeaders(),
      body: { reason: 'O título tinha o seu nome completo.' },
    }),
  )
  expect(tirou.status).toBe(200)
  const avisos = await pedir('GET', '/hub/my-moderation')
  expect(avisos.body.removed[0]).toMatchObject({ targetId: jogo.id, jogo: { playId, capa } })
})
