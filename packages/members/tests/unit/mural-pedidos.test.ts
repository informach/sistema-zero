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

type Identidades = NonNullable<
  ConstructorParameters<typeof PedidosMuralDoResponsavelService>[0]['identidades']
>

function montar(
  allowed = true,
  identidades?: Identidades,
  hub?: ConstructorParameters<typeof PedidosMuralDoResponsavelService>[0]['hub'],
) {
  const repo = new InMemoryPedidoMuralRepository()
  let tick = 0
  const clock = () => new Date(now.getTime() + tick++)
  const service = new PedidosMuralService({ pedidos: repo, clock })
  const requests: unknown[] = []
  const responsavel = new PedidosMuralDoResponsavelService({
    hub,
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
    ...(identidades ? { identidades } : {}),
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

  test('a lista traz o projeto e o apelido público (o mesmo do Mural), nunca outro perfil', async () => {
    const pedidos: string[][] = []
    const { service, responsavel } = montar(true, {
      async getProfileIdentities(ids) {
        pedidos.push(ids)
        return new Map([[PERFIL, { firstName: 'Estrela Rosa', public: false }]])
      },
    })
    await service.pedir({ profileId: PERFIL }, pedido())
    const lista = await responsavel.listar(actor, PERFIL)
    expect(lista.apelidoPublico).toBe('Estrela Rosa')
    expect(lista.pedidos[0]?.projetoId).toBe('gato-na-praia')
    expect(pedidos).toEqual([[PERFIL]])
  })

  test('sem o Auth, com o Auth fora do ar ou sem o perfil, o apelido vem nulo e a lista segue', async () => {
    for (const identidades of [
      undefined,
      {
        async getProfileIdentities(): Promise<never> {
          throw new Error('auth fora do ar')
        },
      },
      { getProfileIdentities: async () => new Map() },
      {
        getProfileIdentities: async () =>
          new Map([[PERFIL, { firstName: 'x'.repeat(200), public: false }]]),
      },
    ]) {
      const { service, responsavel } = montar(true, identidades)
      await service.pedir({ profileId: PERFIL }, pedido())
      const lista = await responsavel.listar(actor, PERFIL)
      expect(lista.apelidoPublico).toBeNull()
      expect(lista.pedidos).toHaveLength(1)
    }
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

  test('aprovar com recado: a criança lê no aprovado, e o recado continua depois de publicar', async () => {
    const { service, responsavel, repo } = montar()
    const { pedido: aberto } = await service.pedir({ profileId: PERFIL }, pedido())
    expect(
      await responsavel.decidir(actor, PERFIL, aberto.id, {
        decisao: 'aprovar',
        recado: '  Adorei o farol! ',
      }),
    ).toEqual({ id: aberto.id, estado: 'aprovado' })
    expect(repo.rows[0]).toMatchObject({ estado: 'aprovado', recado: 'Adorei o farol!' })
    const [aprovado] = (await service.listar({ profileId: PERFIL })).pedidos
    expect(aprovado).toMatchObject({ estado: 'aprovado', recado: 'Adorei o farol!' })
    const { pedido: publicado } = await service.publicado({ profileId: PERFIL }, aberto.id, {
      playId: PLAY,
    })
    expect(publicado).toMatchObject({ estado: 'publicado', recado: 'Adorei o farol!' })
    expect((await service.listar({ profileId: PERFIL })).pedidos[0]?.recado).toBe('Adorei o farol!')
  })

  test('aprovar sem recado (ou com recado nulo) segue como antes', async () => {
    const { service, responsavel, repo } = montar()
    const a = (await service.pedir({ profileId: PERFIL }, pedido('a'))).pedido
    const b = (await service.pedir({ profileId: PERFIL }, pedido('b'))).pedido
    await responsavel.decidir(actor, PERFIL, a.id, { decisao: 'aprovar' })
    await responsavel.decidir(actor, PERFIL, b.id, { decisao: 'aprovar', recado: null })
    expect(repo.rows.map((row) => [row.estado, row.recado])).toEqual([
      ['aprovado', null],
      ['aprovado', null],
    ])
    expect(
      (await service.listar({ profileId: PERFIL })).pedidos.map((item) => item.recado),
    ).toEqual([null, null])
  })

  test('recado longo demais ou vazio não decide nada', async () => {
    const { service, responsavel, repo } = montar()
    const { pedido: aberto } = await service.pedir({ profileId: PERFIL }, pedido())
    for (const recado of ['x'.repeat(141), '   '])
      for (const decisao of ['aprovar', 'recusar'])
        await expect(
          responsavel.decidir(actor, PERFIL, aberto.id, { decisao, recado }),
        ).rejects.toThrow('inválida')
    expect(repo.rows[0]?.estado).toBe('pendente')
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
    // O jogo publicado volta com o id dele (o "Ver no Mural" da criança); antes disso, nunca.
    expect(aberto.playId).toBeNull()
    expect(feito.pedido).toMatchObject({ estado: 'publicado', playId: PLAY })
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

  test('a lista do responsável preserva a versão anterior até o Família pedir os campos novos', async () => {
    const { call } = app()
    const criado = await call('POST', '/members/mural/pedidos', crianca, pedido())
    expect(criado.ok).toBe(true)
    const headers = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': actor.userId,
      'x-auth-regular-session-id': actor.sessionId,
    }
    const path = `/members/parents/children/${PERFIL}/mural-pedidos`
    const previous = await call('GET', path, headers)
    expect(previous.status).toBe(200)
    const oldList = (await previous.json()) as { pedidos: unknown[] }
    expect(oldList).not.toHaveProperty('apelidoPublico')
    expect(oldList.pedidos[0]).toBeDefined()
    expect(oldList.pedidos[0]).not.toHaveProperty('projetoId')
    const current = await call('GET', path, { ...headers, 'x-family-view-version': '2' })
    expect(current.status).toBe(200)
    expect(await current.json()).toMatchObject({
      apelidoPublico: null,
      pedidos: [{ projetoId: 'gato-na-praia' }],
    })
  })

  test('o responsável aprova com recado pela rota; recado longo demais é recusado', async () => {
    const { call } = app()
    const criado = await call('POST', '/members/mural/pedidos', crianca, pedido())
    const { pedido: aberto } = (await criado.json()) as { pedido: { id: string } }
    const responsavel = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': actor.userId,
      'x-auth-regular-session-id': actor.sessionId,
    }
    const caminho = `/members/parents/children/${PERFIL}/mural-pedidos/${aberto.id}/decisao`
    expect(
      (await call('POST', caminho, responsavel, { decisao: 'aprovar', recado: 'x'.repeat(141) }))
        .status,
    ).toBe(400)
    const decisao = await call('POST', caminho, responsavel, {
      decisao: 'aprovar',
      recado: 'Adorei o farol!',
    })
    expect(decisao.status).toBe(200)
    expect(await decisao.json()).toEqual({ id: aberto.id, estado: 'aprovado' })
    const lista = await call('GET', '/members/mural/pedidos', crianca)
    expect(
      ((await lista.json()) as { pedidos: { recado: string | null }[] }).pedidos[0]?.recado,
    ).toBe('Adorei o farol!')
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

test('retirada só com autoridade atual e no perfil solicitado', async () => {
  const anterior = { ...process.env }
  try {
    process.env.RAILWAY_PROJECT_ID = '415d5a1c-5f75-432c-8445-b395d0977ce3'
    process.env.RAILWAY_ENVIRONMENT_ID = 'f634cff6-aafb-4804-8b69-172fad4e946e'

    const enviados: unknown[] = []
    const hub = {
      retirarDoMural: async (input: unknown) => {
        enviados.push(input)
        return true
      },
    }
    const negado = montar(false, undefined, hub)
    await expect(negado.responsavel.retirar(actor, IRMAO, PLAY)).rejects.toThrow()
    expect(enviados).toHaveLength(0)
    const ok = montar(true, undefined, hub)
    expect(await ok.responsavel.retirar(actor, PERFIL, PLAY)).toEqual({
      retirado: true,
      playId: PLAY,
    })
    expect(ok.requests[0]).toMatchObject({ permission: 'manage_consents', profileId: PERFIL })
    expect(enviados).toEqual([
      { playId: PLAY, profileId: PERFIL, validUntil: new Date(now.getTime() + 1000).toISOString() },
    ])
  } finally {
    for (const k of ['RAILWAY_PROJECT_ID', 'RAILWAY_ENVIRONMENT_ID']) {
      if (anterior[k] === undefined) delete process.env[k]
      else process.env[k] = anterior[k]
    }
  }
})
