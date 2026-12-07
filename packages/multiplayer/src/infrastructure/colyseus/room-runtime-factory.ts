import { createHash } from 'node:crypto'
import {
  canonicalRulesBytes,
  type KernelSeed,
  type MultiplayerErrorCode,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { RoomAuthority } from '../../application/rooms/room-authority'
import type { OpenedRoom, RoomRuntimeStore } from '../../application/rooms/room-runtime.store'
import type { RoomArtifactSource } from '../../domain/ports/room-artifact-source.port'
import { RoomRefusal } from '../../domain/room-refusal'
import type { KernelProcessPool } from '../simulation/process-pool'

export interface RoomRuntime {
  opened: OpenedRoom
  authority: RoomAuthority
  onKernelLost(listener: (code: MultiplayerErrorCode) => void): () => void
}

/** Semente de cada rodada, só do servidor (o SDK nunca escolhe semente, regra ou motor). */
export function serverSeed(): KernelSeed {
  const words = crypto.getRandomValues(new Uint32Array(12))
  return {
    public: [words[0]!, words[1]!, words[2]!, words[3]!],
    private: [
      words[4]!,
      words[5]!,
      words[6]!,
      words[7]!,
      words[8]!,
      words[9]!,
      words[10]!,
      words[11]!,
    ],
  }
}

/**
 * Monta a sala de UMA reserva (MP-18): abre a sala no banco como processo dono, confere que o
 * kernel gravado na reserva é o kernel qualificado deste serviço, busca as regras do hash gravado
 * na fonte confiável e confere o hash canônico delas. Qualquer divergência recusa a sala inteira.
 */
export class RoomRuntimeFactory {
  constructor(
    private readonly deps: {
      store: RoomRuntimeStore
      artifacts: RoomArtifactSource
      pool: KernelProcessPool
    },
  ) {}

  async create(roomId: string): Promise<RoomRuntime> {
    const opened = await this.deps.store.open(roomId)
    const refuse = async (code: MultiplayerErrorCode, reason: string): Promise<never> => {
      await this.deps.store.close(opened.roomId, opened.generation, reason).catch(() => false)
      throw new RoomRefusal(code)
    }
    if (opened.kernelHash !== this.deps.pool.kernelHash)
      return refuse('PROTOCOL_MISMATCH', 'kernel-mismatch')
    const artifact = await this.deps.artifacts.rules({
      binding: opened.binding,
      rulesHash: opened.rulesHash,
    })
    if (!artifact.ok) return refuse('OWNERSHIP_UNRESOLVED', 'rules-unavailable')
    const rules = validateRules(artifact.rules)
    if (!rules.ok) return refuse('RULES_INVALID', 'rules-invalid')
    const hash = createHash('sha256').update(canonicalRulesBytes(rules.value)).digest('hex')
    if (hash !== opened.rulesHash) return refuse('RULES_INVALID', 'rules-mismatch')
    const kernels = this.deps.pool.forRoom({ roomId: opened.roomId, generation: opened.generation })
    const authority = new RoomAuthority({
      rules: artifact.rules,
      rulesHash: opened.rulesHash,
      kernelHash: opened.kernelHash,
      simulationId: opened.roomId,
      minimumPlayers: opened.manifest.minimumPlayers,
      processGeneration: opened.generation,
      kernels,
      seed: serverSeed,
    })
    return { opened, authority, onKernelLost: (listener) => kernels.onLost(listener) }
  }
}
