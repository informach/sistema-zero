import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  GuardianAuthorizationDecision,
  GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import { createGuardianAuthorizationHttpGateway } from '../../src/infrastructure/gateways/guardian-authorization-http.gateway'
import { InMemoryParentControlsRepository } from '../fakes/parent-controls-in-memory'

const clock = () => new Date('2026-11-28T12:00:00Z')
const actor = () => ({ userId: randomUUID(), sessionId: randomUUID() })
const decision = (
  request: GuardianAuthorizationRequest,
  allowed = true,
): GuardianAuthorizationDecision => ({
  ...request,
  allowed,
  authorizationVersion: allowed ? 1 : null,
  validUntil: new Date(clock().getTime() + 2_000).toISOString(),
})
async function rejection(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (error) {
    return error instanceof Error && 'code' in error ? error.code : null
  }
  throw new Error('A operação deveria ser recusada.')
}
describe('ParentControlsService: autoridade atual independente da matrícula', () => {
  test('responsável autorizado lê e grava por perfil; outro autorizado pode editar a mesma linha', async () => {
    const repo = new InMemoryParentControlsRepository(),
      profile = randomUUID(),
      parent = actor(),
      companion = actor()
    const service = new ParentControlsService(repo, clock, {
      authorize: async (request) => decision(request),
    })
    expect(await service.read(parent, profile)).toEqual(DEFAULT_PARENT_CONTROLS)
    await service.save(parent, profile, { aiChat: false })
    await service.save(companion, profile, { dailyLimitMinutes: 60 })
    expect(await service.read(parent, profile)).toEqual({
      ...DEFAULT_PARENT_CONTROLS,
      aiChat: false,
      dailyLimitMinutes: 60,
    })
    expect(repo.rows.get(profile)?.updatedBy).toBe(companion.userId)
  })
  test('guarda revogada recusa mesmo com registro antigo na Jornada e não lê nem grava estado', async () => {
    const repo = new InMemoryParentControlsRepository(),
      profile = randomUUID(),
      parent = actor()
    repo.admitKidsProfile(profile, parent.userId)
    repo.failReads = true
    const service = new ParentControlsService(repo, clock, {
      authorize: async (request) => decision(request, false),
    })
    expect(await rejection(() => service.read(parent, profile))).toBe('CONTENT_NOT_FOUND')
    expect(await rejection(() => service.save(parent, profile, { aiChat: false }))).toBe(
      'CONTENT_NOT_FOUND',
    )
    expect(repo.rows.size).toBe(0)
  })
  test('sem Auth ou em falha não recorre à matrícula nem ao estado salvo', async () => {
    const repo = new InMemoryParentControlsRepository(),
      profile = randomUUID(),
      parent = actor()
    repo.admitKidsProfile(profile, parent.userId)
    const unavailable = new ParentControlsService(repo, clock)
    const failed = new ParentControlsService(repo, clock, {
      authorize: async () => {
        throw new Error('Auth indisponível')
      },
    })
    for (const service of [unavailable, failed])
      expect(await rejection(() => service.read(parent, profile))).toBe(
        'PARENT_AUTHORITY_UNAVAILABLE',
      )
  })
  test('consulta de limites exige manage_consents e não confunde progresso com consentimento', async () => {
    const asked: GuardianAuthorizationRequest[] = [],
      parent = actor(),
      profile = randomUUID()
    const repo = new InMemoryParentControlsRepository()
    const service = new ParentControlsService(repo, clock, {
      authorize: async (request) => {
        asked.push(request)
        return decision(request)
      },
    })
    await service.read(parent, profile)
    await service.save(parent, profile, { clube: false })
    expect(asked.map((request) => request.permission)).toEqual([
      'manage_consents',
      'manage_consents',
    ])
  })
  test('recusa recibo expirado, excessivo e resposta de outra sessão, perfil ou permissão', async () => {
    const repo = new InMemoryParentControlsRepository(),
      parent = actor(),
      profile = randomUUID()
    const alter: ((value: GuardianAuthorizationDecision) => GuardianAuthorizationDecision)[] = [
      (value) => ({ ...value, validUntil: clock().toISOString() }),
      (value) => ({ ...value, validUntil: new Date(clock().getTime() + 2_001).toISOString() }),
      (value) => ({ ...value, actor: actor() }),
      (value) => ({ ...value, profileId: randomUUID() }),
      (value) => ({ ...value, permission: 'read_progress' }),
    ]
    for (const change of alter) {
      const service = new ParentControlsService(repo, clock, {
        authorize: async (request) => change(decision(request)),
      })
      expect(await rejection(() => service.save(parent, profile, { clube: false }))).toBe(
        'PARENT_AUTHORITY_UNAVAILABLE',
      )
    }
    expect(repo.rows.size).toBe(0)
  })
  test('a chave efetiva da IA continua por criança e falha de leitura sobe', async () => {
    const repo = new InMemoryParentControlsRepository(),
      profile = randomUUID(),
      parent = actor()
    const service = new ParentControlsService(repo, clock)
    await repo.save(profile, { aiChat: false }, parent.userId, clock())
    expect(
      await service.aiChatAllowed({ userId: profile, accountId: parent.userId, privileged: false }),
    ).toBe(false)
    expect(
      await service.aiChatAllowed({ userId: profile, accountId: parent.userId, privileged: true }),
    ).toBe(false)
    expect(
      await service.aiChatAllowed({
        userId: profile,
        accountId: parent.userId,
        privileged: false,
        audience: 'adult',
      }),
    ).toBe(true)
    repo.failReads = true
    await expect(service.forChild(profile)).rejects.toThrow('banco fora do ar')
  })
  test('consulta que termina depois do prazo não devolve os controles privados', async () => {
    let at = clock()
    const repo = new InMemoryParentControlsRepository(),
      profile = randomUUID(),
      parent = actor()
    repo.get = async () => {
      at = new Date(clock().getTime() + 2_000)
      return DEFAULT_PARENT_CONTROLS
    }
    const service = new ParentControlsService(repo, () => at, {
      authorize: async (request) => decision(request),
    })
    expect(await rejection(() => service.read(parent, profile))).toBe(
      'PARENT_AUTHORITY_UNAVAILABLE',
    )
  })
  test('UUIDs válidos em maiúsculas usam o contrato canônico sem quebrar binding ou persistência', async () => {
    const repo = new InMemoryParentControlsRepository(),
      parent = actor(),
      profile = randomUUID()
    const gateway = createGuardianAuthorizationHttpGateway({
      baseUrl: 'http://auth.internal',
      internalToken: 'synthetic',
      fetchImpl: async (_url, init) => {
        const request = JSON.parse(String(init?.body))
        return Response.json(decision(request))
      },
    })
    const service = new ParentControlsService(repo, clock, gateway)
    const uppercase = {
      userId: parent.userId.toUpperCase(),
      sessionId: parent.sessionId.toUpperCase(),
    }
    expect(await service.read(uppercase, profile.toUpperCase())).toEqual(DEFAULT_PARENT_CONTROLS)
    await service.save(uppercase, profile.toUpperCase(), { aiChat: false })
    expect(repo.rows.has(profile)).toBe(true)
    expect(repo.rows.get(profile)?.updatedBy).toBe(parent.userId)
    expect(repo.rows.size).toBe(1)
  })
})
