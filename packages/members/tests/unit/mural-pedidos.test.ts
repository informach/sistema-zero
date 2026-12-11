import { describe, expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { PEDIDO_MURAL_ABERTOS_MAX } from '@sistemazero/core/mural/pedidos'
import { Elysia } from 'elysia'
import { PedidosMuralDoResponsavelService } from '../../src/application/guardians/pedidos-mural-do-responsavel.service'
import { PedidosMuralService } from '../../src/application/mural/pedidos-mural.service'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { muralPedidosRoutes } from '../../src/interfaces/http/routes/mural-pedidos.routes'
import { InMemoryPedidoMuralRepository } from '../fakes/pedidos-mural-in-memory'

/**
 * "Mostrar uma criação" no Mural do Explorador (proposta visual de 11/12/2026): a criança pede para
 * um adulto, o responsável aprova ou recusa no Família e a publicação do Estúdio só passa com o
 * pedido aprovado do projeto, que vira `publicado` depois.
 */
const PERFIL = '3c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const IRMAO = '4c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const CONTA = '5c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const PLAY = '6c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const CAPA = 'data:image/png;base64,iVBORw0KGgo='
const now = new Date('2026-12-11T15:00:00.000Z')
const pedido = (projetoId = 'gato-na-praia') => ({
  projetoId,
  combinados: true as const,
  titulo: 'Gato na praia',
  capa: CAPA,
})

function montar(allowed = true) {
  const repo = new InMemoryPedidoMuralRepository()
  let tick = 0
  const clock = () => new Date(now.getTime() + tick++)
  const service = new PedidosMuralService({ pedidos: repo, clock })
  const requests: unknown[] = []
  const responsavel = new PedidosMuralDoResponsavelService({
    clock: () => now,
    authority: {
      async authorize(request) {
        requests.push(request)
        return {
          ...request,
          allowed,
          authorizationVersion: allowed ? 1 : null,
          validUntil: new Date(now.getTime() + 1000).toISOString(),
        }
      },
    },
    pedidos: repo,
  })
  return { repo, service, responsavel, requests }
}

const actor = {
  userId: 'a1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
  sessionId: 'b1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
}

describe('a criança pede para um adulto', () => {
  test('o pedido nasce pendente, e pedir de novo o mesmo projeto devolve o mesmo pedido', async () => {
    const { service, repo } = montar()
    const primeiro = await service.pedir({ profileId: PERFIL }, pedido())
    expect(primeiro.pedido).toMatchObject({
      projetoId: 'gato-na-praia',
      titulo: 'Gato na praia',
      capa: CAPA,
      estado: 'pendente',
      recado: null,
      decididoEm: null,
    })
    const segundo = await service.pedir({ profileId: PERFIL }, pedido())
    expect(segundo.pedido.id).toBe(primeiro.pedido.id)
    expect(repo.rows).toHaveLength(1)
  })

  test('sem os três combinados ou com campo a mais, nada é guardado', async () => {
    const { service, repo } = montar()
    await expect(
      service.pedir({ profileId: PERFIL }, { ...pedido(), combinados: false }),
    ).rejects.toThrow('inválido')
    await expect(
      service.pedir({ profileId: PERFIL }, { ...pedido(), estado: 'aprovado' }),
    ).rejects.toThrow('inválido')
    await expect(
      service.pedir({ profileId: PERFIL }, { ...pedido(), capa: 'https://fora.test/a.png' }),
    ).rejects.toThrow('inválido')
    expect(repo.rows).toHaveLength(0)
  })

  test('no teto de pedidos abertos, um projeto novo espera; o que já está aberto volta', async () => {
    const { service } = montar()
    for (let i = 0; i < PEDIDO_MURAL_ABERTOS_MAX; i++)
      await service.pedir({ profileId: PERFIL }, pedido(`jogo-${i}`))
    await expect(service.pedir({ profileId: PERFIL }, pedido('mais-um'))).rejects.toMatchObject({
      code: 'PEDIDOS_MURAL_DEMAIS',
    })
    expect((await service.pedir({ profileId: PERFIL }, pedido('jogo-3'))).pedido.projetoId).toBe(
      'jogo-3',
    )
    // O irmão tem a conta dele de pedidos.
    expect((await service.pedir({ profileId: IRMAO }, pedido('mais-um'))).pedido.estado).toBe(
      'pendente',
    )
  })

  test('a lista é só do perfil, do mais novo para o mais antigo', async () => {
    const { service } = montar()
    await service.pedir({ profileId: PERFIL }, pedido('a'))
    await service.pedir({ profileId: PERFIL }, pedido('b'))
    await service.pedir({ profileId: IRMAO }, pedido('c'))
    const { pedidos } = await service.listar({ profileId: PERFIL })
    expect(pedidos.map((item) => item.projetoId)).toEqual(['b', 'a'])
  })
})

describe('o responsável decide com a guarda atual (manage_consents)', () => {
  test('vê os pendentes com a capa e o nome, e a autorização é a de consentimento', async () => {
    const { service, responsavel, requests } = montar()
    await service.pedir({ profileId: PERFIL }, pedido())
    await service.pedir({ profileId: IRMAO }, pedido('do-irmao'))
    const lista = await responsavel.listar(actor, PERFIL)
    expect(lista.profileId).toBe(PERFIL)
    expect(lista.pedidos).toHaveLength(1)
    expect(lista.pedidos[0]).toMatchObject({ titulo: 'Gato na praia', capa: CAPA, descricao: null })
    expect(requests).toEqual([{ actor, profileId: PERFIL, permission: 'manage_consents' }])
  })

  test('sem a guarda, o perfil "não existe" e nada muda', async () => {
    const { service, responsavel, repo } = montar(false)
    const { pedido: aberto } = await service.pedir({ profileId: PERFIL }, pedido())
    await expect(responsavel.listar(actor, PERFIL)).rejects.toMatchObject({
      code: 'CONTENT_NOT_FOUND',
    })
    await expect(
      responsavel.decidir(actor, PERFIL, aberto.id, { decisao: 'aprovar' }),
    ).rejects.toMatchObject({ code: 'CONTENT_NOT_FOUND' })
    expect(repo.rows[0]?.estado).toBe('pendente')
  })

  test('recusar deixa o recado curto para a criança; decidir de novo não muda nada', async () => {
    const { service, responsavel } = montar()
    const { pedido: aberto } = await service.pedir({ profileId: PERFIL }, pedido())
    expect(
      await responsavel.decidir(actor, PERFIL, aberto.id, {
        decisao: 'recusar',
        recado: 'Vamos tirar o seu nome do título antes.',
      }),
    ).toEqual({ id: aberto.id, estado: 'recusado' })
    const [visto] = (await service.listar({ profileId: PERFIL })).pedidos
    expect(visto).toMatchObject({
      estado: 'recusado',
      recado: 'Vamos tirar o seu nome do título antes.',
    })
    expect(visto?.decididoEm).not.toBeNull()
    await expect(
      responsavel.decidir(actor, PERFIL, aberto.id, { decisao: 'aprovar' }),
    ).rejects.toMatchObject({ code: 'PEDIDO_MURAL_NAO_ENCONTRADO' })
    // Recusado, o projeto pode ser pedido de novo.
    expect((await service.pedir({ profileId: PERFIL }, pedido())).pedido.id).not.toBe(aberto.id)
  })

  test('o pedido de outra criança não é decidido pela rota de um filho', async () => {
    const { service, responsavel } = montar()
    const { pedido: doIrmao } = await service.pedir({ profileId: IRMAO }, pedido())
    await expect(
      responsavel.decidir(actor, PERFIL, doIrmao.id, { decisao: 'aprovar' }),
    ).rejects.toMatchObject({ code: 'PEDIDO_MURAL_NAO_ENCONTRADO' })
  })
})

describe('a publicação do Estúdio pelo pedido aprovado', () => {
  test('pendente não libera; aprovado libera uma vez; publicado fecha o pedido', async () => {
    const { service, responsavel } = montar()
    const { pedido: aberto } = await service.pedir({ profileId: PERFIL }, pedido())
    expect(await service.liberacao({ profileId: PERFIL }, 'gato-na-praia')).toEqual({
      liberado: false,
      pedidoId: null,
    })
    await responsavel.decidir(actor, PERFIL, aberto.id, { decisao: 'aprovar' })
    expect(await service.liberacao({ profileId: PERFIL }, 'gato-na-praia')).toEqual({
      liberado: true,
      pedidoId: aberto.id,
    })
    // O irmão não publica pelo pedido aprovado da irmã.
    expect((await service.liberacao({ profileId: IRMAO }, 'gato-na-praia')).liberado).toBe(false)
    await expect(
      service.publicado({ profileId: IRMAO }, aberto.id, { playId: PLAY }),
    ).rejects.toMatchObject({ code: 'PEDIDO_MURAL_NAO_ENCONTRADO' })
    const feito = await service.publicado({ profileId: PERFIL }, aberto.id, { playId: PLAY })
    expect(feito.pedido.estado).toBe('publicado')
    expect((await service.liberacao({ profileId: PERFIL }, 'gato-na-praia')).liberado).toBe(false)
    await expect(
      service.publicado({ profileId: PERFIL }, aberto.id, { playId: PLAY }),
    ).rejects.toMatchObject({ code: 'PEDIDO_MURAL_NAO_ENCONTRADO' })
  })
})

describe('as rotas', () => {
  const TOKEN = 'token-interno-de-teste'
  function app() {
    const { service, responsavel } = montar()
    const server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(muralPedidosRoutes({ service, responsavel, internalToken: TOKEN }))
    const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
      server.handle(
        new Request(`http://members.test${path}`, {
          method,
          headers: { 'content-type': 'application/json', ...headers },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        }),
      )
    return { call }
  }
  const crianca = {
    'x-internal-token': TOKEN,
    'x-auth-user-id': PERFIL,
    'x-auth-account-id': CONTA,
    'x-auth-kids-context': 'student',
  }

  test('a criança pede e lê pela própria sessão', async () => {
    const { call } = app()
    const criado = await call('POST', '/members/mural/pedidos', crianca, pedido())
    expect(criado.status).toBe(200)
    expect(criado.headers.get('cache-control')).toBe('private, no-store')
    const lista = await call('GET', '/members/mural/pedidos', crianca)
    expect(((await lista.json()) as { pedidos: unknown[] }).pedidos).toHaveLength(1)
    const liberacao = await call(
      'GET',
      '/members/mural/pedidos/liberacao?projetoId=gato-na-praia',
      crianca,
    )
    expect(await liberacao.json()).toEqual({ liberado: false, pedidoId: null })
  })

  test('a conta adulta, o suporte e quem vem sem o token interno não pedem', async () => {
    const { call } = app()
    const adulto = { 'x-internal-token': TOKEN, 'x-auth-user-id': CONTA }
    expect((await call('POST', '/members/mural/pedidos', adulto, pedido())).status).toBe(403)
    const suporte = {
      ...crianca,
      'x-auth-kids-context': 'support',
      'x-auth-impersonator-id': CONTA,
    }
    expect((await call('GET', '/members/mural/pedidos', suporte)).status).toBe(403)
    const semToken = { ...crianca, 'x-internal-token': 'outro' }
    expect((await call('GET', '/members/mural/pedidos', semToken)).status).toBe(401)
    // Estado vindo do navegador não entra (o Elysia descarta o campo a mais): nasce pendente.
    const torto = await call('POST', '/members/mural/pedidos', crianca, {
      ...pedido(),
      estado: 'aprovado',
    })
    expect(((await torto.json()) as { pedido: { estado: string } }).pedido.estado).toBe('pendente')
    // Sem os três combinados, recusa.
    expect(
      (await call('POST', '/members/mural/pedidos', crianca, { ...pedido(), combinados: false }))
        .status,
    ).toBe(400)
  })

  test('a criança não alcança a decisão do responsável', async () => {
    const { call } = app()
    const criado = await call('POST', '/members/mural/pedidos', crianca, pedido())
    const { pedido: aberto } = (await criado.json()) as { pedido: { id: string } }
    const decisao = await call(
      'POST',
      `/members/parents/children/${PERFIL}/mural-pedidos/${aberto.id}/decisao`,
      crianca,
      { decisao: 'aprovar' },
    )
    expect(decisao.status).toBe(403)
  })
})
