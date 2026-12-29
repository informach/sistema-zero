import { randomBytes } from 'node:crypto'
import { createServer } from 'node:net'
import { BunWebSockets } from '@colyseus/bun-websockets'
import { type AuthContext, type Client, matchMaker, Room, Server } from '@colyseus/core'
import { RedisDriver } from '@colyseus/redis-driver'
import { RedisPresence } from '@colyseus/redis-presence'
import { schema, t } from '@colyseus/schema'
import { createTransportClient } from '@sistemazero/multiplayer-client/transport'
import { z } from 'zod'
import { createQualificationRedis } from './redis'

export interface QualificationCheck {
  name: string
  passed: boolean
  details: string
}

const QualificationState = schema(
  { score: t.number().default(0), reconnections: t.number().default(0) },
  'QualificationState',
)
type QualificationState = InstanceType<typeof QualificationState>

async function availablePort(): Promise<number> {
  const listener = createServer()
  await new Promise<void>((resolve, reject) => {
    listener.once('error', reject)
    listener.listen(0, '127.0.0.1', () => resolve())
  })
  const address = listener.address()
  await new Promise<void>((resolve, reject) =>
    listener.close((error) => (error ? reject(error) : resolve())),
  )
  if (!address || typeof address === 'string')
    throw new Error('Não foi possível reservar porta de teste.')
  return address.port
}

function requireCondition(value: boolean, message: string): asserts value {
  if (!value) throw new Error(message)
}

export async function qualifyNetwork(): Promise<QualificationCheck[]> {
  const redis = await createQualificationRedis()
  const checks: QualificationCheck[] = []
  const presence = new RedisPresence(redis.url)
  const driver = new RedisDriver(redis.url)
  const nonce = randomBytes(24).toString('hex')
  let authCalls = 0
  let disposed = false
  class QualificationRoom extends Room<{ state: QualificationState }> {
    override state = new QualificationState()
    override maxClients = 4
    override onCreate() {
      this.setPatchRate(15)
      this.onMessage('increment', z.number().int().min(1).max(5), (_client, value) => {
        this.state.score += value
        return this.state.score
      })
    }
    override onAuth(_client: Client, _options: unknown, context: AuthContext) {
      authCalls++
      return context.token === nonce
    }
    override async onDrop(client: Client) {
      await this.allowReconnection(client, 5)
    }
    override onReconnect() {
      this.state.reconnections++
    }
    override onDispose() {
      disposed = true
    }
  }
  const transport = new BunWebSockets({
    maxPayloadLength: 4 * 1024,
    beforeUpgrade: (_request, context) =>
      context.token === nonce ? undefined : new Response(null, { status: 401 }),
  })
  const server = new Server({
    transport,
    presence,
    driver,
    greet: false,
    gracefullyShutdown: false,
    auth: false,
  })
  const port = await availablePort()
  const endpoint = `http://127.0.0.1:${port}`
  try {
    await presence.set(redis.namespace, 'owned-test-instance')
    requireCondition(
      (await presence.get(redis.namespace)) === 'owned-test-instance',
      'RedisPresence não preservou valor.',
    )
    checks.push({
      name: 'redis-presence-driver',
      passed: true,
      details: 'Redis exclusivo com presença e driver oficiais.',
    })
    server.define('mp-qualification', QualificationRoom)
    await server.listen(port, '127.0.0.1')
    const client = createTransportClient(endpoint, {
      urlBuilder: (url) => {
        url.searchParams.set('_authToken', nonce)
        return url.href
      },
    })
    const reservation = await matchMaker.create('mp-qualification', {})
    const room = await client.consumeSeatReservation<QualificationState>(
      reservation,
      QualificationState,
    )
    room.reconnection.enabled = false
    const score = await room.request<number, number>('increment', 3, { timeout: 3_000 })
    requireCondition(score === 3, 'Ação não retornou estado autoritativo.')
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Schema não foi distribuído.')), 3_000)
      const received = (state: QualificationState) => {
        if (state.score === 3) {
          room.onStateChange.remove(received)
          clearTimeout(timeout)
          resolve()
        }
      }
      room.onStateChange(received)
      received(room.state)
    })
    checks.push({
      name: 'seat-schema',
      passed: true,
      details: 'Reserva interna consumida pelo SDK e schema atualizado pelo socket.',
    })
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Ping não retornou.')), 3_000)
      room.ping((latency) => {
        clearTimeout(timeout)
        if (Number.isFinite(latency) && latency >= 0) resolve()
        else reject(new Error('Ping inválido.'))
      })
    })
    const sessionId = room.sessionId
    const token = room.reconnectionToken
    await room.leave(false)
    const reconnected = await client.reconnect<QualificationState>(token, QualificationState)
    reconnected.reconnection.enabled = false
    requireCondition(reconnected.sessionId === sessionId, 'Reconexão criou outra identidade.')
    const nextScore = await reconnected.request<number, number>('increment', 2, { timeout: 3_000 })
    requireCondition(
      nextScore === 5 && authCalls > 0,
      'Reconexão perdeu estado ou ignorou autenticação.',
    )
    await reconnected.leave()
    checks.push({
      name: 'seat-reconnect-close',
      passed: true,
      details: 'Ping, queda não consentida, reconexão com mesma identidade e saída consentida.',
    })
    const deniedReservation = await matchMaker.create('mp-qualification', {})
    const deniedUrl = new URL(
      `/${deniedReservation.processId}/${deniedReservation.roomId}`,
      endpoint,
    )
    deniedUrl.searchParams.set('sessionId', deniedReservation.sessionId)
    const deniedResponse = await fetch(deniedUrl, {
      headers: {
        Upgrade: 'websocket',
        Connection: 'Upgrade',
        'Sec-WebSocket-Version': '13',
        'Sec-WebSocket-Key': randomBytes(16).toString('base64'),
      },
      signal: AbortSignal.timeout(3_000),
    })
    requireCondition(
      deniedResponse.status === 401,
      'Socket sem credencial não recebeu a recusa esperada.',
    )
    checks.push({
      name: 'auth-required',
      passed: true,
      details: 'Upgrade sem credencial recusado pela API pública beforeUpgrade.',
    })
    await server.gracefullyShutdown(false)
    requireCondition(disposed, 'O descarte de sala não foi chamado.')
    let listening = false
    try {
      await fetch(endpoint, { signal: AbortSignal.timeout(500) })
      listening = true
    } catch {
      /* Conexão recusada é a prova esperada após shutdown. */
    }
    requireCondition(!listening, 'Servidor continuou aceitando conexões após shutdown.')
    checks.push({ name: 'shutdown', passed: true, details: 'Sala descartada e porta encerrada.' })
  } finally {
    await server.gracefullyShutdown(false)
    await redis.dispose()
  }
  return checks
}
