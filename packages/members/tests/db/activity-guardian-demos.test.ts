import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { AttemptProjectSourceSchema } from '@sistemazero/core/activity-attempts'
import {
  activityDemoProjectKey,
  GuardianActivityDemoSchema,
} from '@sistemazero/core/activity-guidance'
import { eq, or } from 'drizzle-orm'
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

    beforeAll(async () => {
      h = await openActivityPlayerHarness()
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
      expect(key.body).toEqual({
        storageKey: activityDemoProjectKey(demo.demoId, step.stepId, hash),
      })
      const command = {
        operationId: randomUUID(),
        expectedRevision: 0,
        sha256: hash,
        bytes: content.length,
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
      const materialId = demo.content.steps[0]?.learnerDocument.materialId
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
  },
)
