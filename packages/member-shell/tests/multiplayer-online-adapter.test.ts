import { describe, expect, test } from 'bun:test'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { createHostSession } from '@sistemazero/multiplayer-client/host'
import {
  createMultiplayerOnlineAdapter,
  lessonStudioBlockOf,
  MultiplayerOnlineError,
} from '../src/lib/multiplayer-online'

const ROOM = 'a0000000-0000-4000-8000-0000000000aa'

function fake(replies: Record<string, { status: number; body: unknown }>) {
  const calls: { url: string; init: RequestInit }[] = []
  const request = async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    const reply = replies[`${init.method ?? 'GET'} ${url}`] ?? { status: 404, body: null }
    return new Response(JSON.stringify(reply.body), { status: reply.status })
  }
  return { request, calls }
}

const signal = () => new AbortController().signal

describe('adaptador da sala online do laboratório (BFF do app)', () => {
  test('criar manda só o projeto, com a chave do pedido (a mesma na repetição), e devolve sala e geração', async () => {
    const f = fake({
      'POST /api/multiplayer/salas': {
        status: 201,
        body: { room: { roomId: ROOM, generation: 1, authorSlot: 1 } },
      },
    })
    const online = createMultiplayerOnlineAdapter(f.request)
    const idempotencyKey = 'sala-a0000000-0000-4000-8000-000000000001'
    for (let attempt = 0; attempt < 2; attempt++)
      expect(
        await online.createRoom({ projectId: 'p1', idempotencyKey, signal: signal() }),
      ).toEqual({ roomId: ROOM, generation: 1 })
    expect(f.calls).toHaveLength(2)
    for (const call of f.calls) {
      expect(JSON.parse(String(call.init.body))).toEqual({
        origin: { kind: 'saved-project', projectId: 'p1' },
      })
      expect(new Headers(call.init.headers).get('idempotency-key')).toBe(idempotencyKey)
    }
  })

  test('a recusa do BFF vira o código; resposta fora do formato não vira admissão', async () => {
    const f = fake({
      [`POST /api/multiplayer/salas/${ROOM}/entrada`]: {
        status: 409,
        body: { error: { code: 'PLAYER_LIMIT' } },
      },
    })
    const online = createMultiplayerOnlineAdapter(f.request)
    const refused = await online
      .admit({ roomId: ROOM, generation: 1, signal: signal() })
      .catch((error) => error)
    expect(refused).toBeInstanceOf(MultiplayerOnlineError)
    expect(refused.code).toBe('PLAYER_LIMIT')
    const odd = fake({
      [`POST /api/multiplayer/salas/${ROOM}/entrada`]: {
        status: 201,
        body: { seat: { sessionId: 's' }, upgradeTicket: 't' },
      },
    })
    const bad = await createMultiplayerOnlineAdapter(odd.request)
      .admit({ roomId: ROOM, generation: 1, signal: signal() })
      .catch((error) => error)
    expect(bad.code).toBe('UPSTREAM_INCOMPATIBLE')
  })

  test('Mundo 3D: o mapa em preparo (202) traz o prazo para repetir; a recusa traz a dica; o jogo traz o mapa', async () => {
    const f = fake({
      'POST /api/multiplayer/salas': { status: 202, body: { preparing: { retryAfterMs: 3_000 } } },
      [`GET /api/multiplayer/salas/${ROOM}/jogo`]: {
        status: 200,
        body: {
          project: { id: 'p1' },
          rules: {},
          declarationRules: {},
          engineData: { version: 1 },
        },
      },
    })
    const online = createMultiplayerOnlineAdapter(f.request)
    const preparing = await online
      .createRoom({ projectId: 'p1', idempotencyKey: 'sala-1', signal: signal() })
      .catch((error) => error)
    expect(preparing).toBeInstanceOf(MultiplayerOnlineError)
    expect(preparing).toMatchObject({ code: 'preparing', retryAfterMs: 3_000 })
    expect((await online.artifact({ roomId: ROOM, signal: signal() })).engineData).toEqual({
      version: 1,
    })
    // Recusa nunca traz prazo para repetir (só o 202 da preparação); dica fora da forma não vale.
    for (const error of [
      { code: 'RULES_INVALID', hint: 'world-pending' },
      // MP-38: o mundo grande demais tem a própria frase.
      { code: 'RULES_INVALID', hint: 'world-budget' },
      { code: 'OWNERSHIP_UNRESOLVED', hint: 'outra', retryAfterMs: 3_000 },
    ]) {
      const refused = await createMultiplayerOnlineAdapter(
        fake({ 'POST /api/multiplayer/salas': { status: 422, body: { error } } }).request,
      )
        .createRoom({ projectId: 'p1', idempotencyKey: 'sala-1', signal: signal() })
        .catch((reason) => reason)
      expect(refused.retryAfterMs).toBeUndefined()
      expect(refused.hint).toBe(error.hint === 'outra' ? undefined : error.hint)
    }
  })

  test('com o host do navegador: o direito que acaba no BFF encerra a sessão sem insistir', async () => {
    const admitted = {
      status: 201,
      body: {
        seat: { name: 'mp-authoritative', sessionId: 's', roomId: ROOM, processId: 'p' },
        upgradeTicket: 'bilhete',
        socketUrl: 'https://borda.example',
      },
    }
    for (const refusal of [
      // Quem saiu da equipe: o BFF responde 404 sem chamar a borda.
      { status: 404, body: { error: { code: 'NOT_FOUND' } } },
      // A política do serviço, repassada pelo BFF.
      { status: 403, body: { error: { code: 'SPACE_FORBIDDEN' } } },
      { status: 403, body: { error: { code: 'HOSTING_UNAVAILABLE' } } },
      // A borda sem o código do contrato.
      { status: 403, body: null },
    ]) {
      const replies = [admitted, refusal]
      const calls: string[] = []
      const online = createMultiplayerOnlineAdapter(async (url) => {
        calls.push(url)
        const reply = replies[Math.min(calls.length - 1, replies.length - 1)]!
        return new Response(JSON.stringify(reply.body), { status: reply.status })
      })
      const leaves: ((code: number) => void)[] = []
      const session = await createHostSession({
        admit: (s) => online.admit({ roomId: ROOM, generation: 1, signal: s }),
        join: async () => ({
          send() {},
          onMessage() {},
          onLeave(callback) {
            leaves.push(callback)
          },
          async leave() {},
          terminate() {},
        }),
        reconnectDelaysMs: [1, 1, 1, 1, 1],
        sleep: async () => {},
      })
      leaves[0]?.(1006)
      expect({ refusal, reason: await session.closed }).toEqual({ refusal, reason: 'access-ended' })
      expect({ refusal, admissions: calls.length }).toEqual({ refusal, admissions: 2 })
    }
  })

  test('convite e pedidos pelas rotas do app: gerar, ler só o apelido e decidir', async () => {
    const base = `/api/multiplayer/salas/${ROOM}`
    const f = fake({
      [`POST ${base}/convite`]: {
        status: 201,
        body: {
          invitation: {
            id: 'a0000000-0000-4000-8000-0000000000bb',
            code: 'c'.repeat(43),
            expiresAt: '2026-12-23T14:10:00.000Z',
          },
        },
      },
      [`GET ${base}/pedidos`]: {
        status: 200,
        body: {
          requests: [
            {
              id: 'a0000000-0000-4000-8000-0000000000cc',
              label: 'Tigre Azul 12',
              createdAt: '2026-12-22T14:00:00.000Z',
              extra: 'não passa',
            },
            {
              id: 'a0000000-0000-4000-8000-0000000000dd',
              label: 'Coruja Verde 7',
              otherFamily: true,
              createdAt: '2026-12-22T14:01:00.000Z',
            },
          ],
        },
      },
      [`POST ${base}/pedidos/a0000000-0000-4000-8000-0000000000cc/aprovar`]: {
        status: 200,
        body: {},
      },
      [`POST ${base}/pedidos/a0000000-0000-4000-8000-0000000000cc/recusar`]: {
        status: 200,
        body: {},
      },
    })
    const online = createMultiplayerOnlineAdapter(f.request)
    expect(await online.issueInvitation({ roomId: ROOM, signal: signal() })).toEqual({
      code: 'c'.repeat(43),
      expiresAt: '2026-12-23T14:10:00.000Z',
    })
    expect(await online.pendingRequests({ roomId: ROOM, signal: signal() })).toEqual([
      {
        id: 'a0000000-0000-4000-8000-0000000000cc',
        label: 'Tigre Azul 12',
        createdAt: '2026-12-22T14:00:00.000Z',
        // MP-45: a criança vê "da sua família" só quando o pedido não é de outra família.
        otherFamily: false,
      },
      {
        id: 'a0000000-0000-4000-8000-0000000000dd',
        label: 'Coruja Verde 7',
        createdAt: '2026-12-22T14:01:00.000Z',
        otherFamily: true,
      },
    ])
    for (const approve of [true, false])
      await online.decideRequest({
        roomId: ROOM,
        requestId: 'a0000000-0000-4000-8000-0000000000cc',
        approve,
        signal: signal(),
      })
    expect(f.calls.map((call) => `${call.init.method ?? 'GET'} ${call.url}`).slice(2)).toEqual([
      `POST ${base}/pedidos/a0000000-0000-4000-8000-0000000000cc/aprovar`,
      `POST ${base}/pedidos/a0000000-0000-4000-8000-0000000000cc/recusar`,
    ])
  })

  test('a admissão leva só a reserva, o bilhete e o endereço do socket', async () => {
    const f = fake({
      [`POST /api/multiplayer/salas/${ROOM}/entrada`]: {
        status: 201,
        body: {
          seat: {
            name: 'mp-authoritative',
            sessionId: 's',
            roomId: ROOM,
            processId: 'p',
            extra: 1,
          },
          upgradeTicket: 'bilhete',
          socketUrl: 'https://borda.example',
        },
      },
    })
    expect(
      await createMultiplayerOnlineAdapter(f.request).admit({
        roomId: ROOM,
        generation: 1,
        signal: signal(),
      }),
    ).toEqual({
      seat: { name: 'mp-authoritative', sessionId: 's', roomId: ROOM, processId: 'p' },
      upgradeTicket: 'bilhete',
      socketUrl: 'https://borda.example',
    })
  })

  test('MP-24: a admissão depois da retomada traz a geração nova da sala; valor estranho fica de fora', async () => {
    const admitted = (generation: unknown) =>
      fake({
        [`POST /api/multiplayer/salas/${ROOM}/entrada`]: {
          status: 201,
          body: {
            seat: { name: 'mp-authoritative', sessionId: 's', roomId: ROOM },
            upgradeTicket: 'bilhete',
            socketUrl: 'https://borda.example',
            generation,
          },
        },
      })
    // Quem tinha lugar pede com a geração que conhecia; a rota responde com a da sala agora.
    const moved = admitted(2)
    const admission = await createMultiplayerOnlineAdapter(moved.request).admit({
      roomId: ROOM,
      generation: 1,
      signal: signal(),
    })
    expect(admission.generation).toBe(2)
    expect(JSON.parse(String(moved.calls[0]!.init.body))).toEqual({ generation: 1 })
    for (const odd of [0, 1.5, '2', null]) {
      const answer = await createMultiplayerOnlineAdapter(admitted(odd).request).admit({
        roomId: ROOM,
        generation: 1,
        signal: signal(),
      })
      expect('generation' in answer).toBe(false)
    }
  })
})

describe('adaptador da sala da turma (Estúdio da aula do tablet)', () => {
  const LESSON = 'a1000000-0000-4000-8000-0000000000a1'
  const BLOCK = 'b1000000-0000-4000-8000-0000000000b1'
  const SESSION = 'c1000000-0000-4000-8000-0000000000c1'
  const school = { lessonId: LESSON, className: '5º A', viewerId: SESSION }
  const created = {
    'POST /api/escola/salas': { status: 201, body: { room: { roomId: ROOM, generation: 1 } } },
  }

  test('o projeto aberto é o rascunho do bloco desta sessão: vai só a aula e o bloco', async () => {
    const f = fake(created)
    const online = createMultiplayerOnlineAdapter(f.request, { base: '/api/escola/salas', school })
    expect(
      await online.createRoom({
        projectId: lessonStudioProjectId(BLOCK, SESSION),
        idempotencyKey: 'sala-a0000000-0000-4000-8000-000000000002',
        signal: signal(),
      }),
    ).toEqual({ roomId: ROOM, generation: 1 })
    expect(f.calls.map((call) => JSON.parse(String(call.init.body)))).toEqual([
      { lessonId: LESSON, blockId: BLOCK },
    ])
    expect(online.classroom).toEqual({ className: '5º A' })
  })

  test('projeto de outra sessão, sem bloco ou fora do Estúdio da aula: nada sai daqui', async () => {
    const f = fake(created)
    const online = createMultiplayerOnlineAdapter(f.request, { base: '/api/escola/salas', school })
    for (const projectId of [
      lessonStudioProjectId(BLOCK, 'd1000000-0000-4000-8000-0000000000d1'),
      lessonStudioProjectId(BLOCK),
      BLOCK,
      'projeto-de-casa',
    ]) {
      const refused = await online
        .createRoom({
          projectId,
          idempotencyKey: 'sala-a0000000-0000-4000-8000-000000000003',
          signal: signal(),
        })
        .catch((error) => error)
      expect(refused).toBeInstanceOf(MultiplayerOnlineError)
      expect(refused.code).toBe('INVALID_PROJECT')
    }
    expect(f.calls).toHaveLength(0)
    expect(lessonStudioBlockOf(lessonStudioProjectId(BLOCK.toUpperCase(), SESSION), SESSION)).toBe(
      BLOCK,
    )
  })
})

describe('adaptador da sala do jogo publicado (MP-45, página /jogar/<id>/sala)', () => {
  const PLAY = 'b0000000-0000-4000-8000-0000000000bb'

  test('outro "projeto" não sai da página: nada vai ao BFF', async () => {
    const f = fake({})
    const online = createMultiplayerOnlineAdapter(f.request, { publication: { playId: PLAY } })
    const refused = await online
      .createRoom({
        projectId: 'c0000000-0000-4000-8000-0000000000cc',
        idempotencyKey: 'sala-a0000000-0000-4000-8000-000000000002',
        signal: signal(),
      })
      .catch((error) => error)
    expect(refused).toBeInstanceOf(MultiplayerOnlineError)
    expect(refused.code).toBe('INVALID_PROJECT')
    expect(f.calls).toHaveLength(0)
  })

  test('a sala nasce da publicação: vai só a origem `publication` com o id dela', async () => {
    const f = fake({
      'POST /api/multiplayer/salas': {
        status: 201,
        body: { room: { roomId: ROOM, generation: 1, authorSlot: 1 } },
      },
    })
    const online = createMultiplayerOnlineAdapter(f.request, {
      publication: { playId: PLAY },
      invitationLink: (code) => `https://kids.exemplo/sala#${code}`,
    })
    const idempotencyKey = 'sala-a0000000-0000-4000-8000-000000000003'
    expect(await online.createRoom({ projectId: PLAY, idempotencyKey, signal: signal() })).toEqual({
      roomId: ROOM,
      generation: 1,
    })
    expect(JSON.parse(String(f.calls[0]?.init.body))).toEqual({
      origin: { kind: 'publication', playId: PLAY },
    })
    expect(new Headers(f.calls[0]?.init.headers).get('idempotency-key')).toBe(idempotencyKey)
    expect(online.invitationLink?.('abc')).toBe('https://kids.exemplo/sala#abc')
  })
})
