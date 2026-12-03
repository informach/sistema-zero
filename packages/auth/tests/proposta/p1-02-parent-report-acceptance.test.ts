/** Real TCP/Auth/Members/API Gateway/Messaging/SQL. Lost ACK is deliberate; no SMTP worker/provider. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { canonicalJson } from '@sistemazero/core/creations'
import { createLogger } from '@sistemazero/core/logging'
import { PARENT_REPORT_ACCEPT_PATH } from '@sistemazero/core/parent-report-delivery/acceptance'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import {
  createApplication as createGateway,
  type Application as GatewayApplication,
} from '../../../api-gateway/src/composition-root'
import { loadEnv as gatewayEnv } from '../../../api-gateway/src/infrastructure/config/env'
import {
  PARENT_REPORT_SOURCE_ROUTE_ID,
  parentReportGatewayRoutes,
} from '../../../api-gateway/src/infrastructure/config/parent-report-routes'
import { ParentReportSnapshotReader } from '../../../members/src/application/parent-report/parent-report-snapshot.reader'
import { SendCurrentParentReportsService } from '../../../members/src/application/parent-report/send-current-parent-reports.service'
import { localDateSaoPaulo } from '../../../members/src/domain/gamification/gamification'
import { createParentReportAcceptanceHttpGateway } from '../../../members/src/infrastructure/gateways/parent-report-acceptance-http.gateway'
import { createParentReportDeliveryHttpGateway } from '../../../members/src/infrastructure/gateways/parent-report-delivery-http.gateway'
import { createParentReportGamesGateway } from '../../../members/src/infrastructure/gateways/parent-report-games.gateway'
import { DrizzleParentReportFactsReader } from '../../../members/src/infrastructure/persistence/drizzle/parent-report-facts.reader'
import { schema as membersSchema } from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { createNativeParentReportProbe } from '../../../messaging/tests/support/native-parent-report-probe'
import { familyAccounts, users } from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'
import { reserveServicePort } from './support/service-port-reservation'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 relatório — aceite integrado e recuperação de ACK', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('guarda atual B após A removido: primeiro aceite único, ACK perdido recuperado e ciclo repetido não reenvia', async () => {
    if (!stack || !configured) throw new Error('Stack ausente.')
    const s = stack,
      clock = () => new Date(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress'])
    // A real published Hub record, explicitly bound to this admitted generation (not its creator).
    const [profile] = await s.sql<
      { created_at: string }[]
    >`select to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as created_at from auth.profiles where id=${profileId}::uuid`
    if (!profile) throw new Error('Admitted generation missing')
    const spaceId = crypto.randomUUID(),
      channelId = crypto.randomUUID(),
      threadId = crypto.randomUUID(),
      subject = {
        subjectKind: 'learner_profile',
        subjectId: profileId,
        creatorAccountSnapshotId: home.principalId,
        subjectCreatedAt: profile.created_at,
      }
    await s.hubSql`insert into hub.spaces(id,slug,name,audience,access_config,created_at,updated_at) values(${spaceId}::uuid,${spaceId},'Mural de teste','kids',${JSON.stringify({ visibility: 'public', courses: [], roles: [] })}::jsonb,clock_timestamp(),clock_timestamp())`
    await s.hubSql`insert into hub.channels(id,space_id,slug,name,created_at,updated_at) values(${channelId}::uuid,${spaceId}::uuid,${channelId},'Jogos',clock_timestamp(),clock_timestamp())`
    await s.hubSql`insert into hub.threads(id,channel_id,author_id,author_account_id,title,slug,body,is_showcase,status,created_at,last_activity_at) values(${threadId}::uuid,${channelId}::uuid,${profileId}::uuid,${home.principalId}::uuid,'Meu primeiro jogo',${threadId},'Projeto sintético',true,'visible',clock_timestamp(),clock_timestamp())`
    await s.hubSql`insert into hub.general_content_subjects(target_kind,target_id,subject_kind,subject_id,creator_account_snapshot_id,subject_created_at,subject_hash,accepted_at) values('thread',${threadId}::uuid,'learner_profile',${profileId}::uuid,${home.principalId}::uuid,${profile.created_at},${sha256Hex(canonicalJson(subject))},clock_timestamp())`
    await s.db
      .update(familyAccounts)
      .set({
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
        updatedAt: clock(),
      })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    let edge: GatewayApplication | undefined,
      messagingServer: ReturnType<typeof Bun.serve> | undefined,
      messaging: Awaited<ReturnType<typeof createNativeParentReportProbe>> | undefined
    const gatewayReservation = await reserveServicePort(),
      gatewayUrl = `http://127.0.0.1:${gatewayReservation.port}`,
      membersSecret = `members-${crypto.randomUUID()}`,
      messagingSecret = `messaging-${crypto.randomUUID()}`,
      messagingToken = `internal-${crypto.randomUUID()}`
    try {
      messaging = await createNativeParentReportProbe({
        databaseUrl: configured,
        gatewayUrl,
        hmacSecret: messagingSecret,
        internalToken: messagingToken,
      })
      const messagingApp = messaging
      messagingServer = Bun.serve({
        hostname: '127.0.0.1',
        port: 0,
        fetch: (request) => messagingApp.handle(request),
      })
      edge = await createGateway(
        gatewayEnv({
          NODE_ENV: 'test',
          LOG_LEVEL: 'error',
          STATE_BACKEND: 'memory',
          SHUTDOWN_DRAIN_MS: '0',
          PORT: String(gatewayReservation.port),
        }),
        {
          rawConfig: {
            consumers: [
              { id: 'members', hmacSecret: membersSecret },
              {
                id: 'messaging',
                hmacSecret: messagingSecret,
                allowedRouteIds: [PARENT_REPORT_SOURCE_ROUTE_ID],
              },
            ],
            services: {
              members: {
                name: 'members',
                upstreamGroups: { default: [{ url: s.members.url }] },
                retry: { maxRetries: 0 },
              },
              messaging: {
                name: 'messaging',
                upstreamGroups: { default: [{ url: messagingServer.url.origin }] },
                retry: { maxRetries: 0 },
              },
            },
            routes: parentReportGatewayRoutes({
              members: [
                {
                  type: 'header-inject',
                  options: { headers: { 'x-internal-token': s.testServiceTokens.members } },
                },
              ],
              messaging: [
                {
                  type: 'header-inject',
                  options: { headers: { 'x-internal-token': messagingToken } },
                },
              ],
            }),
          },
        },
      )
      await gatewayReservation.release()
      await edge.start()
      let lost = false
      const traffic: { path: string; status: number; code?: string }[] = []
      const observe = async (url: URL | string, init?: RequestInit) => {
        const response = await fetch(url, init)
        traffic.push({ path: new URL(url).pathname, status: response.status })
        return response
      }
      const acceptance = createParentReportAcceptanceHttpGateway({
          gatewayUrl,
          hmacSecret: membersSecret,
          clock,
          async fetchImpl(url, init) {
            const response = await observe(url, init)
            if (!lost && url.pathname === PARENT_REPORT_ACCEPT_PATH && response.status === 202) {
              await response.arrayBuffer()
              lost = true
              throw new Error('Injected lost ACK after actual accepted response.')
            }
            return response
          },
        }),
        sender = new SendCurrentParentReportsService({
          authority: createParentReportDeliveryHttpGateway({
            baseUrl: s.authUrl,
            internalToken: s.testServiceTokens.auth,
            clock,
            fetchImpl: observe,
          }),
          facts: new ParentReportSnapshotReader(
            new DrizzleParentReportFactsReader(drizzle(s.membersSql, { schema: membersSchema })),
            createParentReportGamesGateway({
              hubUrl: s.hub.url,
              hmacSecret: s.testServiceTokens.parentReportHmac,
              clock,
            }),
          ),
          acceptance,
          clock,
          logger: createLogger({ level: 'error' }),
          // Test schedule permits this current civil day; production's Friday17 setting is unchanged.
          options: {
            dow: new Date(`${localDateSaoPaulo(clock())}T00:00:00Z`).getUTCDay(),
            hour: 0,
            batchLimit: 1,
            kidsUrl: 'https://kids.p102.invalid',
          },
        })
      const outcome = await sender.runCycle()
      expect({ outcome, traffic }).toMatchObject({
        outcome: {
          accepted: 0,
          recovered: 1,
          skipped: 0,
          pending: 0,
          failed: 0,
        },
      })
      expect(lost).toBe(true)
      const first = await messaging.inventory()
      expect(first).toHaveLength(1)
      expect(first[0]).toMatchObject({
        recipient_email: `${guest.guestId}@example.test`,
        status: 'QUEUED',
        qualified: true,
        events: 1,
      })
      const [stored] = await messaging.messageContent()
      expect(stored?.variables.resumo).toContain('Publicou o jogo "Meu primeiro jogo"')
      expect(stored?.variables.resumo).not.toContain('jogos desta semana não estão disponíveis')
      expect(await sender.runCycle()).toEqual({
        accepted: 0,
        recovered: 0,
        skipped: 1,
        pending: 0,
        failed: 0,
      })
      expect(await messaging.inventory()).toEqual(first)
    } finally {
      await edge?.stop()
      await gatewayReservation.release()
      await messagingServer?.stop(true)
      await messaging?.close()
    }
  }, 60_000)
})
