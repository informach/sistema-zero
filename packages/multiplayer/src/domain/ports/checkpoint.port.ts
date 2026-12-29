import type {
  KernelFrame,
  KernelSeed,
  PlayerSlot,
  PublicState,
} from '@sistemazero/core/multiplayer'

/**
 * Um quadro do diário da sala (6.5, MP-23): o frame canônico exato que o kernel recebeu, a posição
 * no diário (`seq`, que só cresce na sala inteira, em todas as rodadas e gerações), a rodada, quem
 * ocupa cada vaga e o hash público que o kernel devolveu. A retomada repete o quadro e confere o
 * hash: o mesmo estado que a sala teria sem a queda, ou nada.
 */
export interface JournalFrame {
  seq: number
  round: number
  frame: KernelFrame
  /** Quem ocupa cada lugar (inclusive quem ainda espera entrar no kernel). */
  occupants: [PlayerSlot, string][]
  /** Dono de cada vaga que existe no kernel quando o quadro foi montado. */
  owners: [PlayerSlot, string][]
  publicHash: string
}

/**
 * O que a autoridade guarda num checkpoint (além do checkpoint do kernel): o bastante para seguir
 * a mesma partida em outro processo. As filas de mensagens ainda não confirmadas não entram: nada
 * delas recebeu ACK.
 */
export interface AuthoritySnapshot {
  status: 'lobby' | 'running' | 'paused'
  round: number
  seq: number
  roster: PlayerSlot[]
  pendingJoins: PlayerSlot[]
  pendingLeaves: PlayerSlot[]
  rejoin: PlayerSlot[]
  occupants: [PlayerSlot, string][]
  seats: [PlayerSlot, number][]
  seatOwner: [PlayerSlot, string][]
  epochs: [PlayerSlot, number][]
  cursor: number
  lastServerSeq: [PlayerSlot, number][]
  lastTimeout: string | null
  /** A semente da rodada (a privada também): o checkpoint do kernel só abre com ela. */
  seed: KernelSeed | null
  /** Com quem a rodada abriu no kernel. */
  players: PlayerSlot[]
  hostSlot: PlayerSlot | null
  state: PublicState | null
}

/**
 * A durabilidade de UMA sala (6.5, MP-23), vista pela sala do Colyseus. O diário guarda os quadros
 * na ordem; `commit` só resolve quando tudo o que foi anotado até ali está no armazenamento
 * privado E no banco (com a posse conferida na mesma transação). A sala só confirma (ACK, placar,
 * resultado) depois de `commit`. O checkpoint é do retrato tirado num ponto do diário.
 */
export type CheckpointCapture = () => Promise<{
  snapshot: AuthoritySnapshot
  kernel: Uint8Array | null
}>

export interface RoomDurability {
  /** Há armazenamento privado: sem ele, nada é durável e o checkpoint nem é tirado. */
  readonly durable: boolean
  /** Anota o quadro (memória); o lote vai ao banco no próximo `commit` ou na descarga periódica. */
  record(frame: JournalFrame): void
  /** Grava tudo o que foi anotado; falha deixa os quadros para a próxima tentativa. */
  commit(): Promise<void>
  /**
   * Enfileira a captura ANTES de aguardá-la, depois grava o checkpoint e o diário até ele.
   * Um commit posterior espera também a captura; falha preserva o último checkpoint bom; o
   * `required` (troca de rodada ou de estado da sala) fica pendente e os quadros depois dele
   * esperam por ele.
   */
  checkpoint(capture: CheckpointCapture, required?: boolean): Promise<void>
  /**
   * Espera o checkpoint periódico em voo terminar (gravado ou falho), sem começar outro. A
   * drenagem (MP-24) chama antes de soltar a posse: o envio ao R2 corre fora da fila do diário, e
   * um checkpoint que terminasse depois da soltura seria recusado (`room.checkpoint_failed` na
   * staging, 25/12) e deixaria um objeto órfão no R2.
   */
  settle(): Promise<void>
  /** Última posição do diário confirmada no banco. */
  readonly durableSeq: number
  /** Desde quando há quadro anotado e ainda não durável (relógio do processo); `null` se nenhum. */
  readonly pendingSince: number | null
  /**
   * MP-58: desde quando a cauda do diário no banco tem quadro durável que nenhum checkpoint cobre
   * (relógio do processo); `null` quando o último checkpoint cobre tudo. A cauda só cresce enquanto
   * o checkpoint não avança (R2 fora ou lento): a sala confere esta idade para a retomada repetir
   * pouco e caber no orçamento de 60 s.
   */
  readonly tailSince: number | null
}
