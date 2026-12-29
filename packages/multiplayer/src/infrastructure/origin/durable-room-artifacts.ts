import { createHash } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import { canonicalRulesBytes, validateRules } from '@sistemazero/core/multiplayer'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { CheckpointBlobStore } from '../../domain/ports/checkpoint-blob-store.port'
import { roomOriginKey } from '../persistence/drizzle/room-origin'
import { type JournalCipher, SealedBlobRefused } from '../storage/journal-cipher'
import {
  type SavedProjectArtifact,
  type SavedProjectArtifacts,
  sealedCopyProjectId,
} from './saved-project-artifacts'

/** O projeto salvo inteiro cabe (o Estúdio admite até ~32 MiB de materiais); com folga. */
const MAX_INFLATED_BYTES = 160 * 1024 * 1024

export class RoomArtifactUnavailable extends Error {
  constructor(readonly reason: 'missing' | 'mismatch' | 'key-unknown') {
    super(reason)
    this.name = 'RoomArtifactUnavailable'
  }
}

interface StoredArtifact {
  version: 1
  roomId: string
  originKey: string
  rulesHash: string
  rules: unknown
  saved: SavedProjectArtifact | null
}

/**
 * A cópia conferida do jogo de cada sala (6.5, MP-23), no armazenamento privado e cifrada: as
 * regras e o projeto e as regras da declaração que a sala entrega a quem tem lugar (projeto salvo
 * e publicação). A sala só abre depois de a cópia estar gravada e relida. A retomada em outro
 * processo, sem a memória do antigo, relê a cópia pela origem IMUTÁVEL gravada na sala e confere tudo de
 * novo: sala, origem, o hash canônico das regras (o mesmo da linha da sala) e o projeto da origem.
 */
export class DurableRoomArtifacts {
  constructor(
    private readonly deps: {
      blobs: CheckpointBlobStore
      cipher: JournalCipher
      saved: SavedProjectArtifacts
    },
  ) {}

  static key(roomId: string, rulesHash: string): string {
    return `rooms/${roomId.toLowerCase()}/artifact/${rulesHash}`
  }

  async persist(input: {
    roomId: string
    origin: RoomOrigin
    rulesHash: string
    rules: unknown
  }): Promise<void> {
    const key = DurableRoomArtifacts.key(input.roomId, input.rulesHash)
    if (await this.deps.blobs.get(key)) return
    const content: StoredArtifact = {
      version: 1,
      roomId: input.roomId.toLowerCase(),
      originKey: roomOriginKey(input.origin),
      rulesHash: input.rulesHash,
      rules: input.rules,
      saved: this.deps.saved.artifact(input.origin),
    }
    const sealed = this.deps.cipher.sealStandalone(
      new Uint8Array(gzipSync(Buffer.from(JSON.stringify(content)))),
      key,
    )
    await this.deps.blobs.put(key, sealed)
    const read = await this.deps.blobs.get(key)
    if (!read) throw new Error('A cópia das regras da sala não foi encontrada depois de gravada.')
    this.deps.cipher.openStandalone(read, key)
  }

  /** As regras conferidas da sala; o projeto volta à memória deste processo. */
  async load(input: {
    roomId: string
    origin: RoomOrigin
    rulesHash: string
    now: Date
  }): Promise<unknown> {
    const key = DurableRoomArtifacts.key(input.roomId, input.rulesHash)
    const stored = await this.deps.blobs.get(key)
    if (!stored) throw new RoomArtifactUnavailable('missing')
    let content: StoredArtifact
    try {
      const plain = this.deps.cipher.openStandalone(stored, key)
      const inflated = gunzipSync(plain, { maxOutputLength: MAX_INFLATED_BYTES })
      content = JSON.parse(inflated.toString('utf8'))
    } catch (error) {
      if (error instanceof SealedBlobRefused && error.reason === 'blob-key')
        throw new RoomArtifactUnavailable('key-unknown')
      throw new RoomArtifactUnavailable('mismatch')
    }
    const rules = validateRules(content?.rules)
    const hash = rules.ok
      ? createHash('sha256').update(canonicalRulesBytes(rules.value)).digest('hex')
      : null
    if (
      content?.version !== 1 ||
      content.roomId !== input.roomId.toLowerCase() ||
      content.originKey !== roomOriginKey(input.origin) ||
      content.rulesHash !== input.rulesHash ||
      hash !== input.rulesHash
    )
      throw new RoomArtifactUnavailable('mismatch')
    // As cópias seladas (o projeto salvo e o rascunho da aula da escola) e a publicação (MP-27)
    // voltam do mesmo jeito: o projeto conferido torna à memória deste processo, sem reler a fonte
    // (a retomada nunca pergunta ao studio-runtime nem ao armazenamento da escola). Na cópia selada,
    // o projeto ainda tem de ser o da origem (no rascunho da aula, o bloco). A publicação sem
    // projeto na cópia (fonte de regras externa, só nos testes) volta só com as regras.
    const projectId = sealedCopyProjectId(input.origin)
    if (projectId !== null || content.saved) {
      const saved = content.saved
      if (
        !saved ||
        saved.rulesHash !== input.rulesHash ||
        typeof saved.project?.id !== 'string' ||
        (projectId !== null && saved.project.id !== projectId)
      )
        throw new RoomArtifactUnavailable('mismatch')
      const hold = this.deps.saved.reserve(
        input.origin,
        saved,
        JSON.stringify(saved.project).length,
      )
      if (!hold) throw new RoomArtifactUnavailable('missing')
      hold.commit(input.now)
    }
    return content.rules
  }
}
