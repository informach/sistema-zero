import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  HubAccessCheckRequestSchema,
  ResolvedHubAccessCheckSchema,
} from '@sistemazero/core/hub-access'
import {
  AccessResolutionService,
  type Actor,
} from '../../src/application/access/access-resolution.service'
import { beginHubOperationAccess } from '../../src/domain/access/hub-operation-access'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../src/domain/identity/hub-actor-identity'
import type { Channel, Space } from '../../src/domain/space/space'
import { createHubAccessHttpGateway } from '../../src/infrastructure/gateways/hub-access-http.gateway'
import { FakeMembersGateway } from '../fakes/in-memory'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

function fixture(kind: 'child' | 'adult' = 'child') {
  const f = hubGeneralIdentityFixture(),
    original = f[kind](),
    operation = beginHubOperationAccess(original)
  const reply = (request: unknown) =>
    ResolvedHubAccessCheckSchema.parse({
      state: 'resolved',
      request,
      identity: original.identity,
      generationCreatedAt: original.generationCreatedAt,
      authorizerAccountId: original.authorizerAccountId,
      currentRole: original.currentRole,
      authorizationVersion: original.authorizationVersion,
      currentUserVersion: original.currentUserVersion,
      financialOrigin: original.financialOrigin,
      access: {
        granted: [],
        hasMaster: false,
        hasMasterKids: false,
        communities: [],
        clube: kind === 'child' ? true : null,
        fullPlan: true,
        familyTier: null,
        liveMural: 'unavailable',
        personalBand: kind === 'child' ? 'construtor' : null,
      },
      checkedAt: new Date(f.started).toISOString(),
      validUntil: new Date(f.started + 250).toISOString(),
    })
  return { ...f, original, operation, reply }
}

function communitySpace(id: string, audience: 'kids' | 'adult', at: Date): Space {
  return {
    id,
    version: 0,
    slug: `sala-${id}`,
    name: 'Sala',
    description: null,
    iconUrl: null,
    audience,
    accessConfig: {
      visibility: 'community_gated',
      courses: [],
      roles: [],
      communities: ['mesma-chave'],
    },
    requiresApproval: true,
    teaserWhenLocked: true,
    sortOrder: 0,
    status: 'active',
    wallKind: null,
    institution: null,
    createdAt: at,
    updatedAt: at,
  }
}

test('a comunidade adulta combina concessão do espaço e direito legado real, sem ampliar a licença familiar', async () => {
  const f = fixture('adult'),
    allowedId = randomUUID(),
    otherId = randomUUID(),
    members = new FakeMembersGateway(f.clock)
  let legacy = false
  const gateway = createHubAccessHttpGateway({
    baseUrl: 'http://members',
    internalToken: 'private-token',
    clock: f.clock,
    fetchImpl: async (_url, init) => {
      const request = HubAccessCheckRequestSchema.parse(JSON.parse(String(init.body))),
        frame = f.reply(request)
      return Response.json({
        ...frame,
        access: {
          ...frame.access,
          communities: legacy ? ['mesma-chave'] : [],
          profileSpaces: (request.communityTargets ?? []).map((target) => ({
            spaceId: target.spaceId,
            readRefs: target.spaceId === allowedId ? target.readRefs : [],
            publishRefs: [],
          })),
        },
      })
    },
  })
  const actor: Actor = {
      learningActor: f.original.actor,
      currentIdentity: f.operation.context,
      currentAccess: f.operation.access,
      userId: f.same,
      accountId: f.same,
      displayName: 'Titular',
      profilePublic: false,
      role: 'customer',
      status: 'active',
      privileged: false,
      institutions: [],
      kidsContext: false,
    },
    service = new AccessResolutionService(members, undefined, undefined, gateway),
    a = communitySpace(allowedId, 'adult', f.clock()),
    b = communitySpace(otherId, 'adult', f.clock())
  expect(await service.canAccessSpace(actor, a)).toBe(true)
  expect(await service.canInteractSpace(actor, a)).toBe(false)
  expect(await service.canAccessSpace(actor, b)).toBe(false)
  legacy = true
  expect(await service.canAccessSpace(actor, b)).toBe(true)
  expect(await service.canInteractSpace(actor, b)).toBe(true)
  expect(members.calls).toBe(0)
})

test('o Hub não transfere a concessão entre espaços ou da leitura para publicação e não consulta o plano do responsável', async () => {
  const f = hubGeneralIdentityFixture(randomUUID(), { allocated: true }),
    original = f.child(),
    operation = beginHubOperationAccess(original)
  expect(
    original.identity.kind === 'learner_profile' &&
      original.identity.creatorAccountSnapshotId === null,
  ).toBe(true)
  const allowedId = randomUUID(),
    otherId = randomUUID(),
    members = new FakeMembersGateway()
  members.mastersKids.add(f.authorizer)
  let publish = false
  const gateway = createHubAccessHttpGateway({
    baseUrl: 'http://members',
    internalToken: 'private-token',
    clock: f.clock,
    fetchImpl: async (_url, init) => {
      const request = HubAccessCheckRequestSchema.parse(JSON.parse(String(init.body)))
      return Response.json(
        ResolvedHubAccessCheckSchema.parse({
          state: 'resolved',
          request,
          identity: original.identity,
          generationCreatedAt: original.generationCreatedAt,
          authorizerAccountId: original.authorizerAccountId,
          currentRole: original.currentRole,
          authorizationVersion: original.authorizationVersion,
          currentUserVersion: original.currentUserVersion,
          financialOrigin: original.financialOrigin,
          checkedAt: new Date(f.started).toISOString(),
          validUntil: new Date(f.started + 1500).toISOString(),
          access: {
            granted: [],
            communities: [],
            hasMaster: false,
            hasMasterKids: false,
            fullPlan: false,
            familyTier: null,
            clube: true,
            liveMural: 'unavailable',
            personalBand: 'construtor',
            profileSpaces: (request.communityTargets ?? []).map((target) => ({
              spaceId: target.spaceId,
              readRefs: target.spaceId === allowedId ? target.readRefs : [],
              publishRefs: publish && target.spaceId === allowedId ? target.publishRefs : [],
            })),
          },
        }),
      )
    },
  })
  const actor: Actor = {
    learningActor: original.actor,
    currentIdentity: operation.context,
    currentAccess: operation.access,
    userId: f.same,
    accountId: f.authorizer,
    displayName: 'Aprendiz',
    profilePublic: false,
    role: 'aluno',
    status: 'active',
    privileged: false,
    institutions: [],
    kidsContext: true,
  }
  // Junção: o cache de acesso saiu do serviço na staging remota (425699a8e).
  const service = new AccessResolutionService(members, undefined, undefined, gateway)
  const space = (id: string): Space => communitySpace(id, 'kids', f.clock())
  const a = space(allowedId),
    b = space(otherId)
  expect(await service.canAccessSpace(actor, a)).toBe(true)
  expect(await service.canInteractSpace(actor, a)).toBe(false)
  expect(await service.canAccessSpace(actor, b)).toBe(false)
  const listed = await service.resolveSpaceVisibility(actor, [a, b])
  expect(listed.map((item) => [item.accessible, item.canInteract])).toEqual([
    [true, false],
    [false, false],
  ])
  const channel: Channel = {
    id: randomUUID(),
    version: 0,
    spaceId: a.id,
    slug: 'restrito',
    name: 'Restrito',
    topic: null,
    accessConfig: {
      visibility: 'community_gated',
      courses: [],
      roles: [],
      communities: ['outra-chave'],
    },
    postingPolicy: 'members',
    requiresApproval: true,
    sortOrder: 0,
    status: 'active',
    segment: null,
    createdAt: f.clock(),
    updatedAt: f.clock(),
  }
  expect(await service.canAccessChannel(actor, a, channel)).toBe(false)
  publish = true
  expect(await service.canInteractSpace(actor, a)).toBe(true)
  expect(await service.canInteractChannel(actor, a, channel)).toBe(false)
  expect(await service.filterVisibleChannels(actor, a, [channel])).toHaveLength(0)
  expect(members.calls).toBe(0)
})
test('RPC privado correlaciona ator/refs e o recurso estreita a mesma janela observada pelo SQL', async () => {
  const f = fixture()
  const gateway = createHubAccessHttpGateway({
    baseUrl: 'http://members',
    internalToken: 'private-token',
    clock: f.clock,
    fetchImpl: async (url, init) => {
      expect(url.pathname).toBe('/members/internal/hub-access-check')
      expect(init.cache).toBe('no-store')
      expect(new Headers(init.headers).has('authorization')).toBe(false)
      const request = HubAccessCheckRequestSchema.parse(JSON.parse(String(init.body)))
      expect(request.actor).toEqual(f.original.actor)
      expect(request.courseRefs).toEqual(['a', 'b'])
      return Response.json(f.reply(request))
    },
  })
  const lease = await gateway.checkAccessForActor(
    f.original.actor,
    ['b', 'a'],
    [],
    f.operation.context,
  )
  expect(f.operation.access.accept(lease).liveMural).toBe('unavailable')
  expect(f.operation.context.validUntil).toBe(new Date(f.started + 250).toISOString())
  f.setTime(f.started + 250)
  expect(() => f.operation.context.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
  f.setTime(f.started)
  expect(() => f.operation.context.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
})
test('fonte não adota eco divergente, liveMural omitido/inválido nem erro HTTP como recusa factual', async () => {
  for (const changed of ['missing', 'invalid', 'echo', 'http']) {
    const f = fixture(),
      gateway = createHubAccessHttpGateway({
        baseUrl: 'http://members',
        internalToken: 'private-token',
        clock: f.clock,
        fetchImpl: async (_url, init) => {
          const request = JSON.parse(String(init.body)),
            frame = f.reply(request)
          if (changed === 'http')
            return Response.json({ state: 'denied', request }, { status: 503 })
          if (changed === 'missing') {
            const { liveMural: _removed, ...access } = frame.access
            return Response.json({ ...frame, access })
          }
          if (changed === 'invalid')
            return Response.json({ ...frame, access: { ...frame.access, liveMural: true } })
          return Response.json({
            ...frame,
            request: { ...frame.request, communityRefs: ['other'] },
          })
        },
      })
    const error = await gateway
      .checkAccessForActor(f.original.actor, [], [], f.operation.context)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(error).toBeInstanceOf(HubActorIdentityUnavailableError)
  }
  const f = fixture(),
    gateway = createHubAccessHttpGateway({
      baseUrl: 'http://members',
      internalToken: 'private-token',
      clock: f.clock,
      fetchImpl: async (_url, init) =>
        Response.json({ state: 'denied', request: JSON.parse(String(init.body)) }),
    })
  expect(
    await gateway.checkAccessForActor(f.original.actor, [], [], f.operation.context).then(
      () => null,
      (error: unknown) => error,
    ),
  ).toBeInstanceOf(HubActorIdentityDeniedError)
})
test('resposta estruturalmente válida não pode trocar origem/geração/família do ator original', async () => {
  const f = fixture(),
    request = HubAccessCheckRequestSchema.parse({
      purpose: 'hub_access_check_v1',
      actor: f.original.actor,
      courseRefs: [],
      communityRefs: [],
    })
  const scope = ResolvedHubAccessCheckSchema.parse({
    ...f.reply(request),
    generationCreatedAt: '2020-01-01T00:00:00.000001Z',
  })
  expect(() => f.operation.access.accept({ scope, assertCurrent: () => f.started })).toThrow(
    HubActorIdentityUnavailableError,
  )
  expect(() => f.operation.context.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
})
test('licença normal do Mural permanece válida com fonte live indisponível; não usa RPC legado', async () => {
  const f = fixture(),
    members = new FakeMembersGateway(f.clock)
  members.getLiveMuralAccess = async () => {
    throw Error('RPC legado não deve ser chamado')
  }
  const gateway = createHubAccessHttpGateway({
    baseUrl: 'http://members',
    internalToken: 'private-token',
    clock: f.clock,
    fetchImpl: async (_url, init) => {
      const request = HubAccessCheckRequestSchema.parse(JSON.parse(String(init.body))),
        frame = f.reply(request)
      return Response.json({
        ...frame,
        access: {
          ...frame.access,
          communities: request.communityRefs.filter((ref) => ref === 'mural-dos-criadores'),
        },
      })
    },
  })
  const actor: Actor = {
    learningActor: f.original.actor,
    currentIdentity: f.operation.context,
    currentAccess: f.operation.access,
    userId: f.same,
    accountId: f.authorizer,
    displayName: 'Criança',
    profilePublic: false,
    role: 'aluno',
    status: 'active',
    privileged: false,
    institutions: [],
    kidsContext: true,
  }
  const service = new AccessResolutionService(members, undefined, undefined, gateway)
  const space: Space = {
    id: f.same,
    version: 0,
    slug: 'mural-dos-criadores',
    name: 'Mural',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: {
      visibility: 'community_gated',
      courses: [],
      roles: [],
      communities: ['mural-dos-criadores'],
    },
    requiresApproval: true,
    teaserWhenLocked: true,
    sortOrder: 0,
    status: 'active',
    wallKind: null,
    institution: null,
    createdAt: f.clock(),
    updatedAt: f.clock(),
  }
  expect(await service.canAccessSpace(actor, space)).toBe(true)
  expect(await service.canInteractSpace(actor, space)).toBe(true)
  f.operation.context.assertCurrent()
})

test('redirect307 não encaminha token privado nem SID para outro destino', async () => {
  const f = fixture()
  let secondCalls = 0
  const second = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch: () => {
      secondCalls++
      return Response.json({})
    },
  })
  const first = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch: () =>
      new Response(null, {
        status: 307,
        headers: { location: `http://127.0.0.1:${second.port}/capture` },
      }),
  })
  try {
    const gateway = createHubAccessHttpGateway({
      baseUrl: `http://127.0.0.1:${first.port}`,
      internalToken: 'private-token',
      clock: f.clock,
    })
    expect(
      await gateway.checkAccessForActor(f.original.actor, [], [], f.operation.context).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(HubActorIdentityUnavailableError)
    expect(secondCalls).toBe(0)
  } finally {
    await first.stop(true)
    await second.stop(true)
  }
})
