import { randomUUID } from 'node:crypto'
import { type PublicationBinding, parseMultiplayerManifest } from '@sistemazero/core/multiplayer'
import type {
  PublicationRoomRequest,
  RoomOriginRequest,
} from '@sistemazero/multiplayer-client/room-protocol'
import { type CapacityNode, CapacityPolicy } from '../../src/application/operations/capacity-policy'
import { RoomService } from '../../src/application/rooms/room.service'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import type {
  RoomOriginResolution,
  RoomOriginResolver,
} from '../../src/domain/ports/room-origin-resolver.port'
import { RoomRefusal } from '../../src/domain/room-refusal'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import type { MultiplayerRig } from './rig'

export function teamActor(role = 'admin'): MultiplayerActor {
  const id = randomUUID()
  return { subjectId: id, accountId: id, role, delegatedSession: false }
}

/** A revisão ativa das publicações de teste (SHA-256 em hex, como a do studio-runtime). */
export const PUBLISHED_REVISION = 'e'.repeat(64)

/**
 * O pedido de sala de uma publicação (MP-27) como o BFF manda: a revisão presa e o pin que o
 * studio-runtime assinou. Nas fontes de TESTE, só o id e a revisão contam; o pin tem a forma certa.
 */
export function publicationRequest(
  publication: { publicationId: string; revision?: string; audience?: 'kids' | 'adult' },
  overrides: Partial<PublicationRoomRequest> = {},
): PublicationRoomRequest {
  const token = (seed: string) => `${seed.repeat(24)}.${'Q'.repeat(43)}`
  return {
    kind: 'publication',
    publicationId: publication.publicationId,
    revision: publication.revision ?? PUBLISHED_REVISION,
    audience: publication.audience ?? 'kids',
    pin: {
      roomId: randomUUID(),
      sourceHash: 'f'.repeat(64),
      sourceUrl: `https://studio-runtime.test/v1/room-sources/${token('s')}`,
      leaseUrl: `https://studio-runtime.test/v1/room-leases/${token('l')}`,
      leaseUntil: Date.now() + 24 * 60 * 60 * 1000,
    },
    ...overrides,
  }
}

export function publicationBinding(overrides: Partial<PublicationBinding> = {}) {
  return {
    publicationId: randomUUID(),
    revision: PUBLISHED_REVISION,
    accountId: randomUUID(),
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
    ...overrides,
  } satisfies PublicationBinding
}

const manifest = (() => {
  const parsed = parseMultiplayerManifest({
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
  })
  if (!parsed.ok) throw new Error('Manifesto de teste inválido.')
  return parsed.value
})()

/**
 * Fonte de publicação de TESTE: devolve o vínculo cadastrado aqui, como a fonte confiável faria.
 * Não decide direito (isso é da `HostingPolicy` real) e não conta nada: limites vêm do SQL.
 */
export class RegisteredPublications implements RoomOriginResolver {
  private readonly items = new Map<string, PublicationBinding>()
  register(binding: PublicationBinding) {
    this.items.set(binding.publicationId, binding)
    return binding
  }
  async resolve(input: {
    origin: { kind: string; publicationId?: string }
  }): Promise<RoomOriginResolution> {
    const binding =
      input.origin.kind === 'publication' && input.origin.publicationId
        ? this.items.get(input.origin.publicationId)
        : undefined
    if (!binding) return { ok: false, reason: 'PUBLICATION_HIDDEN' }
    return {
      ok: true,
      room: {
        origin: { kind: 'publication', binding },
        ownershipReceiptHash: 'd'.repeat(64),
        manifest,
      },
    }
  }
}

/**
 * A capacidade dos testes que não são de capacidade (MP-54): folgada, porque o banco compartilhado
 * entre arquivos guarda salas de outros testes. Os testes de capacidade usam banco isolado e a
 * política de verdade com o teto que querem provar.
 */
export function testCapacity(
  options: { activeRooms?: number; node?: Partial<CapacityNode> } = {},
): { policy: CapacityPolicy; node: () => CapacityNode } {
  const policy = new CapacityPolicy({
    activeRooms: options.activeRooms ?? 1_000_000,
    basis: 'provisional',
    certifiedRooms: null,
  })
  const node: CapacityNode = { state: 'ready', roomSlots: 1_000_000, memory: null, ...options.node }
  return { policy, node: () => node }
}

/**
 * Fonte de TESTE do rascunho da aula da escola (Multiplayer na escola): devolve o rascunho do aluno
 * da sessão do crachá, como a fonte confiável faria depois de conferir as chaves e os bytes. Fora
 * da sessão do crachá, recusa como a fonte real.
 */
export class RegisteredSchoolDrafts implements RoomOriginResolver {
  /** A turma de agora de cada aluno (a fonte real pergunta ao serviço das escolas). */
  constructor(private readonly classOf: (profileId: string) => string | null = () => null) {}
  request(overrides: { lessonId?: string; blockId?: string; revision?: number } = {}) {
    return {
      kind: 'school-lesson-draft' as const,
      lessonId: overrides.lessonId ?? randomUUID(),
      blockId: overrides.blockId ?? randomUUID(),
      revision: overrides.revision ?? 1,
      generationCreatedAt: '2026-12-05T12:00:00.123456Z',
      source: { url: 'https://ugc.test/rascunho' },
      parts: [],
    }
  }
  async resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: RoomOriginRequest
  }): Promise<RoomOriginResolution> {
    const { actor, origin } = input
    if (origin.kind !== 'school-lesson-draft') return { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }
    if (!actor.school) return { ok: false, reason: 'HOSTING_UNAVAILABLE' }
    const classId = this.classOf(actor.subjectId.toLowerCase())
    if (!classId) return { ok: false, reason: 'SPACE_FORBIDDEN' }
    return {
      ok: true,
      room: {
        origin: {
          kind: 'school-lesson-draft',
          institutionId: actor.school.institutionId,
          classId,
          lessonId: origin.lessonId.toLowerCase(),
          blockId: origin.blockId.toLowerCase(),
          revision: origin.revision,
          sourceHash: 'e'.repeat(64),
          profileId: actor.subjectId.toLowerCase(),
        },
        ownershipReceiptHash: null,
        manifest,
      },
    }
  }
}

export function roomService(
  rig: MultiplayerRig,
  options: {
    publications?: RoomOriginResolver
    policy?: HostingPolicy
    clock?: () => Date
    /** O processo dono das salas criadas (o mesmo do `RoomRuntimeStore` que as abre). */
    processId?: string
    capacity?: ReturnType<typeof testCapacity>
    observe?: ConstructorParameters<typeof RoomService>[0]['observe']
  } = {},
) {
  return new RoomService({
    capacity: options.capacity ?? testCapacity(),
    ...(options.observe ? { observe: options.observe } : {}),
    db: rig.db.orm,
    policy: options.policy ?? new ConstructionTeamPolicy(),
    origins: options.publications ?? new RegisteredPublications(),
    clock: options.clock ?? rig.clock.now,
    processId: options.processId ?? randomUUID(),
  })
}

export const key = () => `k-${randomUUID()}`

/** Recusa tipada sem o matcher assíncrono profundo do Bun (ver sql-error.ts). */
export async function refusalCode(operation: Promise<unknown>): Promise<string> {
  try {
    await operation
  } catch (error) {
    if (error instanceof RoomRefusal) return error.code
    throw error
  }
  throw new Error('O serviço aceitou uma operação que deveria recusar.')
}
