import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createMultiplayerGuardianRoomsRoutes } = await import(
  '../src/routes/multiplayer-guardian-rooms'
)

const child = 'd0000000-0000-4000-8000-0000000000dd'
const roomId = 'a0000000-0000-4000-8000-0000000000aa'

function adult(): SessionUser {
  return {
    id: randomUUID(),
    email: '',
    firstName: 'Marta',
    lastName: 'Souza',
    role: 'customer',
    status: 'active',
    sessionExpiresAt: new Date(Date.now() + 600_000).toISOString(),
    regularSessionId: randomUUID(),
  }
}

/** A criança na sessão de estudante (perfil da família). */
function learner(): SessionUser {
  return {
    ...adult(),
    regularSessionId: undefined,
    activeProfile: { accountId: randomUUID() },
    kids: {
      kind: 'student',
      sessionId: randomUUID(),
      deviceId: randomUUID(),
      grantId: randomUUID(),
    },
  }
}

/** Suporte (leitura e escrita), o crachá da escola e a sessão sem o SID regular. */
function notParents(): SessionUser[] {
  const base = adult()
  const { regularSessionId: _sid, ...withoutSid } = base
  return [
    { ...base, regularSessionId: undefined, act: { sub: randomUUID(), mode: 'readonly' } },
    { ...base, regularSessionId: undefined, act: { sub: randomUUID(), mode: 'write' } },
    {
      ...base,
      regularSessionId: undefined,
      kids: {
        kind: 'school',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        institutionId: randomUUID(),
        badgeId: randomUUID(),
      },
    },
    withoutSid,
  ]
}

function setup(session: SessionUser | null = adult()) {
  const calls: { path: string; opts: CallOpts }[] = []
  const routes = createMultiplayerGuardianRoomsRoutes({
    session: { getSession: async () => session },
    gateway: {
      gatewayFetch: async (path: string, opts: CallOpts): Promise<GatewayResponse<unknown>> => {
        calls.push({ path, opts })
        return { status: 200, body: { ok: true } }
      },
    },
  })
  return { routes, calls, session }
}

const read = () => new Request('https://familia.test/api/multiplayer/responsavel/criancas/x/salas')
const write = (session: SessionUser | null, sid = session?.regularSessionId) =>
  new Request('https://familia.test/api/multiplayer/responsavel/criancas/x/salas/y/encerrar', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(sid ? { 'x-sz-session': sid } : {}) },
    body: JSON.stringify({ accountId: randomUUID() }),
  })
const childCtx = (id = child) => ({ params: Promise.resolve({ id }) })
const roomCtx = (id = child, room = roomId) => ({ params: Promise.resolve({ id, roomId: room }) })

describe('BFF das salas de jogo da criança (MP-47)', () => {
  test('ler, encerrar e tirar seguem para a borda pela sessão adulta própria, sem corpo', async () => {
    const s = setup()
    expect((await s.routes.rooms.GET(read(), childCtx())).status).toBe(200)
    expect((await s.routes.close.POST(write(s.session), roomCtx())).status).toBe(200)
    expect((await s.routes.remove.POST(write(s.session), roomCtx())).status).toBe(200)
    expect(s.calls.map((call) => [call.opts.method, call.path, call.opts.body])).toEqual([
      ['GET', `/multiplayer/v1/guardian/children/${child}/rooms`, undefined],
      ['POST', `/multiplayer/v1/guardian/children/${child}/rooms/${roomId}/close`, {}],
      ['POST', `/multiplayer/v1/guardian/children/${child}/rooms/${roomId}/remove`, {}],
    ])
  })

  test('id inválido e documento de outra sessão não chegam à borda', async () => {
    const s = setup()
    expect((await s.routes.rooms.GET(read(), childCtx('x'))).status).toBe(400)
    expect((await s.routes.close.POST(write(s.session), roomCtx(child, 'x'))).status).toBe(400)
    expect((await s.routes.close.POST(write(s.session, randomUUID()), roomCtx())).status).toBe(409)
    expect((await s.routes.remove.POST(write(s.session, ''), roomCtx())).status).toBe(409)
    expect(s.calls).toEqual([])
  })

  test('a criança, o suporte, o crachá e a sessão sem o SID regular não alcançam', async () => {
    for (const session of [learner(), ...notParents()]) {
      const s = setup(session)
      expect((await s.routes.rooms.GET(read(), childCtx())).status).toBe(403)
      expect((await s.routes.close.POST(write(session), roomCtx())).status).toBe(403)
      expect((await s.routes.remove.POST(write(session), roomCtx())).status).toBe(403)
      expect(s.calls).toEqual([])
    }
    const anonymous = setup(null)
    expect((await anonymous.routes.rooms.GET(read(), childCtx())).status).toBe(401)
    expect(anonymous.calls).toEqual([])
  })
})
