import { describe, expect, test } from 'bun:test'
import { sha256Hex } from '@sistemazero/core/security'
import {
  type SupportChildViewEntry,
  SupportChildViewService,
  supportStaffName,
} from '../../src/application/support-child-view/support-child-view.service'
import { SupportChildViewNotAllowedError } from '../../src/domain/impersonation/impersonation.errors'

const NOW = new Date('2026-12-08T12:00:00.000Z')
const ACCOUNT = '11111111-1111-4111-8111-111111111111'
const ACTOR = '22222222-2222-4222-8222-222222222222'
const CHILD = '33333333-3333-4333-8333-333333333333'

function setup(
  options: {
    allowed?: boolean
    familyExpiresAt?: Date
    clock?: () => Date
    recordFails?: boolean
  } = {},
) {
  const issued: unknown[] = []
  const logs: unknown[] = []
  const recorded: SupportChildViewEntry[] = []
  const account = { id: ACCOUNT, isActive: () => true }
  const actor = {
    id: ACTOR,
    email: 'suporte@example.com',
    firstName: ' Ana ',
    fullName: 'Ana Suporte',
  }
  const service = new SupportChildViewService({
    authority: {
      allowed: async () => ({ ok: options.allowed ?? true }),
      guardedChildren: async () => [{ id: CHILD, name: 'Bia' }],
    },
    log: {
      record: async (entry) => {
        if (options.recordFails) throw new Error('banco fora')
        recorded.push(entry)
      },
      recentForParent: async (_actor, profileId, limit) => ({
        profileId,
        views: recorded.slice(0, limit).map((entry) => ({
          at: entry.enteredAt.toISOString(),
          until: entry.expiresAt.toISOString(),
          staffName: entry.staffName,
        })),
      }),
    },
    users: { findById: async (id: string) => (id === ACCOUNT ? account : null) } as never,
    profiles: {
      findById: async () => ({
        id: CHILD,
        displayName: 'Bia',
        publicNickname: 'Bia',
        publicProfileEnabled: false,
      }),
    } as never,
    impersonationSessions: {
      validateActor: async (id: string) => (id === ACTOR ? actor : null),
    } as never,
    refreshTokens: {
      findByHash: async (hash: string) =>
        hash === sha256Hex('refresh-suporte')
          ? {
              userId: ACCOUNT,
              impersonatorUserId: ACTOR,
              rotatedAt: null,
              revokedAt: null,
              familyRevokedAt: null,
              expiresAt: new Date(Date.now() + 3_600_000),
              familyExpiresAt: options.familyExpiresAt ?? new Date(Date.now() + 7_200_000),
            }
          : null,
    } as never,
    authTokens: {
      issueForUser: async (_user: unknown, ctx: unknown) => {
        issued.push(ctx)
        return { accessToken: 'a', refreshToken: 'r' }
      },
    } as never,
    logger: { info: (...args: unknown[]) => logs.push(args) } as never,
    clock: options.clock ?? (() => NOW),
  })
  const command = {
    accountUserId: ACCOUNT,
    impersonatorUserId: ACTOR,
    refreshToken: 'refresh-suporte',
  }
  return { service, issued, logs, recorded, command }
}

describe('suporte na área da criança', () => {
  test('lista as crianças com a autorização ligada ou não', async () => {
    const off = setup({ allowed: false })
    expect(await off.service.children(off.command)).toEqual({
      children: [{ id: CHILD, name: 'Bia', supportAllowed: false }],
    })
  })

  test('sem a autorização vigente, não entra nem emite sessão', async () => {
    const f = setup({ allowed: false })
    await expect(f.service.enter({ ...f.command, profileId: CHILD })).rejects.toBeInstanceOf(
      SupportChildViewNotAllowedError,
    )
    expect(f.issued).toEqual([])
  })

  test('entra só para olhar: contexto support, perfil, ator em leitura e no máximo 30 minutos', async () => {
    const f = setup()
    await f.service.enter({ ...f.command, profileId: CHILD })
    const ctx = f.issued[0] as {
      kids: { kind: string; sessionId: string }
      familyExpiresAt: Date
      profile: { profileId: string; claim: { accountId: string } }
      impersonation: { actorId: string; familyExpiresAt: Date; act: { mode: string } }
    }
    expect(ctx.kids.kind).toBe('support')
    expect(ctx.profile).toMatchObject({ profileId: CHILD, claim: { accountId: ACCOUNT } })
    expect(ctx.impersonation).toMatchObject({ actorId: ACTOR, act: { mode: 'readonly' } })
    expect(ctx.familyExpiresAt.toISOString()).toBe('2026-12-08T12:30:00.000Z')
    expect(ctx.impersonation.familyExpiresAt).toEqual(ctx.familyExpiresAt)
    expect(JSON.stringify(f.logs)).toContain('auth.support.child_view.entered')
  })

  test('nunca passa do prazo da sessão de suporte que originou a entrada', async () => {
    const shorter = new Date(Date.now() + 10 * 60_000)
    const f = setup({ familyExpiresAt: shorter, clock: () => new Date() })
    await f.service.enter({ ...f.command, profileId: CHILD })
    const ctx = f.issued[0] as { familyExpiresAt: Date }
    expect(ctx.familyExpiresAt.getTime()).toBe(shorter.getTime())
  })

  test('sem o refresh da sessão de suporte, recusa', async () => {
    const f = setup()
    await expect(
      f.service.enter({ ...f.command, refreshToken: 'outro', profileId: CHILD }),
    ).rejects.toThrow()
    expect(f.issued).toEqual([])
  })

  test('lote 6: cada entrada fica registrada com a criança, a conta, quem entrou e até quando', async () => {
    const f = setup()
    await f.service.enter({ ...f.command, profileId: CHILD })
    expect(f.recorded).toEqual([
      {
        id: expect.any(String),
        profileId: CHILD,
        accountUserId: ACCOUNT,
        staffUserId: ACTOR,
        staffName: 'Ana',
        enteredAt: NOW,
        expiresAt: new Date('2026-12-08T12:30:00.000Z'),
      },
    ])
    const actor = {
      actorId: ACCOUNT,
      sessionId: ACTOR,
      familyId: null,
      kind: 'adult' as const,
      effectiveProfileId: null,
      supportCaseId: null,
      authorizationVersion: 1,
    }
    expect(await f.service.recentForParent(actor, CHILD)).toEqual({
      profileId: CHILD,
      views: [{ at: NOW.toISOString(), until: '2026-12-08T12:30:00.000Z', staffName: 'Ana' }],
    })
  })

  test('lote 6: sem o registro, a equipe não entra (falha fechada)', async () => {
    const f = setup({ recordFails: true })
    await expect(f.service.enter({ ...f.command, profileId: CHILD })).rejects.toThrow('banco fora')
    expect(f.issued).toEqual([])
  })

  test('lote 6: sem autorização, nada é registrado', async () => {
    const f = setup({ allowed: false })
    await expect(f.service.enter({ ...f.command, profileId: CHILD })).rejects.toBeInstanceOf(
      SupportChildViewNotAllowedError,
    )
    expect(f.recorded).toEqual([])
  })

  test('lote 6: o nome que a família vê é o primeiro nome, aparado e com teto', () => {
    expect(supportStaffName('  Ana   Paula ')).toBe('Ana Paula')
    expect(supportStaffName('   ')).toBeNull()
    expect(supportStaffName(null)).toBeNull()
    expect(supportStaffName('a'.repeat(150))).toHaveLength(100)
  })
})
