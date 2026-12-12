/** Auth/continuidade e Members HTTP/SQL reais. A prova numerada é sintética, sem simular R2. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FreeToolAccessReadReceiptSchema,
  FreeToolAccessViewSchema,
} from '@sistemazero/core/creations/free-tool-access'
import { NumberedCreationTicketSchema } from '@sistemazero/core/creations/numbered-intent'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
  OWNED_LEARNING_PROFILE_HEADER,
} from '@sistemazero/core/learning-identity'
import {
  emptyPensaBoard,
  PensaBoardSaveResultSchema,
  PensaBoardViewSchema,
} from '@sistemazero/core/pensa'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
import {
  entitlements,
  schema,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { withCreationSourceMode } from '../../../members/tests/support/creation-source-mode-fixture'
import {
  numberedAcceptanceFixture,
  numberedProofFixture,
} from '../../../members/tests/support/numbered-creation-intent-fixture'
import {
  claimCurrentHistoricalProfile,
  createCurrentRegularOwner,
} from './support/current-owned-profile'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('titular adulto nas criações livres canônicas reais', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco descartável ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)

  test('aos26, usa licença própria e conserva P/criador, biblioteca e intenção aceita após a perda da licença', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack,
      owner = await createCurrentRegularOwner(s)
    const { home, profileId } = await claimCurrentHistoricalProfile(s, owner)
    const actor = LearningDeliveryActorSchema.parse({
      ...owner.actor,
      kind: 'owned_learner_profile',
      profileId,
    })
    const db = drizzle(s.membersSql, { schema })
    async function grant(userId: string, ref = 'adult-molda') {
      const id = randomUUID(),
        productId = randomUUID(),
        at = new Date()
      await db.insert(entitlements).values({
        id,
        userId,
        productId,
        productKind: 'content',
        accessType: 'community',
        courseRef: ref,
        sourceKind: 'manual',
        sourceId: id,
        idempotencyKey: id,
        grantedAt: at,
        createdAt: at,
        updatedAt: at,
        snapshot: {
          offerId: id,
          offerSlug: 'synthetic-owned-free',
          productId,
          sku: ref,
          name: 'Ferramenta sintética',
          kind: 'content',
          accessType: 'community',
          courseRef: ref,
          fulfillment: null,
          resolvedAt: at.toISOString(),
        },
      })
      return id
    }
    async function call(
      operation: string,
      input: unknown,
      selected: LearningDeliveryActor = actor,
      status = 200,
    ) {
      const response = await s.membersRequest(
        `/members/internal/free-creations/adult/${operation}`,
        {
          method: 'POST',
          headers: { 'x-consumer-id': 'member-shell' },
          body: { actor: selected, input },
        },
      )
      const raw: unknown = await response.json()
      expect(response.status, JSON.stringify(raw)).toBe(status)
      return raw
    }
    const selection = { tool: 'molda' as const, catalogAudience: 'adult' as const }
    const documentHeaders = {
      'x-auth-user-id': owner.actor.accountId,
      'x-auth-account-id': owner.actor.accountId,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: owner.actor.sessionId,
      [SESSION_EXPIRATION_HEADER]: owner.actor.sessionExpiresAt,
      [OWNED_LEARNING_PROFILE_HEADER]: profileId,
    }
    const pageAccess = async (selected = profileId, status = 200) => {
      const response = await s.membersRequest(
        '/members/access?audience=adult&refs=estudio-completo,pinta,molda,pensa,other',
        {
          headers: { ...documentHeaders, [OWNED_LEARNING_PROFILE_HEADER]: selected },
        },
      )
      const body: unknown = await response.json()
      expect(response.status, JSON.stringify(body)).toBe(status)
      return body
    }
    const inspect = async () =>
      z.object({ view: FreeToolAccessViewSchema }).parse(
        await call('inspect', {
          resource: { kind: 'free_tool', tool: 'molda' },
          operation: 'inspect',
          catalogAudience: 'adult',
        }),
      ).view
    await grant(home.principalId)
    await withCreationSourceMode({ sql: s.membersSql }, 'canonical', async () => {
      expect(await inspect()).toMatchObject({ canReserve: false, blockedBy: 'license' })
      expect(await pageAccess()).toMatchObject({ access: { molda: false, other: false } })
      const ownLicense = await grant(owner.actor.accountId)
      expect(await inspect()).toMatchObject({ canReserve: true, blockedBy: null })
      const page = z
        .object({
          access: z.record(z.string(), z.boolean()),
          freeTools: z.array(FreeToolAccessViewSchema),
          creationSource: z.literal('canonical_subject'),
        })
        .parse(await pageAccess())
      expect(page.access).toEqual({
        'estudio-completo': false,
        pinta: false,
        molda: true,
        pensa: false,
        other: false,
      })
      expect(page.freeTools).toHaveLength(4)
      await pageAccess(randomUUID(), 403)
      const pensaLicense = await grant(owner.actor.accountId, 'adult-pensa')
      const boardId = randomUUID(),
        boardPath = `/members/adult/pensa/boards/${boardId}`
      const boardInput = { requestId: randomUUID(), baseRevision: 0, document: emptyPensaBoard() }
      const savedBoard = await s.membersRequest(boardPath, {
        method: 'PUT',
        headers: documentHeaders,
        body: boardInput,
      })
      const savedBody: unknown = await savedBoard.json()
      expect(savedBoard.status, JSON.stringify(savedBody)).toBe(200)
      expect(PensaBoardSaveResultSchema.parse(savedBody)).toMatchObject({
        conflict: false,
        board: { id: boardId, revision: 1 },
      })
      expect([
        ...(await s.membersSql`select subject_kind,subject_id from members.pensa_boards where id=${boardId}`),
      ]).toEqual([{ subject_kind: 'learner_profile', subject_id: profileId }])
      await s.membersSql`update members.entitlements set status='revoked',revoked_at=now(),updated_at=now() where id=${pensaLicense}`
      const readBoard = await s.membersRequest(boardPath, { headers: documentHeaders })
      expect(readBoard.status).toBe(200)
      expect(PensaBoardViewSchema.parse(await readBoard.json()).document).toEqual(
        boardInput.document,
      )
      const deniedBoard = await s.membersRequest(boardPath, {
        method: 'PUT',
        headers: documentHeaders,
        body: { ...boardInput, requestId: randomUUID(), baseRevision: 1 },
      })
      expect(deniedBoard.status, await deniedBoard.text()).toBe(403)
      const command = {
        ...selection,
        itemId: randomUUID(),
        name: 'Modelo preservado',
        kind: 'model',
        itemUpdatedAt: new Date().toISOString(),
        bytes: 20,
        formatVersion: 1,
        baseRevision: 0,
        numberedIntent: numberedAcceptanceFixture(),
      }
      const reserved = z
        .object({
          readReceipt: FreeToolAccessReadReceiptSchema,
          result: z.object({
            storageKey: z.string(),
            revision: z.number(),
            numberedTicket: NumberedCreationTicketSchema,
            numberedTicketHash: z.string(),
          }),
        })
        .parse(await call('reserve', command))
      expect(reserved.readReceipt.identity).toEqual({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: home.principalId,
      })
      expect(reserved.result.storageKey).toContain(
        `subject-creations/v1/learner_profile/creations/${profileId}/molda/`,
      )
      await s.membersSql`update members.entitlements set status='revoked',revoked_at=now(),updated_at=now() where id=${ownLicense}`
      expect(await inspect()).toMatchObject({ canReserve: false, blockedBy: 'license' })
      expect(await pageAccess()).toMatchObject({ access: { molda: false } })
      await call(
        'reserve',
        { ...command, itemId: randomUUID(), numberedIntent: numberedAcceptanceFixture() },
        actor,
        403,
      )
      const confirmed = z
        .object({
          result: z.object({ item: z.object({ itemId: z.string(), revision: z.number() }) }),
        })
        .parse(
          await call('confirm', {
            ...selection,
            itemId: command.itemId,
            revision: reserved.result.revision,
            numberedProof: numberedProofFixture(reserved.result),
          }),
        )
      expect(confirmed.result.item).toMatchObject({ itemId: command.itemId, revision: 1 })
      const listed = z.object({
        result: z.object({ items: z.array(z.object({ itemId: z.string() })) }),
      })
      expect(
        listed.parse(await call('list', selection)).result.items.map((item) => item.itemId),
      ).toEqual([command.itemId])
      expect(listed.parse(await call('list', selection, owner.actor)).result.items).toEqual([])
      const download = z
        .object({ result: z.object({ storageKey: z.string() }) })
        .parse(await call('download', { ...selection, itemId: command.itemId }))
      expect(download.result.storageKey).toBe(reserved.result.storageKey)
      await call(
        'list',
        selection,
        LearningDeliveryActorSchema.parse({ ...actor, profileId: randomUUID() }),
        403,
      )
      const removed = z.object({ result: z.object({ deleted: z.boolean() }) }).parse(
        await call('remove', {
          ...selection,
          itemId: command.itemId,
          baseRevision: 1,
          maxFormatVersion: 1,
        }),
      )
      expect(removed.result.deleted).toBe(true)
      await s.sql`update auth.refresh_token_families set revoked_at=now() where id=${owner.actor.sessionId}`
      await call('list', selection, actor, 403)
      await pageAccess(profileId, 403)
      await call('download', { ...selection, itemId: command.itemId }, actor, 403)
    })
  }, 60_000)
})
