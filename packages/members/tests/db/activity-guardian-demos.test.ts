import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { AttemptProjectSourceSchema } from '@sistemazero/core/activity-attempts'
import { DemoPrivatePermitSchema } from '@sistemazero/core/activity-demo-private'
import { GuardianActivityDemoSchema } from '@sistemazero/core/activity-guidance'
import { eq, or } from 'drizzle-orm'
import { DemoPrivatePendingError } from '../../src/domain/activity-demos/private-errors'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import {
  activityAttempts,
  activityGuardianDemoRevisions,
  activityGuardianDemos,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
  type Parent,
} from '../support/activity-player-harness'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl } from './access-rights-database'

const sha = (text: string) => createHash('sha256').update(text).digest('hex')

/**
 * "Experimentar como adulto" (proposta Família, Etapa 3) no PostgreSQL real com as migrations
 * oficiais (0255 incluída): autoria da P1-10, cobertura da P1-03 e rotas HTTP reais. A
 * demonstração é do adulto: nunca cria tentativa, evidência nem conclusão da criança. Dublê
 * rotulado: o Auth (guarda e sessão), como no harness da P1-11.
 */
describe.skipIf(!accessRightsDatabaseUrl)(
  'bibliotecas no Família: experimentar como adulto',
  () => {
    let h: ActivityPlayerHarness
    let published: Awaited<ReturnType<ActivityPlayerHarness['authoring']['publishedLibrary']>>
    let homeVariant: string
    let professionalVariant: string
    const removal: { accountId?: string; error?: unknown } = {}

    async function purge(accountId: string) {
      const operationId = randomUUID(),
        at = h.now().getTime()
      // The current removal repository is real; its private Auth purpose is a declared fixture.
      return new DrizzleAdultRemovalPeerRepository(h.db, h.now).purge(
        {
          purpose: 'adult_removal_peer_v2',
          namespace: 'members',
          operationId,
          target: { kind: 'adult_account', accountId },
          expectedPurposeHash: 'a'.repeat(64),
        },
        {
          request: {
            purpose: 'adult_removal_purpose_v2',
            operationId,
            target: { kind: 'adult_account', accountId },
          },
          purposeHash: 'a'.repeat(64),
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 2000).toISOString(),
          assertCurrent: () => at,
        },
      )
    }

    beforeAll(async () => {
      h = await openActivityPlayerHarness({
        async beforeCoverageReturn() {
          const accountId = removal.accountId
          delete removal.accountId
          if (accountId) {
            try {
              await purge(accountId)
            } catch (error) {
              // SQL removal and its terminal fence committed; R2 retirement is pending by design.
              if (error instanceof DemoPrivatePendingError) return
              removal.error = error
              throw error
            }
          }
        },
      })
      await activateEmptyConversationSourceFixture(h.db, h.now)
      published = await h.authoring.publishedLibrary()
      const variants = published.activity.publication.variants
      const home = variants.find((variant) => variant.audience === 'home')
      const professional = variants.find((variant) => variant.audience === 'professional')
      if (!home || !professional) throw new Error('fixture sem variantes')
      homeVariant = home.id
      professionalVariant = professional.id
    }, 120_000)

    afterAll(async () => {
      await h?.close()
    }, 30_000)

    const revisionId = () => published.activity.revision.id
    const demoPath = (kid: Child, rest = '') =>
      `/members/parents/children/${kid.profileId}/activity-demos${rest}`

    async function family(granted = true) {
      const kid = h.child()
      const parent = h.parentOf(kid)
      if (granted) await h.grantLibrary(published.library.id, kid.profileId)
      return { kid, parent }
    }

    const open = (parent: Parent, kid: Child, body: Record<string, unknown>) =>
      h.call(h.parentHeaders(parent), 'POST', demoPath(kid), body)

    test('remoção adulta após a prova de cobertura não deixa a demonstração renascer', async () => {
      const { kid, parent } = await family()
      // The real purge commits after the real coverage read, while the declared Auth fixture's
      // original short proof remains valid. A new HTTP qualification must not bypass the fence.
      removal.accountId = parent.userId
      const response = await open(parent, kid, {
        operationId: randomUUID(),
        revisionId: revisionId(),
      })
      if (removal.error) throw removal.error
      expect(response.status).toBe(403)
      expect(
        await h.db
          .select()
          .from(activityGuardianDemos)
          .where(eq(activityGuardianDemos.accountId, parent.userId)),
      ).toHaveLength(0)
      // This is an adult learning fence, not a loss of the child's existing rights.
      const suggestion = await h.call(
        h.parentHeaders(parent),
        'POST',
        `/members/parents/children/${kid.profileId}/activity-suggestions`,
        {
          operationId: randomUUID(),
          revisionId: revisionId(),
        },
      )
      expect(suggestion.status).toBe(200)
    })

    test('projeto não grava depois da remoção, mesmo com posse e cobertura já qualificadas', async () => {
      const { kid, parent } = await family()
      const demo = GuardianActivityDemoSchema.parse(
        (
          await open(parent, kid, {
            operationId: randomUUID(),
            revisionId: revisionId(),
          })
        ).body,
      )
      const step = demo.steps.find((item) => item.kind === 'project')
      if (!step) throw new Error('Missing project step')
      const permit = DemoPrivatePermitSchema.parse(
        (
          await h.call(
            h.parentHeaders(parent),
            'GET',
            demoPath(kid, `/${demo.demoId}/projects/${step.stepId}/key/${sha('{}')}`),
          )
        ).body,
      )
      removal.accountId = parent.userId
      const response = await h.call(
        h.parentHeaders(parent),
        'POST',
        demoPath(kid, `/${demo.demoId}/projects/${step.stepId}`),
        {
          operationId: randomUUID(),
          expectedRevision: 0,
          sha256: sha('{}'),
          bytes: 2,
          permit,
        },
      )
      if (removal.error) throw removal.error
      expect(response.status).toBe(403)
      expect(
        await h.db
          .select()
          .from(activityGuardianDemoRevisions)
          .where(eq(activityGuardianDemoRevisions.demoId, demo.demoId)),
      ).toHaveLength(0)
    })

    test('demonstração espera a trava nativa da conta e revalida a cerca depois dela', async () => {
      const { kid, parent } = await family()
      const sql = h.database.connection.sql
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Missing lock owner')
        await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${parent.userId}`},0))`
        held.resolve(row.pid)
        await release.promise
        await tx`insert into members.account_deletion_fences (account_id,created_at)
          values (${parent.userId},${h.now().toISOString()}::timestamptz)`
      })
      void gate.catch(held.reject)
      const pid = await held.promise
      const pending = open(parent, kid, { operationId: randomUUID(), revisionId: revisionId() })
      try {
        const deadline = performance.now() + 1500
        let blocked = false
        while (performance.now() < deadline) {
          const [row] = await sql<{ blocked: boolean }[]>`select exists(select 1
            from pg_stat_activity where datname=current_database()
            and ${pid}=any(pg_blocking_pids(pid))) as blocked`
          if (row?.blocked) {
            blocked = true
            break
          }
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(blocked).toBe(true)
        release.resolve()
        await gate
        expect((await pending).status).toBe(403)
        expect(
          await h.db
            .select()
            .from(activityGuardianDemos)
            .where(eq(activityGuardianDemos.accountId, parent.userId)),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([gate, pending])
      }
    }, 10000)

    for (const table of ['activity_guardian_demos', 'activity_guardian_demo_revisions'] as const)
      test(`leitura de ${table} respeita timeout SQL do JWT original e finalidade parental`, async () => {
        const { kid, parent } = await family()
        const demo = GuardianActivityDemoSchema.parse(
          (
            await open(parent, kid, {
              operationId: randomUUID(),
              revisionId: revisionId(),
            })
          ).body,
        )
        const sql = h.database.connection.sql
        const held = Promise.withResolvers<void>(),
          release = Promise.withResolvers<void>()
        const gate = sql.begin(async (tx) => {
          await tx.unsafe(`lock table members.${table} in access exclusive mode`)
          held.resolve()
          await release.promise
        })
        void gate.catch(held.reject)
        await held.promise
        const pending = h.call(
          {
            ...h.parentHeaders(parent),
            'x-auth-session-expires-at': new Date(h.now().getTime() + 250).toISOString(),
          },
          'GET',
          demoPath(kid, `/${demo.demoId}`),
        )
        let timer: ReturnType<typeof setTimeout> | undefined
        try {
          const observed = await Promise.race([
            pending.then((response) => ({ kind: 'response' as const, response })),
            new Promise<{ kind: 'still_blocked' }>((resolve) => {
              timer = setTimeout(() => resolve({ kind: 'still_blocked' }), 1500)
            }),
          ])
          expect(observed.kind).toBe('response')
          if (observed.kind !== 'response') throw new Error('Read outlived original SQL budget')
          expect(observed.response.status).toBe(503)
          expect(observed.response.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
          expect(JSON.stringify(observed.response.body)).not.toContain(table)
        } finally {
          clearTimeout(timer)
          release.resolve()
          await Promise.allSettled([gate, pending])
        }
      }, 10000)

    test('abrir: idempotente pela conta e variante, só a versão para casa', async () => {
      const { kid, parent } = await family()
      const first = await open(parent, kid, { operationId: randomUUID(), revisionId: revisionId() })
      expect(first.status).toBe(200)
      const demo = GuardianActivityDemoSchema.parse(first.body)
      expect(demo).toMatchObject({
        revisionId: revisionId(),
        variantId: homeVariant,
        libraryId: published.library.id,
        revisionCurrent: true,
      })
      expect(demo.steps.some((step) => step.kind === 'project')).toBe(true)
      // Outra operação para a mesma revisão e variante devolve a mesma demonstração.
      const again = await open(parent, kid, {
        operationId: randomUUID(),
        revisionId: revisionId(),
        variantId: homeVariant,
      })
      expect(GuardianActivityDemoSchema.parse(again.body).demoId).toBe(demo.demoId)
      const rows = await h.db
        .select()
        .from(activityGuardianDemos)
        .where(eq(activityGuardianDemos.accountId, parent.userId))
      expect(rows).toHaveLength(1)
      const text = JSON.stringify(first.body)
      expect(text).not.toContain('solution')
      expect(text).not.toContain('ruleRef')
      expect(text).not.toContain(professionalVariant)

      const professional = await open(parent, kid, {
        operationId: randomUUID(),
        revisionId: revisionId(),
        variantId: professionalVariant,
      })
      expect(professional.status).toBe(403)
      const unknown = await open(parent, kid, {
        operationId: randomUUID(),
        revisionId: randomUUID(),
      })
      expect(unknown.status).toBe(403)
    })

    test('retoma por revisão sem gravar nem reaproveitar a autorização de outro perfil', async () => {
      const { kid, parent } = await family()
      const path = demoPath(kid, `?resume=${revisionId()}`)
      const read = (url = path) => h.call(h.parentHeaders(parent), 'GET', url)
      expect((await read()).body).toEqual({ demo: null })
      const first = await open(parent, kid, { operationId: randomUUID(), revisionId: revisionId() })
      const options = h.database.connection.sql.options
      const previous = options.debug
      const writes: string[] = []
      try {
        options.debug = (_, statement) => {
          if (/^\s*(insert|update|delete)\b/i.test(statement))
            writes.push(statement.trim().split(' ')[0] ?? '')
        }
        const again = await read()
        expect(again.status).toBe(200)
        expect(again.body).toEqual({ demo: first.body })
        expect((await read(`${path}&variantId=${homeVariant}`)).body).toEqual({ demo: first.body })
        expect((await read(`${path}&variantId=${professionalVariant}`)).body).toEqual({
          demo: null,
        })
        expect((await read(`${path}&limit=1`)).status).toBe(400)
        expect((await read(`${path}&resume=${revisionId()}`)).status).toBe(400)
        expect((await h.call(h.parentHeaders(h.parentOf(h.child())), 'GET', path)).status).toBe(404)
        expect(writes).toEqual([])
      } finally {
        options.debug = previous
      }
    })

    test('duas aberturas simultâneas guardam o mesmo trabalho nos dois recibos', async () => {
      const { kid, parent } = await family()
      const commands = [randomUUID(), randomUUID()].map((operationId) => ({
        operationId,
        revisionId: revisionId(),
        variantId: homeVariant,
      }))
      const results = await Promise.all(commands.map((command) => open(parent, kid, command)))
      const ids = results.map((r) => GuardianActivityDemoSchema.parse(r.body).demoId)
      expect(ids[0]).toBe(ids[1])
      for (const command of commands) {
        const replay = await open(parent, kid, command)
        expect(GuardianActivityDemoSchema.parse(replay.body).demoId).toBe(ids[0]!)
      }
    })

    test('primeira gravação cabe na janela original mesmo com latência por comando SQL', async () => {
      const { kid, parent } = await family()
      const command = { operationId: randomUUID(), revisionId: revisionId() }
      const options = h.database.connection.sql.options
      const previous = options.debug
      const started = h.now()
      // A prova dura 1 s. Contar inclusive as viagens para instalar os timeouts.
      try {
        let updates = 0
        options.debug = (_, statement) => {
          if (/^update .*activity_attempt_operations/i.test(statement)) updates++
          h.setNow(new Date(h.now().getTime() + 12))
        }
        const first = await open(parent, kid, command)
        expect(first.status).toBe(200)
        expect(updates).toBe(0)
        const demo = GuardianActivityDemoSchema.parse(first.body)
        expect(h.now().getTime() - started.getTime()).toBeGreaterThan(0)
        expect(h.now().getTime() - started.getTime()).toBeLessThan(1000)
        options.debug = previous
        const read = await h.call(
          h.parentHeaders(parent),
          'GET',
          demoPath(kid, `?resume=${revisionId()}`),
        )
        expect(read.body).toEqual({ demo })
        expect((await open(parent, kid, command)).body).toEqual(demo)
      } finally {
        options.debug = previous
        h.setNow(started)
      }
    })

    test('reabertura com latência SQL cabe na autorização original e preserva o recibo', async () => {
      const { kid, parent } = await family()
      const first = await open(parent, kid, { operationId: randomUUID(), revisionId: revisionId() })
      const { demoId } = GuardianActivityDemoSchema.parse(first.body)
      const command = {
        operationId: randomUUID(),
        revisionId: revisionId(),
        variantId: homeVariant,
      }
      // O Auth da fixture concede 1 s. Avançar só o relógio local a cada comando enviado
      // torna a prova determinística e inclui o custo das transações e dos timeouts SQL.
      const options = h.database.connection.sql.options
      const previous = options.debug
      const started = h.now()
      try {
        options.debug = () => h.setNow(new Date(h.now().getTime() + 10))
        const reopened = await open(parent, kid, command)
        expect(reopened.status).toBe(200)
        expect(GuardianActivityDemoSchema.parse(reopened.body).demoId).toBe(demoId)
        expect(h.now().getTime() - started.getTime()).toBeGreaterThan(0)
        expect(h.now().getTime() - started.getTime()).toBeLessThan(1000)
        const replay = await open(parent, kid, command)
        expect(GuardianActivityDemoSchema.parse(replay.body).demoId).toBe(demoId)
        const short = await h.call(
          {
            ...h.parentHeaders(parent),
            'x-auth-session-expires-at': new Date(h.now().getTime() + 100).toISOString(),
          },
          'POST',
          demoPath(kid),
          { ...command, operationId: randomUUID() },
        )
        expect(short.status).toBe(503)
        expect(short.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
      } finally {
        options.debug = previous
        h.setNow(started)
      }
    })

    for (const phase of [
      'antes da escrita',
      'após o commit',
      'permissão revogada',
      'duas expirações',
    ] as const)
      test(`abertura com expiração da prova do Auth: ${phase}`, async () => {
        const { kid, parent } = await family()
        const command = { operationId: randomUUID(), revisionId: revisionId() }
        const options = h.database.connection.sql.options
        const previous = options.debug
        let expired = 0
        try {
          options.debug = (_, statement) => {
            if (expired && phase !== 'duas expirações') return
            const match =
              phase === 'após o commit'
                ? statement.includes('activity_guardian_demo_revisions')
                : statement.includes('activity_attempt_operations') && /^select/i.test(statement)
            if (!match) return
            expired++
            h.setNow(new Date(h.now().getTime() + 2100))
            if (phase === 'permissão revogada') h.state.guardians.delete(parent.userId)
          }
          const result = await open(parent, kid, command)
          expect(expired).toBe(phase === 'duas expirações' ? 2 : 1)
          if (phase === 'permissão revogada' || phase === 'duas expirações') {
            expect(result.status).toBe(phase === 'permissão revogada' ? 404 : 503)
            expect(
              await h.db
                .select()
                .from(activityGuardianDemos)
                .where(eq(activityGuardianDemos.accountId, parent.userId)),
            ).toHaveLength(0)
            return
          }
          expect(result.status).toBe(200)
          const { demoId } = GuardianActivityDemoSchema.parse(result.body)
          const replay = await open(parent, kid, command)
          expect(GuardianActivityDemoSchema.parse(replay.body).demoId).toBe(demoId)
          expect(
            await h.db
              .select()
              .from(activityGuardianDemos)
              .where(eq(activityGuardianDemos.accountId, parent.userId)),
          ).toHaveLength(1)
        } finally {
          options.debug = previous
        }
      })

    test('projeto: começo pelo material, salvar, ler, conflito e nenhuma tentativa da criança', async () => {
      const { kid, parent } = await family()
      const demo = GuardianActivityDemoSchema.parse(
        (await open(parent, kid, { operationId: randomUUID(), revisionId: revisionId() })).body,
      )
      const step = demo.steps.find((item) => item.kind === 'project')
      if (!step) throw new Error('sem etapa de projeto')
      const sourcePath = demoPath(kid, `/${demo.demoId}/projects/${step.stepId}`)
      const start = AttemptProjectSourceSchema.parse(
        (await h.call(h.parentHeaders(parent), 'GET', sourcePath)).body,
      )
      expect(start).toMatchObject({ kind: 'material', revision: 0 })

      const content = JSON.stringify({ blocksState: { blocks: { blocks: [] } }, by: 'adulto' })
      const hash = sha(content)
      const key = await h.call(h.parentHeaders(parent), 'GET', `${sourcePath}/key/${hash}`)
      expect(key.status).toBe(200)
      const permit = DemoPrivatePermitSchema.parse(key.body)
      expect(permit).toMatchObject({
        accountId: parent.userId,
        demoId: demo.demoId,
        stepId: step.stepId,
        sha256: hash,
      })
      const command = {
        operationId: randomUUID(),
        expectedRevision: 0,
        sha256: hash,
        bytes: content.length,
        permit,
      }
      const saved = await h.call(h.parentHeaders(parent), 'POST', sourcePath, command)
      expect(saved.status).toBe(200)
      expect(saved.body).toEqual({ stepId: step.stepId, revision: 1, sha256: hash })
      // Mesma operação: a mesma resposta.
      const replay = await h.call(h.parentHeaders(parent), 'POST', sourcePath, command)
      expect(replay.body).toEqual(saved.body)
      // Outra operação com a revisão velha: conflito.
      const stale = await h.call(h.parentHeaders(parent), 'POST', sourcePath, {
        ...command,
        operationId: randomUUID(),
        sha256: sha(`${content} `),
        bytes: content.length + 1,
        permit: DemoPrivatePermitSchema.parse(
          (await h.call(h.parentHeaders(parent), 'GET', `${sourcePath}/key/${sha(`${content} `)}`))
            .body,
        ),
      })
      expect(stale.status).toBe(409)
      const latest = AttemptProjectSourceSchema.parse(
        (await h.call(h.parentHeaders(parent), 'GET', sourcePath)).body,
      )
      expect(latest).toMatchObject({ kind: 'saved', revision: 1, sha256: hash })
      const reopened = GuardianActivityDemoSchema.parse(
        (await h.call(h.parentHeaders(parent), 'GET', demoPath(kid, `/${demo.demoId}`))).body,
      )
      expect(reopened.steps.find((item) => item.stepId === step.stepId)?.latestRevision).toBe(1)

      const revisions = await h.db
        .select()
        .from(activityGuardianDemoRevisions)
        .where(eq(activityGuardianDemoRevisions.demoId, demo.demoId))
      expect(revisions).toHaveLength(1)
      // A demonstração nunca vira tentativa, evidência nem conclusão de ninguém.
      const attempts = await h.db
        .select()
        .from(activityAttempts)
        .where(
          or(
            eq(activityAttempts.profileId, kid.profileId),
            eq(activityAttempts.creatorAccountId, parent.userId),
          ),
        )
      expect(attempts).toEqual([])
    })

    test('material: só o citado pela variante e da audiência da criança', async () => {
      const { kid, parent } = await family()
      const demo = GuardianActivityDemoSchema.parse(
        (await open(parent, kid, { operationId: randomUUID(), revisionId: revisionId() })).body,
      )
      const materialId = demo.content.steps[0]?.learnerDocument?.materialId
      if (!materialId) throw new Error('sem documento da criança')
      const material = await h.call(
        h.parentHeaders(parent),
        'GET',
        demoPath(kid, `/${demo.demoId}/materials/${materialId}`),
      )
      expect(material.status).toBe(200)
      expect(material.body).toMatchObject({ materialId })
      const missing = await h.call(
        h.parentHeaders(parent),
        'GET',
        demoPath(kid, `/${demo.demoId}/materials/${randomUUID()}`),
      )
      expect(missing.status).toBe(404)
    })

    test('recusas: sem licença, adulto estranho, outra conta e a criança', async () => {
      const uncovered = await family(false)
      const noLicense = await open(uncovered.parent, uncovered.kid, {
        operationId: randomUUID(),
        revisionId: revisionId(),
      })
      expect(noLicense.status).toBe(403)

      const { kid, parent } = await family()
      const demo = GuardianActivityDemoSchema.parse(
        (await open(parent, kid, { operationId: randomUUID(), revisionId: revisionId() })).body,
      )
      const stranger = h.parentOf()
      const strange = await h.call(
        h.parentHeaders(stranger),
        'GET',
        demoPath(kid, `/${demo.demoId}`),
      )
      expect(strange.status).toBe(404)
      // O outro responsável do mesmo filho tem a própria demonstração, nunca a desta conta.
      const other = h.parentOf(kid)
      const notMine = await h.call(h.parentHeaders(other), 'GET', demoPath(kid, `/${demo.demoId}`))
      expect(notMine.status).toBe(404)
      const asChild = await h.call(h.studentHeaders(kid), 'GET', demoPath(kid, `/${demo.demoId}`))
      expect(asChild.status).toBeGreaterThanOrEqual(400)
      const extra = await open(parent, kid, {
        operationId: randomUUID(),
        revisionId: revisionId(),
        profileId: randomUUID(),
      })
      expect(extra.status).toBe(400)
    })

    test('retirada de segurança continua bloqueando leitura e gravação da demonstração', async () => {
      const { kid, parent } = await family()
      const other = await h.authoring.publishedLibrary()
      await h.grantLibrary(other.library.id, kid.profileId)
      const demo = GuardianActivityDemoSchema.parse(
        (
          await open(parent, kid, {
            operationId: randomUUID(),
            revisionId: other.activity.revision.id,
          })
        ).body,
      )
      const step = demo.steps.find((item) => item.kind === 'project')
      if (!step) throw new Error('Missing project step')
      const safetyPermit = DemoPrivatePermitSchema.parse(
        (
          await h.call(
            h.parentHeaders(parent),
            'GET',
            demoPath(kid, `/${demo.demoId}/projects/${step.stepId}/key/${sha('{}')}`),
          )
        ).body,
      )
      await h.libraryRepo.withdraw(h.author, {
        requestId: randomUUID(),
        revisionId: demo.revisionId,
        expectedCurrentRevisionId: demo.revisionId,
        reason: 'safety',
        impact: 'Retirada sintética de segurança da demonstração.',
        replacementRevisionId: null,
      })
      expect(
        (await h.call(h.parentHeaders(parent), 'GET', demoPath(kid, `/${demo.demoId}`))).status,
      ).toBe(410)
      expect(
        (
          await h.call(
            h.parentHeaders(parent),
            'POST',
            demoPath(kid, `/${demo.demoId}/projects/${step.stepId}`),
            {
              operationId: randomUUID(),
              expectedRevision: 0,
              sha256: sha('{}'),
              bytes: 2,
              permit: safetyPermit,
            },
          )
        ).status,
      ).toBe(410)
      expect(
        await h.db
          .select()
          .from(activityGuardianDemoRevisions)
          .where(eq(activityGuardianDemoRevisions.demoId, demo.demoId)),
      ).toHaveLength(0)
    })
  },
)
