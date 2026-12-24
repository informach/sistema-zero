import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { SavedProjectRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { RoomService } from '../../src/application/rooms/room.service'
import type { MultiplayerActor } from '../../src/domain/actor'
import type {
  RoomOriginResolution,
  RoomOriginResolver,
} from '../../src/domain/ports/room-origin-resolver.port'
import { RoomRefusal } from '../../src/domain/room-refusal'
import { RoomOriginRouter } from '../../src/infrastructure/origin/room-origin.router'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { publicationRequest, testCapacity } from '../helpers/room-service'

/** Um banco que nunca conecta: as recusas daqui acontecem antes de qualquer consulta. */
const unreachable = drizzle(postgres('postgres://ninguem@127.0.0.1:9/nenhum', { max: 1 }))

function team(role = 'admin'): MultiplayerActor {
  const id = randomUUID()
  return { subjectId: id, accountId: id, role, delegatedSession: false }
}

const savedRequest: SavedProjectRoomRequest = {
  kind: 'saved-project',
  projectId: '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF',
  revision: 7,
  audience: 'kids',
  receipt: {
    protocol: 'studio-sealed-v1',
    nonce: randomUUID(),
    requirements: { envelopeVersion: 2, projectFormat: 3, materials: 'legacy' },
    gzipSha256: 'a'.repeat(64),
    jsonSha256: 'b'.repeat(64),
    manifestBytes: 100,
  },
  source: { storageKey: 'creations/x/studio/y/seals/n/sealed/project.gz', url: 'https://r2/x' },
  parts: [],
}

/** Guarda o que chegou à fonte e recusa: assim a ordem das conferências fica visível. */
class RecordingResolver implements RoomOriginResolver {
  readonly seen: unknown[] = []
  constructor(private readonly answer: RoomOriginResolution) {}
  async resolve(input: { origin: unknown }) {
    this.seen.push(input.origin)
    return this.answer
  }
}

function service(resolver: RoomOriginResolver) {
  return new RoomService({
    capacity: testCapacity(),
    db: unreachable,
    policy: new ConstructionTeamPolicy(),
    origins: resolver,
    clock: () => new Date('2026-12-08T12:00:00.000Z'),
    processId: randomUUID(),
  })
}

async function refusal(work: Promise<unknown>): Promise<string> {
  try {
    await work
  } catch (error) {
    if (error instanceof RoomRefusal) return error.code
    throw error
  }
  throw new Error('aceitou o que devia recusar')
}

const key = 'chave-de-teste-00000001'

/** Pins com a forma errada: caminho, query, tamanho, token, prazo e campos. */
function pinVariants() {
  const pin = publicationRequest({ publicationId: randomUUID() }).pin
  const base = 'https://studio-runtime.test'
  const token = `${'s'.repeat(24)}.${'Q'.repeat(43)}`
  return [
    { ...pin, sourceUrl: `${base}/v1/room-leases/${token}` },
    { ...pin, leaseUrl: `${base}/v1/room-sources/${token}` },
    { ...pin, sourceUrl: `${base}/v1/room-sources/${token}?x=1` },
    { ...pin, sourceUrl: `${base}/v1/room-sources/${token}#x` },
    { ...pin, sourceUrl: `https://a:b@studio-runtime.test/v1/room-sources/${token}` },
    { ...pin, sourceUrl: `${base}/v1/room-sources/curto` },
    { ...pin, sourceUrl: `${base}/v1/room-sources/${token}/a` },
    { ...pin, sourceUrl: `ftp://studio-runtime.test/v1/room-sources/${token}` },
    { ...pin, sourceUrl: `${base}/v1/room-sources/${'s'.repeat(4100)}.${'Q'.repeat(43)}` },
    { ...pin, sourceHash: 'F'.repeat(64) },
    { ...pin, roomId: 'sala-1' },
    { ...pin, leaseUntil: 0 },
    { ...pin, extra: true },
  ]
}

describe('a origem da sala é um tipo explícito no pedido de criação', () => {
  test('o corpo antigo (publicationId solto), tipo desconhecido e campos a mais são recusados antes da fonte', async () => {
    const resolver = new RecordingResolver({ ok: false, reason: 'PUBLICATION_HIDDEN' })
    const rooms = service(resolver)
    for (const origin of [
      undefined,
      { publicationId: randomUUID() },
      { kind: 'remix', projectId: 'p' },
      { ...savedRequest, extra: 1 },
      { ...savedRequest, revision: 0 },
      { ...savedRequest, projectId: '../outro' },
      { kind: 'publication', publicationId: 'nao-uuid' },
      // MP-27: a publicação sem a revisão presa ou sem o pin é a forma antiga.
      { kind: 'publication', publicationId: randomUUID() },
      { kind: 'publication', publicationId: randomUUID(), revision: 'c'.repeat(64) },
      { ...publicationRequest({ publicationId: randomUUID() }), revision: 'r1' },
      { ...publicationRequest({ publicationId: randomUUID() }), extra: 1 },
      { ...publicationRequest({ publicationId: randomUUID() }), audience: 'escola' },
      ...pinVariants().map((pin) => ({
        ...publicationRequest({ publicationId: randomUUID() }),
        pin,
      })),
    ])
      expect(
        await refusal(
          // O pedido cru da borda: a forma só é conhecida depois da conferência.
          rooms.create(team(), { origin, idempotencyKey: key }),
        ),
      ).toBe('RULES_INVALID')
    expect(resolver.seen).toEqual([])
  })

  test('as duas formas válidas chegam à fonte como vieram', async () => {
    const resolver = new RecordingResolver({ ok: false, reason: 'PUBLICATION_HIDDEN' })
    const rooms = service(resolver)
    const publication = publicationRequest({ publicationId: randomUUID() })
    expect(await refusal(rooms.create(team(), { origin: savedRequest, idempotencyKey: key }))).toBe(
      'PUBLICATION_HIDDEN',
    )
    expect(await refusal(rooms.create(team(), { origin: publication, idempotencyKey: key }))).toBe(
      'PUBLICATION_HIDDEN',
    )
    expect(resolver.seen).toEqual([savedRequest, publication])
  })

  test('publicação pedida numa revisão antiga não escolhe o que o servidor roda', async () => {
    const binding = {
      publicationId: randomUUID(),
      revision: 'b'.repeat(64),
      accountId: randomUUID(),
      profileId: randomUUID(),
      audience: 'kids' as const,
      ownershipVersion: 1,
      space: { kind: 'public' as const, id: null },
    }
    const rooms = service(
      new RecordingResolver({
        ok: true,
        room: {
          origin: { kind: 'publication', binding },
          ownershipReceiptHash: 'd'.repeat(64),
          manifest: {
            formatVersion: 1,
            mode: 'cooperative',
            enabledModes: ['cooperative'],
            minimumPlayers: 2,
            engine: {
              engineId: 'game-2d',
              language: 'javascript',
              engineVersion: '1.0.0',
              adapterVersion: '1.0.0',
              engineHash: 'c'.repeat(64),
              protocolVersion: 1,
            },
            rulesHash: 'a'.repeat(64),
            kernelHash: 'b'.repeat(64),
            protocolVersion: 1,
            limitsVersion: 1,
          },
        },
      }),
    )
    expect(
      await refusal(
        rooms.create(team(), {
          origin: publicationRequest(binding, { revision: 'a'.repeat(64) }),
          idempotencyKey: key,
        }),
      ),
    ).toBe('PROTOCOL_MISMATCH')
  })

  test('MP-27: sala de projeto salvo nunca leva o lease de um pin', async () => {
    const actor = team()
    const manifest = {
      formatVersion: 1,
      mode: 'cooperative',
      enabledModes: ['cooperative'],
      minimumPlayers: 2,
      engine: {
        engineId: 'game-2d',
        language: 'javascript',
        engineVersion: '1.0.0',
        adapterVersion: '1.0.0',
        engineHash: 'c'.repeat(64),
        protocolVersion: 1,
      },
      rulesHash: 'a'.repeat(64),
      kernelHash: 'b'.repeat(64),
      protocolVersion: 1,
      limitsVersion: 1,
    } as const
    const rooms = service(
      new RecordingResolver({
        ok: true,
        room: {
          origin: {
            kind: 'saved-project',
            projectId: savedRequest.projectId,
            revision: savedRequest.revision,
            sourceHash: savedRequest.receipt.jsonSha256,
            accountId: actor.accountId,
            profileId: actor.subjectId,
            audience: 'kids',
          },
          ownershipReceiptHash: null,
          manifest,
          artifactLease: {
            url: publicationRequest({ publicationId: randomUUID() }).pin.leaseUrl,
            roomKey: randomUUID(),
            leaseUntil: new Date('2026-12-09T12:00:00.000Z'),
          },
        },
      }),
    )
    expect(await refusal(rooms.create(actor, { origin: savedRequest, idempotencyKey: key }))).toBe(
      'PROTOCOL_MISMATCH',
    )
  })

  test('na produção, nenhuma das duas origens abre sem a fonte configurada', async () => {
    const router = new RoomOriginRouter({})
    const actor = team()
    const at = new Date()
    expect(await router.resolve({ actor, origin: savedRequest, now: at })).toEqual({
      ok: false,
      reason: 'OWNERSHIP_UNRESOLVED',
    })
    expect(
      await router.resolve({
        actor,
        origin: publicationRequest({ publicationId: randomUUID() }),
        now: at,
      }),
    ).toEqual({ ok: false, reason: 'OWNERSHIP_UNRESOLVED' })
  })
})

describe('quem abre a sala do projeto salvo: só a equipe, e só o próprio autor', () => {
  const policy = new ConstructionTeamPolicy()
  const at = new Date()
  const savedOf = (actor: MultiplayerActor): RoomOrigin => ({
    kind: 'saved-project',
    projectId: 'p1',
    revision: 1,
    sourceHash: 'a'.repeat(64),
    accountId: actor.accountId,
    profileId: actor.subjectId,
    audience: 'kids',
  })

  test('o autor da equipe abre; outra pessoa da equipe não abre a sala do projeto alheio', async () => {
    const author = team()
    expect(
      (await policy.authorizeRoom({ actor: author, origin: savedOf(author), now: at })).allowed,
    ).toBe(true)
    expect(await policy.authorizeRoom({ actor: team(), origin: savedOf(author), now: at })).toEqual(
      { allowed: false, reason: 'HOSTING_UNAVAILABLE' },
    )
  })

  test('quem não é da equipe e sessão em nome de outro não abrem nem entram', async () => {
    const customer = team('customer')
    expect(
      await policy.authorizeRoom({ actor: customer, origin: savedOf(customer), now: at }),
    ).toEqual({ allowed: false, reason: 'HOSTING_UNAVAILABLE' })
    const delegated = { ...team(), delegatedSession: true }
    expect(
      await policy.authorizeRoom({ actor: delegated, origin: savedOf(delegated), now: at }),
    ).toEqual({ allowed: false, reason: 'HOSTING_UNAVAILABLE' })
    const author = team()
    const room = { roomId: randomUUID(), origin: savedOf(author), hostProfileId: author.subjectId }
    // Outra pessoa da equipe entra como jogadora; quem não é da equipe, não.
    expect((await policy.authorizeSeat({ actor: team(), room, now: at })).allowed).toBe(true)
    expect(await policy.authorizeSeat({ actor: customer, room, now: at })).toEqual({
      allowed: false,
      reason: 'SPACE_FORBIDDEN',
    })
  })
})
