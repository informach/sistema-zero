import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { optInKidsJourneyDatabase } from './kids-journey-database'
import { openOwnedKidsJourneyTestDatabase } from './owned-kids-journey-database'

const target = optInKidsJourneyDatabase('PINTA_RECOVERY_HELP_TEST_DATABASE_URL')
const path = '/members/internal/teacher-threads/pinta-recovery-help'
const token = 'local-pinta-recovery-help-token'
const gateway = { 'x-internal-token': token, 'x-consumer-id': 'member-shell' }
const report = (drawings = 1) => ({
  kind: 'retained-recovery',
  profile: 'perfil-local',
  requestedAt: new Date().toISOString(),
  operations: [
    {
      opId: randomUUID(),
      drawings: Array.from({ length: drawings }, (_, i) => ({
        id: `d-${i}`,
        name: `Desenho ${i}`,
      })),
    },
  ],
})

/** Positive Study/nonce/native SQL workflow: auth/tests/proposta/p1-02-help-native.test.ts. */
describe.skipIf(!target)('Ajuda do Pinta: S2S aposentado na composição real do Members', () => {
  let db: Awaited<ReturnType<typeof openOwnedKidsJourneyTestDatabase>>
  let port = 0
  let stop: (() => Promise<void>) | null = null
  beforeAll(async () => {
    db = await openOwnedKidsJourneyTestDatabase(target!)
    const socket = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(null) })
    port = socket.port!
    await socket.stop(true)
    const app = await createApplication(
      loadEnv({
        NODE_ENV: 'test',
        DATABASE_URL: db.url,
        HOST: '127.0.0.1',
        PORT: String(port),
        GATEWAY_HMAC_SECRET: 'local-verified-upstream-fixture',
        INTERNAL_API_TOKEN: token,
      }),
    )
    await app.start()
    stop = () => app.stop()
  }, 60_000)
  afterAll(async () => {
    await stop?.()
    await db?.close()
  })

  const send = (body: unknown, headers: Record<string, string> = gateway) =>
    fetch(`http://127.0.0.1:${port}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })

  async function assertNoConversations() {
    const [row] = await db.sql`select
      (select count(*)::int from members.teacher_threads) as legacy_threads,
      (select count(*)::int from members.teacher_messages) as legacy_messages,
      (select count(*)::int from members.learning_conversations) as native_threads,
      (select count(*)::int from members.learning_conversation_messages) as native_messages`
    expect(row).toEqual({
      legacy_threads: 0,
      legacy_messages: 0,
      native_threads: 0,
      native_messages: 0,
    })
  }

  test('assunto histórico continua válido, mas S2S antigo não adota UUID/conta nem cria conversa', async () => {
    expect((await fetch(`http://127.0.0.1:${port}/health`)).status).toBe(200)
    const labels =
      await db.sql`select enumlabel from pg_enum where enumtypid='members.teacher_thread_context'::regtype and enumlabel='pinta_recovery'`
    expect(labels.map((row) => row.enumlabel)).toEqual(['pinta_recovery'])
    const actor = { userId: randomUUID(), accountId: randomUUID(), audience: 'kids' }
    const first = await send({ ...actor, payload: report() })
    expect(first.status).toBe(404)
    const second = await send({ ...actor, payload: report(2) })
    expect(second.status).toBe(404)
    await assertNoConversations()
  })

  test('recusas não gravam nada no banco', async () => {
    const actor = { userId: randomUUID(), accountId: randomUUID(), audience: 'kids' }
    const refused = [
      await send({ ...actor, payload: report() }, { 'x-consumer-id': 'member-shell' }),
      await send(
        { ...actor, payload: report() },
        { 'x-internal-token': token, 'x-consumer-id': 'hub' },
      ),
      await send({ ...actor, audience: 'adult', payload: report() }),
      await send({ ...actor, payload: report(41) }),
    ]
    // No credential, consumer or payload resurrects the removed route. Current refusals have
    // separate real Auth+Study coverage in the positive probe, rather than fabricated authority.
    expect(refused.map((r) => r.status)).toEqual([404, 404, 404, 404])
    await assertNoConversations()
  })
})
