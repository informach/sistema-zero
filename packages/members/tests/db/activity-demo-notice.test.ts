import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ActivityDemoNoticeRecipientSchema } from '@sistemazero/core/activity-demo-notice'
import { GuardianActivityDemoSchema } from '@sistemazero/core/activity-guidance'
import { and, eq, sql } from 'drizzle-orm'
import { seedActivityDemoRetention } from '../../../messaging/scripts/seed-activity-demo-retention'
import { EmailSender } from '../../../messaging/src/domain/sender/email-sender.aggregate'
import { buildApp } from '../../../messaging/tests/helpers'
import { ActivityDemoNoticeService } from '../../src/application/activity-guidance/activity-demo-notice.service'
import { DemoNoticeWindow } from '../../src/domain/activity-demos/notice'
import type { DemoNoticeRecipientSource } from '../../src/domain/ports/activity-demo-notice.port'
import { createActivityDemoNoticeHttpGateway } from '../../src/infrastructure/gateways/activity-demo-notice-http.gateway'
import {
  demoNoticeId,
  demoRetentionEnd,
} from '../../src/infrastructure/persistence/drizzle/activity-demo-continuity'
import { DrizzleActivityDemoNoticeRepository } from '../../src/infrastructure/persistence/drizzle/activity-demo-notice.repository'
import { DrizzleActivityDemoPrivateRepository } from '../../src/infrastructure/persistence/drizzle/activity-demo-private.repository'
import {
  accessGrants,
  accessWorkStarts,
  activityAttemptOperations,
  activityGuardianDemos,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Real Members PG and Messaging HTTP/domain+queue in memory. Auth/provider event are labeled fixtures; no external mail/R2. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'adult demo retention notice acceptance versus delivery',
  () => {
    let h: ActivityPlayerHarness
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)
    async function fixture(financial = false) {
      const published = await h.authoring.publishedLibrary(),
        kid = h.child(),
        owner = h.parentOf(kid)
      const end = h.now().getTime() + 86_400_000
      if (financial) await h.grantFamilyLibrary(kid, new Date(end).toISOString())
      else await h.grantLibrary(published.library.id, kid.profileId, 1)
      const opened = await h.call(
        h.parentHeaders(owner),
        'POST',
        `/members/parents/children/${kid.profileId}/activity-demos`,
        { operationId: randomUUID(), revisionId: published.activity.revision.id },
      )
      expect(opened.status).toBe(200)
      const demo = GuardianActivityDemoSchema.parse(opened.body)
      h.setNow(new Date(demoRetentionEnd(end, 11)))
      const msgClock = new Date(h.now()),
        messaging = buildApp({ now: msgClock, internalToken: 'qa-demo-messaging' })
      await seedActivityDemoRetention(messaging.templates, { apply: true, now: h.now() })
      await messaging.senders.create(
        EmailSender.create({
          id: randomUUID(),
          fromEmail: 'qa@example.test',
          fromName: 'QA',
          status: 'VERIFIED',
          isDefault: true,
          now: h.now(),
        }),
      )
      let loseAck = false,
        sendCalls = 0
      const http = createActivityDemoNoticeHttpGateway({
        gatewayUrl: 'https://gateway.fixture',
        hmacSecret: 'qa-members-key',
        clock: h.now,
        fetchImpl: async (input, init) => {
          const path = new URL(String(input)).pathname
          msgClock.setTime(h.now().getTime())
          const headers = new Headers(init?.headers)
          headers.set('x-internal-token', 'qa-demo-messaging')
          const response = await messaging.app.handle(
            new Request(String(input), { ...init, headers }),
          )
          if (path === '/messaging/send') {
            sendCalls++
            if (loseAck) {
              loseAck = false
              throw new Error('QA_ACK_LOST_AFTER_ACCEPT')
            }
          }
          return response
        },
      })
      const state: { beforeRecipient?: () => Promise<void> } = {}
      const recipient: DemoNoticeRecipientSource = {
        async read(request, window) {
          await state.beforeRecipient?.()
          const proof = ActivityDemoNoticeRecipientSchema.parse({
            state: 'resolved',
            request,
            accountCreatedAt: '2025-01-01T00:00:00.000001Z',
            userVersion: 1,
            recipient: { name: ' QA Owner ', email: `OWNER-${owner.userId}@EXAMPLE.TEST` },
            checkedAt: h.now().toISOString(),
            validUntil: new Date(h.now().getTime() + 2000).toISOString(),
          })
          if (proof.state === 'resolved') window.narrow(proof.checkedAt, proof.validUntil)
          return proof
        },
      }
      const repository = new DrizzleActivityDemoNoticeRepository(h.db, h.now, h.demoDependency)
      const privateObjects = new DrizzleActivityDemoPrivateRepository(h.db, h.now, h.demoDependency)
      const service = new ActivityDemoNoticeService({
        repository,
        recipient,
        messaging: http.messaging,
        clock: h.now,
        appUrl: 'https://familia.fixture',
        retireEligibleDemo: (id) => privateObjects.retireEligibleDemo(id),
      })
      return {
        published,
        kid,
        owner,
        demo,
        end,
        messaging,
        state,
        service,
        privateObjects,
        loseAck: () => {
          loseAck = true
        },
        sendCalls: () => sendCalls,
        facts: () => repository.inspect(demo.demoId, new DemoNoticeWindow(h.now)),
      }
    }
    test('ACK loss recovers one immutable message; QUEUED/SENT cannot release GC, delivery adds 30 days', async () => {
      const f = await fixture()
      // Real backlog: the first notice is only accepted AFTER the twelve-month minimum.
      h.setNow(new Date(Date.parse(demoRetentionEnd(f.end)) + 3 * 86_400_000))
      f.loseAck()
      expect((await f.service.runCycle()).deferred).toBe(1)
      expect(f.messaging.messages.store.size).toBe(1)
      expect((await f.facts())?.noticeState).toBe('not_notified')
      expect((await f.service.runCycle()).accepted).toBe(1)
      expect(f.sendCalls()).toBe(1)
      const queued = [...f.messaging.messages.store.values()][0]
      if (!queued) throw new Error('Missing actual queued message')
      queued.startSending()
      queued.markSent({ providerMessageId: 'qa-demo-provider-event', sentAt: h.now() })
      await f.messaging.messages.update(queued)
      await f.service.runCycle()
      expect((await f.facts())?.noticeState).toBe('not_notified')
      // Declared provider delivery event fixture, applied to the real Message aggregate.
      queued.markDelivered(h.now())
      await f.messaging.messages.update(queued)
      expect((await f.service.runCycle()).delivered).toBe(1)
      const facts = await f.facts()
      expect(facts).toMatchObject({ state: 'ended', noticeState: 'notified' })
      expect(facts?.cleanupNotBefore).toBe(
        new Date(
          Math.max(Date.parse(demoRetentionEnd(f.end)), h.now().getTime() + 30 * 86_400_000),
        ).toISOString(),
      )
      expect(Date.parse(facts?.cleanupNotBefore ?? '')).toBeGreaterThan(
        Date.parse(demoRetentionEnd(f.end)),
      )
      const retained = await h.db
        .select()
        .from(activityGuardianDemos)
        .where(eq(activityGuardianDemos.id, f.demo.demoId))
      expect(retained).toHaveLength(1)
      const native = await h.db
        .select()
        .from(activityAttemptOperations)
        .where(
          and(
            eq(activityAttemptOperations.actorId, f.owner.userId),
            eq(
              activityAttemptOperations.operationId,
              demoNoticeId({
                accountId: f.owner.userId,
                demoId: f.demo.demoId,
                lastCoverageEnd: new Date(f.end).toISOString(),
              }),
            ),
          ),
        )
      expect(native).toHaveLength(1)
      expect(
        f.messaging.messages.events.filter((event) => event.eventName === 'message.queued'),
      ).toHaveLength(1)
      if (!facts?.cleanupNotBefore) throw new Error('Missing qualified cleanup deadline')
      h.setNow(new Date(Date.parse(facts.cleanupNotBefore) - 1))
      await f.service.runCycle()
      expect(
        await h.db
          .select()
          .from(activityGuardianDemos)
          .where(eq(activityGuardianDemos.id, f.demo.demoId)),
      ).toHaveLength(1)
      h.setNow(new Date(facts.cleanupNotBefore))
      await f.service.runCycle()
      expect(
        await h.db
          .select()
          .from(activityGuardianDemos)
          .where(eq(activityGuardianDemos.id, f.demo.demoId)),
      ).toHaveLength(0)
      expect(
        await h.db
          .select()
          .from(accessWorkStarts)
          .where(
            sql`${accessWorkStarts.work}->>'kind'='activity_demo' and ${accessWorkStarts.work}->>'demoId'=${f.demo.demoId}`,
          ),
      ).toHaveLength(0)
      expect(
        await h.db
          .select()
          .from(accessGrants)
          .where(
            sql`${accessGrants.resource}->>'kind'='activity_demo' and ${accessGrants.resource}->>'demoId'=${f.demo.demoId}`,
          ),
      ).toHaveLength(0)
      expect(
        await h.db
          .select()
          .from(activityAttemptOperations)
          .where(
            and(
              eq(activityAttemptOperations.actorId, f.owner.userId),
              eq(activityAttemptOperations.kind, 'demo.retention_notice'),
            ),
          ),
      ).toHaveLength(0)
    }, 20_000)
    test('a newly funded source between recipient read and preparation prevents stale notice and GC', async () => {
      const f = await fixture()
      f.state.beforeRecipient = async () => {
        delete f.state.beforeRecipient
        await h.grantLibrary(f.published.library.id, f.kid.profileId, 30)
      }
      expect((await f.service.runCycle()).deferred).toBeGreaterThanOrEqual(1)
      expect(f.messaging.messages.store.size).toBe(0)
      expect((await f.facts())?.state).toBe('active')
      expect(
        await h.db
          .select()
          .from(activityGuardianDemos)
          .where(eq(activityGuardianDemos.id, f.demo.demoId)),
      ).toHaveLength(1)
    }, 15_000)
    test('financial demo GC defers unknown facts and rejects an obsolete notice after a birth correction', async () => {
      const f = await fixture(true)
      await f.service.runCycle()
      const queued = [...f.messaging.messages.store.values()][0]
      if (!queued) throw new Error('Missing actual financial demo notice')
      queued.startSending()
      queued.markSent({ providerMessageId: 'qa-financial-demo-provider-event', sentAt: h.now() })
      queued.markDelivered(h.now())
      await f.messaging.messages.update(queued)
      await f.service.runCycle()
      const facts = await f.facts()
      if (!facts?.cleanupNotBefore) throw new Error('Missing actual financial cleanup deadline')
      h.setNow(new Date(facts.cleanupNotBefore))
      h.state.authDown = true
      try {
        expect(await f.privateObjects.retireEligibleDemo(f.demo.demoId)).toBe(false)
      } finally {
        h.state.authDown = false
      }
      const started = f.end - 86_400_000
      h.state.familyDependency.set(f.kid.profileId, {
        profileAgeVersion: 2,
        dependentUntil: new Date(started + 800 * 86_400_000).toISOString(),
      })
      expect(await f.privateObjects.retireEligibleDemo(f.demo.demoId)).toBe(false)
      expect(await f.facts()).toMatchObject({ state: 'ended', noticeState: 'not_notified' })
      expect(
        await h.db
          .select()
          .from(activityGuardianDemos)
          .where(eq(activityGuardianDemos.id, f.demo.demoId)),
      ).toHaveLength(1)
    }, 20_000)
  },
)
