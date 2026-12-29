import { createHash } from 'node:crypto'
import {
  canonicalRulesBytes,
  type KernelSeed,
  type MultiplayerErrorCode,
  validateRules,
} from '@sistemazero/core/multiplayer'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import {
  RoomJournalWriter,
  VolatileDurability,
} from '../../application/recovery/checkpoint.service'
import { type LoadedJournal, loadJournal } from '../../application/recovery/replay-journal.service'
import { RecoveryMismatch, RoomAuthority } from '../../application/rooms/room-authority'
import type { OpenedRoom, RoomRuntimeStore } from '../../application/rooms/room-runtime.store'
import type { RoomDurability } from '../../domain/ports/checkpoint.port'
import type { CheckpointBlobStore } from '../../domain/ports/checkpoint-blob-store.port'
import type { RoomArtifactSource } from '../../domain/ports/room-artifact-source.port'
import { RoomRefusal } from '../../domain/room-refusal'
import type { DurableRoomArtifacts } from '../origin/durable-room-artifacts'
import type { KernelLostListener, KernelProcessPool } from '../simulation/process-pool'
import type { JournalCipher } from '../storage/journal-cipher'

export interface RoomRuntime {
  opened: OpenedRoom
  /** Instante de antes da abertura no banco: a posse conta daqui (relógio do processo). */
  openedAt: number
  authority: RoomAuthority
  /** O diário durável desta sala nesta geração (6.5); sem armazenamento privado, volátil. */
  durability: RoomDurability
  /** A sala voltou por retomada (6.5): os jogadores reconectam com admissão nova. */
  recovered: boolean
  /** MP-58: a dimensão do jogo (o orçamento de CPU por tick é 2 ms no 2D e 5 ms no 3D). */
  dimension: '2d' | '3d'
  /**
   * O processo do kernel desta sala caiu. `culprit`: a rodada desta sala era a que estava em voo
   * (travou ou derrubou o processo); senão, a sala é vizinha e pode retomar (`restoreKernel`).
   */
  onKernelLost(listener: KernelLostListener): () => void
  /**
   * MP-18: a sala vizinha de um processo do kernel que caiu volta a jogar NESTE processo e nesta
   * geração: uma autoridade nova, com o kernel restaurado do último checkpoint num processo do pool
   * que está de pé e o diário durável repetido conferindo cada hash (o mesmo caminho da retomada
   * da 6.5, sem eleição: a posse no banco continua desta sala). Quem chama já gravou no diário
   * tudo o que a autoridade antiga calculou. Sem armazenamento privado, não há de onde voltar.
   */
  restoreKernel(): Promise<RoomAuthority>
}

/** O armazenamento privado da retomada (6.5). Sem ele, nada é durável e a sala não volta. */
export interface RoomRecoveryStorage {
  blobs: CheckpointBlobStore
  cipher: JournalCipher
  artifacts: DurableRoomArtifacts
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
      pool: Pick<KernelProcessPool, 'kernelHash' | 'forRoom'>
      recovery?: RoomRecoveryStorage
      clock?: () => Date
      /** Depois de cada checkpoint gravado (6.5b: a compactação do diário da sala). */
      afterCheckpoint?: (roomId: string) => void
    },
  ) {}

  async create(roomId: string): Promise<RoomRuntime> {
    const openedAt = performance.now()
    const opened = await this.deps.store.open(roomId)
    try {
      return await this.#assemble(opened, openedAt)
    } catch (error) {
      // Qualquer falha depois de abrir no banco fecha a sala na hora (slot e vaga voltam).
      await this.deps.store
        .close(opened.roomId, opened.generation, 'create-failed')
        .catch(() => false)
      throw error instanceof RoomRefusal ? error : new RoomRefusal('SERVICE_UNAVAILABLE')
    }
  }

  async #assemble(opened: OpenedRoom, openedAt: number): Promise<RoomRuntime> {
    const refuse = async (code: MultiplayerErrorCode, reason: RoomCloseReason): Promise<never> => {
      await this.deps.store.close(opened.roomId, opened.generation, reason).catch(() => false)
      throw new RoomRefusal(code)
    }
    if (opened.kernelHash !== this.deps.pool.kernelHash)
      return refuse('PROTOCOL_MISMATCH', 'kernel-mismatch')
    const artifact = await this.deps.artifacts.rules({
      origin: opened.origin,
      rulesHash: opened.rulesHash,
    })
    if (!artifact.ok) return refuse('OWNERSHIP_UNRESOLVED', 'rules-unavailable')
    const verdict = rulesVerdict(artifact.rules, opened.rulesHash)
    if (verdict !== 'ok')
      return refuse('RULES_INVALID', verdict === 'invalid' ? 'rules-invalid' : 'rules-mismatch')
    // A cópia conferida do jogo fica no armazenamento privado ANTES de a sala abrir: a retomada
    // em outro processo não depende da memória deste.
    try {
      await this.deps.recovery?.artifacts.persist({
        roomId: opened.roomId,
        origin: opened.origin,
        rulesHash: opened.rulesHash,
        rules: artifact.rules,
      })
    } catch {
      return refuse('SERVICE_UNAVAILABLE', 'artifact-unavailable')
    }
    return this.#build(opened, openedAt, artifact.rules, 0, false)
  }

  /**
   * A retomada (6.5) desta sala neste processo, na geração nova já eleita: as regras relidas da
   * cópia conferida (pela origem imutável da sala), o kernel restaurado do checkpoint e o diário
   * repetido com os hashes conferidos. Qualquer divergência é erro: quem chamou fecha a sala.
   */
  async resume(input: {
    opened: OpenedRoom
    openedAt: number
    journal: LoadedJournal
    durableSeq: number
  }): Promise<RoomRuntime> {
    const { opened } = input
    const recovery = this.deps.recovery
    if (!recovery) throw new RoomRefusal('RECOVERY_FAILED')
    if (opened.kernelHash !== this.deps.pool.kernelHash) throw new RoomRefusal('PROTOCOL_MISMATCH')
    const rules = await recovery.artifacts.load({
      roomId: opened.roomId,
      origin: opened.origin,
      rulesHash: opened.rulesHash,
      now: (this.deps.clock ?? (() => new Date()))(),
    })
    if (rulesVerdict(rules, opened.rulesHash) !== 'ok') throw new RoomRefusal('RULES_INVALID')
    const runtime = this.#build(opened, input.openedAt, rules, input.durableSeq, true)
    try {
      runtime.authority.rememberConfirmed(input.journal.operations)
      if (input.journal.snapshot)
        await runtime.authority.restoreFrom(
          input.journal.snapshot,
          input.journal.kernel,
          input.journal.frames,
        )
    } catch (error) {
      await runtime.authority.dispose()
      throw error
    }
    return runtime
  }

  #build(
    opened: OpenedRoom,
    openedAt: number,
    rules: unknown,
    durableSeq: number,
    recovered: boolean,
  ): RoomRuntime {
    const kernels = this.deps.pool.forRoom({ roomId: opened.roomId, generation: opened.generation })
    const recovery = this.deps.recovery
    const durability: RoomDurability = recovery
      ? new RoomJournalWriter({
          roomId: opened.roomId,
          generation: opened.generation,
          rulesHash: opened.rulesHash,
          kernelHash: opened.kernelHash,
          store: this.deps.store,
          blobs: recovery.blobs,
          cipher: recovery.cipher,
          durableSeq,
          now: () => performance.now(),
          ...(this.deps.afterCheckpoint ? { afterCheckpoint: this.deps.afterCheckpoint } : {}),
        })
      : new VolatileDurability()
    const authorityFor = () =>
      new RoomAuthority({
        rules,
        rulesHash: opened.rulesHash,
        kernelHash: opened.kernelHash,
        simulationId: opened.roomId,
        minimumPlayers: opened.manifest.minimumPlayers,
        processGeneration: opened.generation,
        kernels,
        seed: serverSeed,
      })
    const store = this.deps.store
    return {
      opened,
      openedAt,
      authority: authorityFor(),
      durability,
      recovered,
      dimension: (rules as { dimension?: unknown }).dimension === '3d' ? '3d' : '2d',
      onKernelLost: (listener) => kernels.onLost(listener),
      async restoreKernel() {
        if (!recovery || !durability.durable) throw new RoomRefusal('RECOVERY_FAILED')
        const journal = await loadJournal({
          roomId: opened.roomId,
          rulesHash: opened.rulesHash,
          kernelHash: opened.kernelHash,
          rows: await store.journalRows(opened.roomId),
          blobs: recovery.blobs,
          cipher: recovery.cipher,
        })
        const restored = authorityFor()
        try {
          restored.rememberConfirmed(journal.operations)
          if (journal.snapshot)
            await restored.restoreFrom(journal.snapshot, journal.kernel, journal.frames)
          // A autoridade nova tem de chegar exatamente onde o diário durável desta sala está.
          if (restored.seq !== durability.durableSeq) throw new RecoveryMismatch('kernel-restore')
        } catch (error) {
          await restored.dispose()
          throw error
        }
        return restored
      },
    }
  }
}

/** As regras validam e o hash canônico delas é o gravado na sala. */
function rulesVerdict(rules: unknown, rulesHash: string): 'ok' | 'invalid' | 'mismatch' {
  const parsed = validateRules(rules)
  if (!parsed.ok) return 'invalid'
  return createHash('sha256').update(canonicalRulesBytes(parsed.value)).digest('hex') === rulesHash
    ? 'ok'
    : 'mismatch'
}
