import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { FAMILY_PARTICIPATION_TERMS_VERSION } from '@sistemazero/core/family-membership'
import { sha256Hex } from '@sistemazero/core/security'
import {
  FAMILY_ADULT_INVITATION_TEMPLATE,
  FamilyMembershipService,
} from '../../src/application/family/family-membership.service'
import {
  decideFamilyAdultAcceptance,
  decideFamilyAdultInvitation,
  decideFamilyExit,
} from '../../src/domain/family/family-membership'
import type {
  FamilyAdultInvitationIssue,
  FamilyAdultInvitationIssueResult,
  FamilyMembershipRepository,
} from '../../src/domain/ports/family-membership-repository.port'
import { FakeMessagingClient } from '../fakes/in-memory'

const now = new Date('2026-12-04T15:00:00.000Z')
const DAY = 86_400_000
const base: Parameters<typeof decideFamilyAdultInvitation>[0] = {
  now,
  actorIsPrincipal: true,
  issuerEmail: 'paula@exemplo.com',
  recipientEmail: 'rafa@exemplo.com',
  activeAdults: 1,
  recipientIsMember: false,
  pendingInvitation: false,
  lastOrdinaryExitAt: null,
}

describe('regras do convite do segundo adulto', () => {
  test('o principal convida com validade de 7 dias', () => {
    expect(decideFamilyAdultInvitation(base)).toEqual({
      ok: true,
      expiresAt: new Date(now.getTime() + 7 * DAY),
    })
  })

  test('cada recusa tem o seu motivo, na ordem da regra', () => {
    const reason = (facts: Partial<typeof base>) => {
      const decision = decideFamilyAdultInvitation({ ...base, ...facts })
      return decision.ok ? 'ok' : decision.reason
    }
    expect(reason({ actorIsPrincipal: false })).toBe('not_principal')
    expect(reason({ recipientEmail: base.issuerEmail })).toBe('self')
    expect(reason({ recipientIsMember: true })).toBe('already_member')
    expect(reason({ activeAdults: 2 })).toBe('capacity')
    expect(reason({ pendingInvitation: true })).toBe('pending_exists')
    expect(reason({ lastOrdinaryExitAt: new Date(now.getTime() - 29 * DAY) })).toBe('cooldown')
    expect(reason({ lastOrdinaryExitAt: new Date(now.getTime() - 30 * DAY) })).toBe('ok')
  })

  test('o aceite só vale para o e-mail convidado, pendente, no prazo e com lugar', () => {
    const invitation = {
      state: 'pending',
      expiresAt: new Date(now.getTime() + DAY),
      recipientEmail: 'rafa@exemplo.com',
    }
    const facts = {
      now,
      invitation,
      accepterEmail: 'rafa@exemplo.com',
      familyActive: true,
      activeAdults: 1,
      accepterIsMember: false,
    }
    expect(decideFamilyAdultAcceptance(facts)).toBe('accept')
    expect(decideFamilyAdultAcceptance({ ...facts, accepterEmail: 'outra@exemplo.com' })).toBe(
      'unavailable',
    )
    expect(
      decideFamilyAdultAcceptance({ ...facts, invitation: { ...invitation, expiresAt: now } }),
    ).toBe('unavailable')
    expect(decideFamilyAdultAcceptance({ ...facts, familyActive: false })).toBe('unavailable')
    expect(decideFamilyAdultAcceptance({ ...facts, activeAdults: 2 })).toBe('unavailable')
    expect(
      decideFamilyAdultAcceptance({
        ...facts,
        accepterIsMember: true,
        invitation: { ...invitation, state: 'accepted' },
      }),
    ).toBe('already_member')
  })

  test('o principal tira o outro adulto; o outro sai sozinho; o principal não sai por aqui', () => {
    const principal = randomUUID()
    const other = randomUUID()
    const exit = (actor: string, target: string, member = true) =>
      decideFamilyExit({
        actorUserId: actor,
        targetUserId: target,
        principalUserId: principal,
        targetIsMember: member,
      })
    expect(exit(other, other)).toEqual({ ok: true, kind: 'left' })
    expect(exit(principal, other)).toEqual({ ok: true, kind: 'removed' })
    expect(exit(principal, principal)).toEqual({ ok: false, reason: 'principal' })
    expect(exit(other, principal)).toEqual({ ok: false, reason: 'principal' })
    expect(exit(principal, other, false)).toEqual({ ok: false, reason: 'not_found' })
  })
})

function actor(): VerifiedActor {
  return {
    actorId: randomUUID(),
    sessionId: randomUUID(),
    familyId: null,
    kind: 'adult',
    effectiveProfileId: null,
    supportCaseId: null,
    authorizationVersion: 1,
  }
}

function service(result: (input: FamilyAdultInvitationIssue) => FamilyAdultInvitationIssueResult) {
  const messaging = new FakeMessagingClient()
  const issued: FamilyAdultInvitationIssue[] = []
  const repository = {
    issueInvitation: async (input: FamilyAdultInvitationIssue) => {
      issued.push(input)
      return result(input)
    },
  } as unknown as FamilyMembershipRepository
  return {
    messaging,
    issued,
    membership: new FamilyMembershipService(repository, messaging, {
      familiaUrl: 'https://familia.example.invalid',
      newId: randomUUID,
    }),
  }
}

describe('caso de uso do convite', () => {
  const familyId = randomUUID()

  test('envia o e-mail com o segredo só no fragmento e guarda só o hash', async () => {
    const s = service((input) => ({
      outcome: 'issued',
      invitationId: input.id,
      version: 1,
      delivery: {
        recipientEmail: input.recipientEmail,
        inviterLabel: 'Paula Mãe',
        expiresAt: new Date('2026-12-11T15:00:00.000Z'),
      },
    }))
    const response = await s.membership.issueInvitation(
      actor(),
      familyId,
      { recipientEmail: ' Rafa@Exemplo.com ', requestId: randomUUID() },
      true,
    )
    expect(response).toEqual({ invitationId: expect.any(String), version: 1 })
    expect(response.invitationId).toBe(s.issued[0]?.id ?? '')
    expect(JSON.stringify(response)).not.toContain('#')
    const email = s.messaging.sent[0]
    expect(email?.templateKey).toBe(FAMILY_ADULT_INVITATION_TEMPLATE)
    expect(email?.recipient.email).toBe('rafa@exemplo.com')
    expect(email?.variables).toMatchObject({ quem_convida: 'Paula Mãe', validade: '11/12/2026' })
    const link = new URL(email?.variables.link ?? '')
    expect(link.pathname).toBe('/convite/familia')
    expect(link.search).toBe('')
    expect(sha256Hex(link.hash.slice(1))).toBe(s.issued[0]?.tokenHash ?? '')
  })

  test('o retry do mesmo pedido não manda outro e-mail', async () => {
    const s = service((input) => ({ outcome: 'replayed', invitationId: input.id, version: 1 }))
    await s.membership.issueInvitation(
      actor(),
      familyId,
      { recipientEmail: 'rafa@exemplo.com', requestId: randomUUID() },
      true,
    )
    expect(s.messaging.sent).toHaveLength(0)
  })

  test('a falha do e-mail não desfaz o convite', async () => {
    const s = service((input) => ({
      outcome: 'issued',
      invitationId: input.id,
      version: 1,
      delivery: { recipientEmail: input.recipientEmail, inviterLabel: 'Paula', expiresAt: now },
    }))
    s.messaging.failNext = true
    expect(
      await s.membership.issueInvitation(
        actor(),
        familyId,
        { recipientEmail: 'rafa@exemplo.com', requestId: randomUUID() },
        true,
      ),
    ).toMatchObject({ version: 1 })
  })

  test('convite, aceite e saída exigem login recente; perfil e suporte não convidam', async () => {
    const s = service(() => ({ outcome: 'not_found' }))
    const command = { recipientEmail: 'rafa@exemplo.com', requestId: randomUUID() }
    await expect(s.membership.issueInvitation(actor(), familyId, command, false)).rejects.toThrow(
      expect.objectContaining({ code: 'PARENT_REAUTH_REQUIRED' }),
    )
    await expect(
      s.membership.acceptInvitation(
        actor(),
        {
          token: 'a'.repeat(43),
          requestId: randomUUID(),
          termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
          acceptTerms: true,
        },
        false,
      ),
    ).rejects.toThrow(expect.objectContaining({ code: 'PARENT_REAUTH_REQUIRED' }))
    await expect(
      s.membership.leave(actor(), familyId, { requestId: randomUUID() }, false),
    ).rejects.toThrow(expect.objectContaining({ code: 'PARENT_REAUTH_REQUIRED' }))
    await expect(
      s.membership.issueInvitation(
        { ...actor(), effectiveProfileId: randomUUID() },
        familyId,
        command,
        true,
      ),
    ).rejects.toThrow('Use a sua sessão de adulto na área da família.')
    expect(s.issued).toHaveLength(0)
  })

  test('a recusa leva o motivo e a frase para a família', async () => {
    const s = service(() => ({ outcome: 'refused', reason: 'cooldown' }))
    await expect(
      s.membership.issueInvitation(
        actor(),
        familyId,
        { recipientEmail: 'rafa@exemplo.com', requestId: randomUUID() },
        true,
      ),
    ).rejects.toThrow(
      expect.objectContaining({ code: 'FAMILY_INVITATION_REFUSED', reason: 'cooldown' }),
    )
  })
})
