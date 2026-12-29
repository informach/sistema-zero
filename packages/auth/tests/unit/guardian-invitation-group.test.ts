import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ProfileGuardianPermission, VerifiedActor } from '@sistemazero/core/family-identity'
import {
  GuardianInvitationAcceptedSchema,
  GuardianInvitationIssuedSchema,
  IssueGuardianInvitationSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { ForbiddenError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import {
  GuardianInvitationService,
  groupChildRequestId,
} from '../../src/application/guardians/guardian-invitation.service'
import { GuardianVersionConflictError } from '../../src/domain/family/family.errors'
import type {
  GuardianInvitationAcceptResult,
  GuardianInvitationGroupIssue,
  GuardianInvitationGroupIssueResult,
  GuardianInvitationIssue,
  GuardianInvitationIssueResult,
  GuardianInvitationRepository,
} from '../../src/domain/ports/guardian-invitation-repository.port'

/** Convite de responsável para várias crianças num link só (Mesa da família, lote 3, 16/12/2026). */
const actor: VerifiedActor = {
  actorId: randomUUID(),
  sessionId: randomUUID(),
  familyId: null,
  kind: 'adult',
  effectiveProfileId: null,
  supportCaseId: null,
  authorizationVersion: 1,
}
const theo = randomUUID()
const sofia = randomUUID()
const base = {
  recipientEmail: ' Rafael@Example.com ',
  permissions: ['read_progress', 'organize_activities'] as ProfileGuardianPermission[],
  requestId: randomUUID(),
  replaces: null,
}

function fake(
  overrides: Partial<{
    issue: GuardianInvitationIssueResult
    group: GuardianInvitationGroupIssueResult
    accept: GuardianInvitationAcceptResult
  }> = {},
) {
  const issued: GuardianInvitationIssue[] = []
  const groups: GuardianInvitationGroupIssue[] = []
  const repository: GuardianInvitationRepository = {
    preview: async () => null,
    issue: async (command) => {
      issued.push(command)
      return overrides.issue ?? { outcome: 'issued', invitationId: command.id, version: 1 }
    },
    issueGroup: async (command) => {
      groups.push(command)
      return (
        overrides.group ?? {
          outcome: 'issued',
          invitations: command.invitations.map((invitation) => ({
            profileId: invitation.profileId,
            invitationId: invitation.id,
            version: 1,
          })),
        }
      )
    },
    withdraw: async () => ({ outcome: 'not_found' }),
    accept: async () =>
      overrides.accept ?? { outcome: 'accepted', profileId: theo, authorizationVersion: 1 },
  }
  const service = new GuardianInvitationService(
    repository,
    () => new Date('2026-12-16T12:00:00.000Z'),
    randomUUID,
  )
  return { service, issued, groups }
}

describe('convite de responsável para várias crianças', () => {
  test('o pedido antigo com profileId segue o mesmo caminho, o mesmo hash e a mesma resposta', async () => {
    const { service, issued, groups } = fake()
    const result = await service.issue(actor, { ...base, profileId: theo }, true)
    expect(groups).toHaveLength(0)
    expect(issued).toHaveLength(1)
    const [command] = issued
    if (!command) throw new Error('Sem emissão.')
    expect(command.profileId).toBe(theo)
    expect(command.recipientEmail).toBe('rafael@example.com')
    // O hash do pedido é o de antes: o comando normalizado, com as permissões em ordem.
    expect(command.requestHash).toBe(
      sha256Hex(
        JSON.stringify({
          profileId: theo,
          recipientEmail: 'rafael@example.com',
          permissions: ['organize_activities', 'read_progress'],
          requestId: base.requestId,
          replaces: null,
        }),
      ),
    )
    const parsed = GuardianInvitationIssuedSchema.safeParse(result)
    expect(parsed.success).toBe(true)
    expect(Object.keys(result).sort()).toEqual(['delivery', 'invitationId', 'version'])
    expect(result.delivery?.token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    if (result.delivery) expect(command.tokenHash).toBe(sha256Hex(result.delivery.token))
  })

  test('profileIds com uma criança é o convite avulso, com a lista de convites na resposta', async () => {
    const { service, issued, groups } = fake()
    const result = await service.issue(actor, { ...base, profileIds: [sofia] }, true)
    expect(groups).toHaveLength(0)
    expect(issued[0]?.profileId).toBe(sofia)
    expect(result.invitations).toEqual([
      { profileId: sofia, invitationId: result.invitationId, version: 1 },
    ])
  })

  test('duas crianças geram um convite por criança e UM link', async () => {
    const { service, issued, groups } = fake()
    const result = await service.issue(actor, { ...base, profileIds: [theo, sofia] }, true)
    expect(issued).toHaveLength(0)
    expect(groups).toHaveLength(1)
    const [group] = groups
    if (!group || !result.delivery) throw new Error('Sem grupo ou sem link.')
    expect(group.tokenHash).toBe(sha256Hex(result.delivery.token))
    expect(group.permissions).toEqual(['organize_activities', 'read_progress'])
    expect(group.invitations.map((invitation) => invitation.profileId)).toEqual([theo, sofia])
    // O segredo de cada criança nunca é o do link (só o do link é entregue).
    for (const invitation of group.invitations) {
      expect(invitation.tokenHash).toMatch(/^[0-9a-f]{64}$/)
      expect(invitation.tokenHash).not.toBe(group.tokenHash)
      expect(invitation.requestId).toBe(groupChildRequestId(base.requestId, invitation.profileId))
    }
    expect(new Set(group.invitations.map((invitation) => invitation.id)).size).toBe(2)
    expect(result.invitationId).toBe(group.invitations[0]?.id ?? '')
    expect(result.invitations?.map((invitation) => invitation.profileId)).toEqual([theo, sofia])
    expect(GuardianInvitationIssuedSchema.safeParse(result).success).toBe(true)
  })

  test('o retry do mesmo link devolve as referências sem segredo novo', async () => {
    const replayed: GuardianInvitationGroupIssueResult = {
      outcome: 'replayed',
      invitations: [
        { profileId: theo, invitationId: randomUUID(), version: 1 },
        { profileId: sofia, invitationId: randomUUID(), version: 2 },
      ],
    }
    const { service } = fake({ group: replayed })
    const result = await service.issue(actor, { ...base, profileIds: [theo, sofia] }, true)
    expect(result.delivery).toBeNull()
    expect(result.invitations).toEqual([...replayed.invitations])
  })

  test('a recusa de qualquer criança recusa o link inteiro', async () => {
    const conflict = fake({ group: { outcome: 'conflict' } })
    await expect(
      conflict.service.issue(actor, { ...base, profileIds: [theo, sofia] }, true),
    ).rejects.toBeInstanceOf(GuardianVersionConflictError)
    const notFound = fake({ group: { outcome: 'not_found' } })
    await expect(
      notFound.service.issue(actor, { ...base, profileIds: [theo, sofia] }, true),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  test('o requestId de cada criança é estável, um uuid e diferente por criança', () => {
    const pattern = new RegExp(IDENTITY_UUID_PATTERN)
    const first = groupChildRequestId(base.requestId, theo)
    expect(first).toMatch(pattern)
    expect(groupChildRequestId(base.requestId, theo)).toBe(first)
    expect(groupChildRequestId(base.requestId, sofia)).not.toBe(first)
    expect(groupChildRequestId(randomUUID(), theo)).not.toBe(first)
  })

  test('o aceite do link devolve todas as crianças; o avulso continua sem a lista', async () => {
    const group = fake({
      accept: {
        outcome: 'accepted',
        profileId: theo,
        authorizationVersion: 1,
        profiles: [
          { profileId: theo, authorizationVersion: 1 },
          { profileId: sofia, authorizationVersion: 2 },
        ],
      },
    })
    const accepted = await group.service.accept(actor, 'a'.repeat(43), randomUUID(), true)
    expect(accepted.profiles?.map((profile) => profile.profileId)).toEqual([theo, sofia])
    expect(GuardianInvitationAcceptedSchema.safeParse(accepted).success).toBe(true)
    const single = await fake().service.accept(actor, 'a'.repeat(43), randomUUID(), true)
    expect(Object.keys(single).sort()).toEqual(['authorizationVersion', 'profileId'])
  })

  test('a rota do Auth valida o corpo novo e o antigo pelo mesmo schema', async () => {
    const app = new Elysia().post('/issue', ({ body }) => body, {
      body: IssueGuardianInvitationSchema,
    })
    const send = (body: unknown) =>
      app.handle(
        new Request('http://auth/issue', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
    expect((await send({ ...base, profileId: theo })).status).toBe(200)
    expect((await send({ ...base, profileIds: [theo, sofia] })).status).toBe(200)
    for (const invalid of [
      { ...base },
      { ...base, profileId: theo, profileIds: [sofia] },
      { ...base, profileIds: [theo, theo] },
      { ...base, profileIds: [theo, sofia], replaces: { invitationId: theo, expectedVersion: 1 } },
    ])
      expect((await send(invalid)).status).toBeGreaterThanOrEqual(400)
  })
})
