import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ACCESS_ACTIONS, type AccessDecision } from '@sistemazero/core/access-rights'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import { AccessDecisionService } from '../src/application/access-rights/access-decision.service'
import type {
  AccessIdentityScope,
  AccessSelection,
  GrantEvidence,
} from '../src/domain/access-rights/access-facts'
import { createAccessIdentityHttpGateway } from '../src/infrastructure/gateways/access-identity-http.gateway'

const now = new Date('2026-11-29T12:00:00.000Z')
const profileId = randomUUID()
const actor: VerifiedActor = {
  actorId: randomUUID(),
  sessionId: randomUUID(),
  kind: 'learner',
  familyId: null,
  effectiveProfileId: profileId,
  supportCaseId: null,
  authorizationVersion: 1,
}
const selection: AccessSelection = {
  profileId,
  resource: { kind: 'arquipelago', worldRef: 'vagalume' },
  action: 'start',
}
const scope: AccessIdentityScope = {
  profileId,
  admission: 'ready',
  actorAllowed: true,
  authorizationVersion: 1,
  validUntil: '2026-11-29T12:00:02.000Z',
}
const grant: GrantEvidence = {
  familyDependency: null,
  grant: {
    id: randomUUID(),
    beneficiary: { kind: 'profile', profileId },
    source: { kind: 'purchase', id: randomUUID(), version: 1 },
    resource: selection.resource,
    actions: ['start'],
    status: 'active',
    startsAt: '2026-11-01T00:00:00.000Z',
    endsAt: null,
    policyVersion: 'test-v1',
  },
  source: { kind: 'purchase', id: randomUUID(), version: 1, state: 'confirmed' },
  allocation: null,
}
const evidence: GrantEvidence = { ...grant, source: { ...grant.grant.source, state: 'confirmed' } }
function fixture(
  options: {
    identity?: 'offline' | 'denied' | 'pending'
    policy?: 'offline' | 'blocked'
    licenseOffline?: boolean
    auditOffline?: boolean
    auditAdvanceMs?: number
    waitAt?: 'identity' | 'policy' | 'grants' | 'audit'
    identityAdvanceMs?: number
  } = {},
) {
  const calls: string[] = [],
    audits: AccessDecision[] = [],
    errors: string[] = []
  let elapsed = 0
  const logger: Logger = {
    debug() {},
    info() {},
    warn() {},
    error(message) {
      errors.push(message)
    },
  }
  const service = new AccessDecisionService({
    clock: () => new Date(now.getTime() + elapsed),
    id: randomUUID,
    logger,
    identity: {
      async scope(receivedActor, receivedSelection) {
        calls.push('identity')
        if (options.waitAt === 'identity') await Bun.sleep(2_100)
        elapsed += options.identityAdvanceMs ?? 0
        expect(receivedActor.sessionId).toBe(actor.sessionId)
        expect(receivedSelection).toEqual(selection)
        if (options.identity === 'offline') throw new Error('secret-dependency-context')
        return {
          ...scope,
          admission: options.identity === 'pending' ? 'pending' : 'ready',
          actorAllowed: options.identity !== 'denied',
        }
      },
    },
    policy: {
      async policy() {
        calls.push('policy')
        if (options.waitAt === 'policy') await Bun.sleep(2_100)
        if (options.policy === 'offline') throw new Error('secret-dependency-context')
        return {
          state: 'available',
          actions: options.policy === 'blocked' ? [] : ACCESS_ACTIONS,
          validUntil: scope.validUntil,
        }
      },
    },
    rights: {
      async evidence() {
        calls.push('grants')
        if (options.waitAt === 'grants') await Bun.sleep(2_100)
        if (options.licenseOffline) throw new Error('secret-dependency-context')
        return [evidence]
      },
      async recordDecision(input) {
        calls.push('audit')
        if (options.waitAt === 'audit') await Bun.sleep(2_100)
        if (options.auditOffline) throw new Error('secret-dependency-context')
        audits.push(input.decision)
        elapsed += options.auditAdvanceMs ?? 0
      },
    },
  })
  return { service, calls, audits, errors }
}

describe('orquestração da decisão com dependências atuais', () => {
  test('confere a ação na autoridade de identidade e registra a decisão efetiva', async () => {
    const f = fixture()
    const decision = await f.service.decide(actor, selection)
    expect(decision).toMatchObject({ status: 'allowed', validUntil: scope.validUntil })
    expect(f.calls).toEqual(['identity', 'policy', 'grants', 'audit'])
    expect(f.audits).toEqual([decision])
  })
  for (const identity of ['offline', 'denied', 'pending'] as const) {
    test(`identidade ${identity} não consulta política nem licenças`, async () => {
      const f = fixture({ identity })
      const decision = await f.service.decide(actor, selection)
      expect(decision).toMatchObject(
        identity === 'offline'
          ? { status: 'temporarily_unavailable', reason: 'identity_unavailable' }
          : {
              status: 'denied',
              reason: identity === 'pending' ? 'admission_pending' : 'policy_blocked',
            },
      )
      expect(f.calls).toEqual(['identity', 'audit'])
    })
  }
  test('falha da licença não vira falta de plano nem permite via SKU legado', async () => {
    const f = fixture({ licenseOffline: true })
    expect(await f.service.decide(actor, selection)).toEqual({
      status: 'temporarily_unavailable',
      reason: 'license_unavailable',
      retryAfterSeconds: 2,
    })
    expect(f.errors).toEqual(['access.license.unavailable'])
    expect(JSON.stringify(f.errors)).not.toContain('secret-dependency-context')
  })
  test('falha ou bloqueio de política não consulta licença comercial', async () => {
    const offline = fixture({ policy: 'offline' }),
      blocked = fixture({ policy: 'blocked' })
    expect(await offline.service.decide(actor, selection)).toMatchObject({
      status: 'temporarily_unavailable',
      reason: 'runtime_unavailable',
    })
    expect(await blocked.service.decide(actor, selection)).toEqual({
      status: 'denied',
      reason: 'policy_blocked',
    })
    expect(offline.calls).toEqual(['identity', 'policy', 'audit'])
    expect(blocked.calls).toEqual(['identity', 'policy', 'audit'])
  })
  test('a espera na auditoria não devolve uma autorização já vencida', async () => {
    const f = fixture({ auditAdvanceMs: 2_000 })
    expect(await f.service.decide(actor, selection)).toEqual({
      status: 'temporarily_unavailable',
      reason: 'runtime_unavailable',
      retryAfterSeconds: 2,
    })
    expect(f.audits).toHaveLength(1)
    expect(f.errors).toEqual(['access.decision.expired_before_delivery'])
  })
  for (const waitAt of ['identity', 'policy', 'grants', 'audit'] as const) {
    test(`janela original não se renova com relógio civil parado: ${waitAt}`, async () => {
      const f = fixture({ waitAt })
      expect((await f.service.decide(actor, selection)).status).toBe('temporarily_unavailable')
      expect(f.calls).toEqual(
        waitAt === 'identity'
          ? ['identity', 'audit']
          : waitAt === 'policy'
            ? ['identity', 'policy', 'audit']
            : ['identity', 'policy', 'grants', 'audit'],
      )
      expect(f.audits).toHaveLength(1)
      if (waitAt !== 'audit') expect(f.audits[0]?.status).toBe('temporarily_unavailable')
    })
  }
  test('recuo civil durante a identidade não abre outra janela de política e licença', async () => {
    const f = fixture({ identityAdvanceMs: -1 })
    expect((await f.service.decide(actor, selection)).status).toBe('temporarily_unavailable')
    expect(f.calls).toEqual(['identity', 'audit'])
  })
  test('auditoria obrigatória fora do ar impede autorização sem registro', async () => {
    const f = fixture({ auditOffline: true })
    expect(await f.service.decide(actor, selection)).toEqual({
      status: 'temporarily_unavailable',
      reason: 'runtime_unavailable',
      retryAfterSeconds: 2,
    })
    expect(f.errors).toEqual(['access.audit.unavailable'])
    expect(f.audits).toHaveLength(0)
  })
})

describe('adapter HTTP da identidade por ação', () => {
  test('envia SID/ator/ação à autoridade, sem transmitir concessão ou aceitar resultado de outro perfil', async () => {
    const requests: Array<{ url: string; body: unknown; token: string | null }> = []
    const gateway = createAccessIdentityHttpGateway({
      baseUrl: 'http://auth.test/',
      internalToken: 'synthetic-token',
      async fetchImpl(input, init) {
        const request = new Request(input, init)
        requests.push({
          url: request.url,
          body: await request.json(),
          token: request.headers.get('x-internal-token'),
        })
        return Response.json(scope)
      },
    })
    expect(await gateway.scope(actor, selection)).toEqual(scope)
    expect(requests).toEqual([
      {
        url: 'http://auth.test/auth/internal/access-identity',
        token: 'synthetic-token',
        body: { actor, profileId, action: 'start' },
      },
    ])
    const wrong = createAccessIdentityHttpGateway({
      baseUrl: 'http://auth.test',
      internalToken: 'synthetic-token',
      fetchImpl: async () => Response.json({ ...scope, profileId: randomUUID() }),
    })
    await expect(wrong.scope(actor, selection)).rejects.toThrow('fora do escopo')
  })
  test('erro HTTP ou contrato inválido propaga indisponibilidade em vez de confirmação presumida', async () => {
    for (const response of [
      new Response('', { status: 503 }),
      Response.json({ actorAllowed: true }),
    ]) {
      const gateway = createAccessIdentityHttpGateway({
        baseUrl: 'http://auth.test',
        internalToken: 'synthetic-token',
        fetchImpl: async () => response,
      })
      await expect(gateway.scope(actor, selection)).rejects.toThrow()
    }
    expect(() =>
      createAccessIdentityHttpGateway({ baseUrl: 'http://auth.test', internalToken: '' }),
    ).toThrow('obrigatório')
  })
})
