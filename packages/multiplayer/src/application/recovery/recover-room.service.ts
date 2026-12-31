import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import type { CheckpointBlobStore } from '../../domain/ports/checkpoint-blob-store.port'
import { RoomRefusal } from '../../domain/room-refusal'
import type {
  RoomRuntime,
  RoomRuntimeFactory,
} from '../../infrastructure/colyseus/room-runtime-factory'
import { errorLogFields } from '../../infrastructure/observability/error-fields'
import { RoomArtifactUnavailable } from '../../infrastructure/origin/durable-room-artifacts'
import type { JournalCipher } from '../../infrastructure/storage/journal-cipher'
import type { RoomRightsService } from '../rooms/room-rights.service'
import type { RoomRuntimeStore } from '../rooms/room-runtime.store'
import { RecoveryRefusal } from './checkpoint.service'
import { loadJournal } from './replay-journal.service'

/** O contrato da MP-23: a sala voltou nesta geração, ou fechou com motivo. */
export interface RecoveryResult {
  status: 'restored' | 'closed'
  generation: number
  /** Ações confirmadas da sala (o cursor durável). */
  cursor: number
}

/**
 * Retomada de uma sala cujo processo dono caiu (6.5, MP-23). Elege este processo com geração
 * nova (CAS no banco; o antigo, se voltar, não grava mais nada), relê a cópia conferida das regras
 * pela origem imutável da sala, restaura o checkpoint, repete o diário conferindo cada hash e só
 * então reabre a sala (`lobby`/`running`) e a entrega ao Colyseus deste processo. Os jogadores
 * voltam pela borda com admissão nova. Falhou ou passou do prazo: a sala fecha com motivo.
 */
export class RoomRecoveryService {
  constructor(
    private readonly deps: {
      store: RoomRuntimeStore
      factory: Pick<RoomRuntimeFactory, 'resume'>
      /**
       * O kernel deste processo (6.6): sala presa a outro kernel não é eleita aqui (nem convertida);
       * fica para um nó da mesma versão, ou fecha no prazo com `recovery-expired`.
       */
      kernelHash: string
      blobs: CheckpointBlobStore
      cipher: JournalCipher
      /** Abre a sala retomada no Colyseus deste processo. */
      adopt(runtime: RoomRuntime): Promise<void>
      /**
       * MP-23/MP-25: antes de reabrir, a sala confere o direito do autor de novo (revogação ou
       * retirada durante a queda) e grava o prazo novo. Sem ele, só o prazo guardado vale.
       */
      rights?: Pick<RoomRightsService, 'recheck'>
      /** O relógio de parede dos direitos (o mesmo da sala aberta). */
      wallClock?: () => number
      /**
       * MP-23: o relógio do serviço, o mesmo que grava o diário (`durableAt`): quanto tempo a sala
       * ficou fora do ar é medido nele, para a vez em tempo real não parar durante a queda.
       */
      clock?: () => Date
      log?: (event: string, details?: Record<string, unknown>) => void
    },
  ) {}

  async recoverRoom(roomId: string, expectedGeneration: number): Promise<RecoveryResult> {
    const log = this.deps.log ?? (() => {})
    const openedAt = performance.now()
    const owned = await this.deps.store.ownership(roomId)
    if (owned && owned.kernelHash !== this.deps.kernelHash) {
      if (await this.deps.store.expireRecovery(roomId, expectedGeneration)) {
        log('room.recovery_closed', { roomId, reason: 'recovery-expired' })
        return { status: 'closed', generation: expectedGeneration, cursor: 0 }
      }
      throw new RoomRefusal('PROTOCOL_MISMATCH')
    }
    const claim = await this.deps.store.claimRecovery(roomId, expectedGeneration)
    if (claim.kind === 'busy') throw new RoomRefusal('STALE_GENERATION')
    if (claim.kind === 'closed') {
      log('room.recovery_closed', { roomId, reason: claim.reason })
      return { status: 'closed', generation: claim.generation, cursor: claim.cursor }
    }
    let { opened } = claim
    const closed = async (reason: RoomCloseReason): Promise<RecoveryResult> => {
      await this.deps.store.failRecovery(opened.roomId, opened.generation, reason)
      log('room.recovery_closed', { roomId, reason })
      return { status: 'closed', generation: opened.generation, cursor: claim.durableCursor }
    }
    // O tempo do direito não parou durante a queda: passou do fim, a sala não reabre.
    const wall = (this.deps.wallClock ?? Date.now)()
    if (opened.accessEnd !== null && opened.accessEnd.getTime() <= wall)
      return closed('access-ended')
    // Revogado ou com a publicação retirada durante a queda (aviso perdido com o processo):
    // confere antes de reabrir, e fecha pelo motivo do fim.
    // O processo novo nunca herda privilégios de equipe sem reconfirmá-los no Auth.
    if (opened.teamPreview && !this.deps.rights) return closed('access-ended')
    if (this.deps.rights) {
      const rights = await this.deps.rights.recheck(opened)
      if (opened.teamPreview && rights.kind === 'unavailable') return closed('access-ended')
      if (rights.kind === 'denied') return closed(rights.reason)
      if (rights.kind === 'allowed')
        opened = { ...opened, accessEnd: rights.accessEnd, recheckAt: rights.recheckAt }
    }
    let runtime: RoomRuntime
    try {
      const rows = await this.deps.store.journalRows(opened.roomId)
      const journal = await loadJournal({
        roomId: opened.roomId,
        rulesHash: opened.rulesHash,
        kernelHash: opened.kernelHash,
        rows,
        blobs: this.deps.blobs,
        cipher: this.deps.cipher,
      })
      runtime = await this.deps.factory.resume({
        opened,
        openedAt,
        journal,
        durableSeq: claim.durableSeq,
      })
      // A vez em tempo real não parou durante a queda (MP-23): anda o tempo fora do ar, antes de
      // alguém voltar. Os quadros vão ao diário; a sala os grava assim que reabre.
      const outageMs =
        rows.durableAt === null
          ? 0
          : (this.deps.clock ?? (() => new Date()))().getTime() - rows.durableAt.getTime()
      try {
        for (const report of await runtime.authority.catchUpTurn(outageMs))
          if (report.journal) runtime.durability.record(report.journal)
      } catch (error) {
        await runtime.authority.dispose()
        throw error
      }
    } catch (error) {
      log('room.recovery_failed', {
        roomId,
        ...errorLogFields(error),
        reason: (error as { reason?: unknown }).reason ?? null,
      })
      // Chave fora do anel: o motivo diz qual (girar a chave sem manter a anterior perde a sala).
      const keyUnknown =
        (error instanceof RecoveryRefusal || error instanceof RoomArtifactUnavailable) &&
        error.reason === 'key-unknown'
      return closed(keyUnknown ? 'recovery-key-unknown' : 'recovery-failed')
    }
    const status = runtime.authority.status === 'lobby' ? 'lobby' : 'running'
    if (!(await this.deps.store.finishRecovery(opened.roomId, opened.generation, status))) {
      await runtime.authority.dispose()
      log('room.recovery_closed', { roomId, reason: 'recovery-expired' })
      return { status: 'closed', generation: opened.generation, cursor: claim.durableCursor }
    }
    try {
      await this.deps.adopt(runtime)
    } catch {
      await runtime.authority.dispose()
      await this.deps.store.close(opened.roomId, opened.generation, 'recovery-failed')
      return { status: 'closed', generation: opened.generation, cursor: claim.durableCursor }
    }
    log('room.recovered', { roomId, generation: opened.generation, seq: runtime.authority.seq })
    return { status: 'restored', generation: opened.generation, cursor: claim.durableCursor }
  }
}
