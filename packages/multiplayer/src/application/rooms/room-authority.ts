import {
  type ConfirmedSnapshot,
  decodeActionValues,
  type KernelCommand,
  type KernelEvent,
  type KernelFrame,
  type KernelInput,
  type KernelSeed,
  MULTIPLAYER_LIMITS_V1 as limits,
  type MultiplayerErrorCode,
  multiplayerActionChannel,
  type PlayerSlot,
  type PublicState,
  validateRules,
} from '@sistemazero/core/multiplayer'
import type {
  RoomCommandMessage,
  RoomInputMessage,
} from '@sistemazero/multiplayer-client/room-protocol'
import type { AuthoritySnapshot, JournalFrame } from '../../domain/ports/checkpoint.port'
import {
  type RoomKernel,
  RoomKernelError,
  type RoomKernelFactory,
  type RoomKernelStep,
} from '../../domain/ports/room-kernel.port'
import { projectRecipients } from './recipient-projection'

/**
 * A autoridade de UMA sala online (MP-18): monta o frame canônico de cada tick, roda o kernel e
 * projeta o estado de cada vaga. As regras de montagem são as MESMAS da sala local do Estúdio
 * (`studio/.../simulator/controller.ts`, provado pelo teste de paridade):
 * - no máximo um controle por vaga, o de maior `seq` que chegou, dentro da janela de 60 ticks;
 * - comandos com cursor global e sequencial, na ordem de chegada, no máximo 32 por frame;
 * - eventos de saída, entrada e fim de vez na ordem em que a sala os decide, com a época certa.
 *
 * Com a sala pausada, nada anda e ninguém cai: o movimento guarda só o último pedido de cada vaga,
 * e a ação espera na fila (limitada por `maxPendingCommandsPerRoom`) até o próximo tick.
 *
 * O que NÃO existe aqui: rede, banco, identidade e prazo. A sala do Colyseus diz qual vaga mandou
 * cada mensagem; o processo do kernel impõe os prazos.
 */

/**
 * MP-58: quantas ações recentes a sala lembra para não enquadrar a mesma duas vezes. Um reenvio só
 * acontece na volta da conexão (prazo de 60 s); no ritmo máximo da sala (5 ações por segundo por
 * pessoa, 4 pessoas), 4.096 ações cobrem mais de 3 minutos. A retomada carrega as mesmas últimas.
 */
export const FRAMED_OPERATIONS_KEPT = 4096

/** Janela de rebobinar autorizada pelo broker (200 ms = 6 ticks), como na sala local. */
export const REWIND_WINDOW_TICKS = Math.floor(
  (limits.competitiveRewindMs * limits.authoritativeHz) / 1000,
)
const INPUT_WINDOW_TICKS = limits.authoritativeHz * 2
/** Teto de comandos num frame do kernel (`KernelFrame.commands`, maxItems 32). */
export const FRAME_COMMAND_LIMIT = 32
const PLAYER_SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

export type AuthorityStatus = 'lobby' | 'running' | 'paused' | 'failed' | 'disposed'

export interface AuthorityConfig {
  rules: unknown
  rulesHash: string
  kernelHash: string
  simulationId: string
  minimumPlayers: number
  processGeneration: number
  kernels: RoomKernelFactory
  /** Semente de cada rodada, escolhida pelo servidor. Nunca vem do cliente. */
  seed: () => KernelSeed
}

export interface Delivery {
  slot: PlayerSlot
  seatEpoch: number
  /** Dono da vaga no kernel: a sala entrega só a ele (nunca a quem ocupa o lugar depois). */
  occupant: string
  snapshot: ConfirmedSnapshot
  /** A vaga recebeu efeito ou resultado próprio neste tick: entrega sem esperar o ritmo. */
  urgent: boolean
}

export interface TickReport {
  tick: number
  deliveries: Delivery[]
  joined: { slot: PlayerSlot; seatEpoch: number }[]
  left: { slot: PlayerSlot; seatEpoch: number }[]
  joinRefused: { slot: PlayerSlot; code: MultiplayerErrorCode }[]
  /** O quadro deste tick para o diário durável (6.5); a abertura da rodada vai no checkpoint. */
  journal: JournalFrame | null
  /** As ações que entraram neste quadro: o ACK de cada uma sai só depois do diário durável. */
  commands: { occupant: string; operationId: string }[]
  /**
   * O tick tem efeito que não pode sumir nem duplicar (ação, efeito, resultado, entrada ou saída):
   * a sala só entrega o estado e confirma depois que o diário até ele ficou durável.
   */
  irreversible: boolean
  /** MP-58: o tempo do passo dentro do kernel (ms), quando o kernel o informa. */
  kernelWorkMs?: number
  /** MP-58: a CPU do passo no processo do kernel (ms). */
  kernelCpuMs?: number
}

/** Resposta à ação recebida: entrou na fila, já espera, ou já está confirmada (reenvio). */
export type CommandReceipt = 'queued' | 'waiting' | 'confirmed'

/** O perfil do ocupante (`perfil:época`); o diário deduplica a ação por perfil, como o banco. */
export const occupantProfile = (occupant: string) => occupant.split(':')[0] ?? occupant
const operationKey = (occupant: string, operationId: string) =>
  `${occupantProfile(occupant)}|${operationId.toLowerCase()}`

export type AuthorityRefusal =
  | 'WRONG_STATUS'
  | 'STALE_GENERATION'
  | 'RULES_INVALID'
  | 'RATE_LIMITED'

interface UplinkInput {
  kind: 'input'
  input: KernelInput
}
interface UplinkCommand {
  kind: 'command'
  slot: PlayerSlot
  seatEpoch: number
  command: Omit<RoomCommandMessage, 'viewTick'>
  viewTick: number
}
type Uplink = UplinkInput | UplinkCommand

export type { AuthoritySnapshot, JournalFrame }

/** A retomada não reproduz a partida confirmada (checkpoint ou diário divergente). */
export class RecoveryMismatch extends Error {
  constructor(readonly reason: string) {
    super(reason)
    this.name = 'RecoveryMismatch'
  }
}

export class AuthorityError extends Error {
  constructor(readonly code: AuthorityRefusal | 'NOT_ENOUGH_PLAYERS' | 'PLAYER_LIMIT') {
    super(code)
    this.name = 'AuthorityError'
  }
}

export class RoomAuthority {
  #status: AuthorityStatus = 'lobby'
  #failure: MultiplayerErrorCode | null = null
  #round = 0
  readonly #roster = new Set<PlayerSlot>()
  readonly #pendingJoins = new Set<PlayerSlot>()
  readonly #pendingLeaves = new Set<PlayerSlot>()
  /** Vagas que jogam na rodada, com a época do kernel. */
  readonly #seats = new Map<PlayerSlot, number>()
  #kernel: RoomKernel | null = null
  #state: PublicState | null = null
  #cursor = 0
  #lastServerSeq = new Map<PlayerSlot, number>()
  /** O movimento (ação do canal de movimento) que cada vaga usou por último num quadro. */
  #lastMovement = new Map<PlayerSlot, string>()
  #uplink: Uplink[] = []
  #backlog: UplinkCommand[] = []
  #lastTimeout: string | null = null
  /**
   * Época de cada vaga. O estado público só lista as vagas ocupadas, então a sala guarda a das
   * vazias: começa em 1 e sobe a cada saída aceita, como no kernel e na sala local.
   */
  #epochs = new Map<PlayerSlot, number>(PLAYER_SLOTS.map((slot) => [slot, 1]))
  #staleInputs = 0
  /** Uma operação por vez, em fila: começo, passo e recomeço esperam a anterior terminar. */
  #queue: Promise<unknown> = Promise.resolve()
  /** Começo ou recomeço em curso: quem entra ou sai nessa janela é tratado sem perder ninguém. */
  #transition: 'starting' | 'restarting' | null = null
  /** Quem ocupa cada lugar (perfil e época do banco, decididos pela sala). */
  readonly #occupants = new Map<PlayerSlot, string>()
  /** Lugares com troca de ocupante: o novo entra só depois de a saída do antigo valer no kernel. */
  readonly #rejoin = new Set<PlayerSlot>()
  /** Dono de cada vaga que existe no kernel (muda só quando o kernel aceita entrada ou saída). */
  readonly #seatOwner = new Map<PlayerSlot, string>()
  readonly #validRules: ReturnType<typeof validateRules>
  /** Posição do diário da sala: sobe a cada quadro e a cada troca de rodada, nunca volta. */
  #seq = 0
  #roundSeed: KernelSeed | null = null
  #roundPlayers: PlayerSlot[] = []
  #roundHost: PlayerSlot | null = null
  /**
   * Ações que já entraram num quadro (perfil|operação → posição), as mais recentes. MP-58: o mapa
   * guardava TODAS as ações da vida da sala (o soak de 5 h 30 cresceu cerca de 120 MB por hora);
   * agora guarda as últimas `FRAMED_OPERATIONS_KEPT`, na ordem em que entraram.
   */
  readonly #framed = new Map<string, number>()
  #durableSeq = 0

  constructor(private readonly config: AuthorityConfig) {
    this.#validRules = validateRules(config.rules)
    if (!this.#validRules.ok) throw new RoomKernelError('RULES_INVALID')
    if (![2, 3, 4].includes(config.minimumPlayers)) throw new RoomKernelError('RULES_INVALID')
  }

  get status(): AuthorityStatus {
    return this.#status
  }
  get failure(): MultiplayerErrorCode | null {
    return this.#failure
  }
  get round(): number {
    return this.#round
  }
  get tick(): number {
    return this.#state?.tick ?? 0
  }
  get state(): PublicState | null {
    return this.#state ? structuredClone(this.#state) : null
  }
  get players(): PlayerSlot[] {
    return this.#state ? [...this.#state.players] : [...this.#roster].sort()
  }
  get staleInputs(): number {
    return this.#staleInputs
  }
  get seq(): number {
    return this.#seq
  }
  get durableSeq(): number {
    return this.#durableSeq
  }

  /** O diário ficou durável até `seq`: o reenvio de uma ação até ali é confirmado na hora. */
  markDurable(seq: number): void {
    this.#durableSeq = Math.max(this.#durableSeq, Math.min(seq, this.#seq))
  }

  /** Ações já confirmadas em outra geração (do diário no banco): reenvio não entra de novo. */
  rememberConfirmed(entries: readonly { profileId: string; operationId: string }[]): void {
    for (const entry of entries)
      this.#frame(`${entry.profileId.toLowerCase()}|${entry.operationId.toLowerCase()}`, 0)
  }

  /** Anota a ação como enquadrada e esquece as mais antigas além do teto (ordem de entrada). */
  #frame(key: string, seq: number) {
    this.#framed.delete(key)
    this.#framed.set(key, seq)
    while (this.#framed.size > FRAMED_OPERATIONS_KEPT) {
      const oldest = this.#framed.keys().next().value
      if (oldest === undefined) break
      this.#framed.delete(oldest)
    }
  }
  /** Comandos que chegaram e ainda não foram para um frame. */
  get queuedCommands(): number {
    return this.#backlog.length + this.#uplink.filter((item) => item.kind === 'command').length
  }
  queuedInputs(slot: PlayerSlot): number {
    return this.#uplink.filter((item) => item.kind === 'input' && item.input.playerSlot === slot)
      .length
  }
  /** A vaga joga na rodada e a época é a dela: a sala do Colyseus usa para ligar a conexão. */
  seatEpoch(slot: PlayerSlot): number | null {
    return this.#seats.get(slot) ?? null
  }
  inRoster(slot: PlayerSlot): boolean {
    return this.#roster.has(slot) || this.#pendingJoins.has(slot)
  }

  #alive() {
    if (this.#status === 'disposed' || this.#status === 'failed')
      throw new AuthorityError('WRONG_STATUS')
  }

  #epochOf(slot: PlayerSlot): number {
    return (
      this.#state?.seatEpochs.find((item) => item.playerSlot === slot)?.epoch ??
      this.#epochs.get(slot) ??
      1
    )
  }

  /** O controle ou a ação existe nas regras, é de entrada e tem os valores no formato delas. */
  #validAction(action: string, values: readonly number[]): boolean {
    const rules = this.#validRules
    const definition = rules.ok
      ? rules.value.actions.find((item) => item.id === action && item.trigger === 'input')
      : undefined
    return definition !== undefined && decodeActionValues(definition.arguments, values).ok
  }

  /** A vaga no kernel deste ocupante, se ele já tem uma. */
  seatOf(occupantId: string): { slot: PlayerSlot; seatEpoch: number } | null {
    for (const [slot, owner] of this.#seatOwner) {
      if (owner !== occupantId) continue
      const seatEpoch = this.#seats.get(slot)
      return seatEpoch === undefined ? null : { slot, seatEpoch }
    }
    return null
  }

  /** Quem ocupa o lugar, como a sala o identificou. */
  occupant(slot: PlayerSlot): string | null {
    return this.#occupants.get(slot) ?? null
  }

  #lobbyLike(): boolean {
    return (
      (this.#status === 'lobby' && this.#transition !== 'starting') ||
      this.#transition === 'restarting'
    )
  }

  /** Entrada sem identidade própria: o mesmo ocupante de antes, ou um novo pelo número do lugar. */
  join(slot: PlayerSlot): void {
    this.occupy(slot, this.#occupants.get(slot) ?? `slot:${slot}`)
  }

  /**
   * O lugar passa a ser deste ocupante. O mesmo ocupante (reconexão) não muda nada. Um ocupante
   * novo num lugar que o antigo ainda tem no kernel nunca herda a vaga: o antigo sai (evento de
   * saída) e o novo entra depois, com a época nova, pela janela segura do kernel.
   */
  occupy(slot: PlayerSlot, occupantId: string): void {
    this.#alive()
    if (!PLAYER_SLOTS.includes(slot)) throw new AuthorityError('RULES_INVALID')
    const current = this.#occupants.get(slot)
    const held = this.#roster.has(slot) || this.#pendingJoins.has(slot)
    if (current === occupantId && held) return
    if (!held && this.#roster.size + this.#pendingJoins.size >= limits.playersPerRoom)
      throw new AuthorityError('PLAYER_LIMIT')
    this.#occupants.set(slot, occupantId)
    if (this.#lobbyLike()) {
      this.#roster.add(slot)
      return
    }
    if (this.#roster.has(slot) || this.#seats.has(slot)) {
      // O antigo ainda está no kernel (ou entra com o começo em curso): sai primeiro.
      this.#pendingLeaves.add(slot)
      this.#rejoin.add(slot)
      return
    }
    this.#pendingJoins.add(slot)
  }

  leave(slot: PlayerSlot): void {
    if (this.#status === 'disposed') return
    this.#occupants.delete(slot)
    this.#rejoin.delete(slot)
    if (this.#pendingJoins.delete(slot)) return
    if (!this.#roster.has(slot)) return
    if (this.#lobbyLike() || this.#status === 'failed') this.#roster.delete(slot)
    else this.#pendingLeaves.add(slot)
  }

  #requireSeat(slot: PlayerSlot, seatEpoch: number) {
    if (this.#status !== 'running' && this.#status !== 'paused')
      throw new AuthorityError('WRONG_STATUS')
    // Como na sala local: a vaga vale até a saída ser aceita no kernel; depois, nada dela entra.
    if (this.#seats.get(slot) !== seatEpoch) throw new AuthorityError('STALE_GENERATION')
  }

  receiveInput(slot: PlayerSlot, seatEpoch: number, message: RoomInputMessage): void {
    this.#requireSeat(slot, seatEpoch)
    if (!this.#validAction(message.action, message.values))
      throw new AuthorityError('RULES_INVALID')
    const input: KernelInput = {
      playerSlot: slot,
      seatEpoch,
      seq: message.seq,
      tick: message.tick,
      action: message.action,
      values: [...message.values],
    }
    if (this.#status === 'paused') {
      // Pausada, a sala só não avança: o movimento fica como o último pedido para o próximo tick.
      this.#uplink = this.#uplink.filter(
        (item) => item.kind !== 'input' || item.input.playerSlot !== slot,
      )
      this.#uplink.push({ kind: 'input', input })
      return
    }
    if (this.queuedInputs(slot) >= limits.maxQueuedInputsPerPlayer)
      throw new AuthorityError('RATE_LIMITED')
    this.#uplink.push({ kind: 'input', input })
  }

  /** A definição da ação de entrada, se ela vai pelo canal de movimento (só efeitos `control`). */
  #movementAction(action: string) {
    const rules = this.#validRules
    const definition = rules.ok
      ? rules.value.actions.find((item) => item.id === action && item.trigger === 'input')
      : undefined
    return definition && multiplayerActionChannel(definition) === 'movement' ? definition : null
  }

  /**
   * MP-39 a 43: a conexão da vaga caiu e o lugar espera a volta. O controle grava a velocidade e a
   * física a conserva até o próximo controle; a soltura da seta que a pessoa mandou logo antes de
   * cair pode ter ido junto com o socket morto (a tela só descobre a queda depois), e o personagem
   * correria sozinho a queda inteira. A sala solta por ela o movimento que a vaga usou por último
   * (todos os valores zero: a mesma soltura que a tela manda ao soltar as teclas), com a sequência
   * acima de tudo o que a vaga já mandou. Na volta, a tela reenvia a intenção que ainda vale.
   */
  releaseMovement(slot: PlayerSlot): void {
    if (this.#status !== 'running' && this.#status !== 'paused') return
    const seatEpoch = this.#seats.get(slot)
    if (seatEpoch === undefined || !this.#state) return
    const queued = this.#uplink.flatMap((item) =>
      item.kind === 'input' && item.input.playerSlot === slot ? [item.input] : [],
    )
    // Sem movimento conhecido da vaga (a retomada só refaz os quadros depois do checkpoint), o
    // único movimento das regras é o que ela pode estar segurando.
    const movements = this.#validRules.ok
      ? this.#validRules.value.actions.filter((item) => this.#movementAction(item.id))
      : []
    const action =
      queued.findLast((input) => this.#movementAction(input.action))?.action ??
      this.#lastMovement.get(slot) ??
      (movements.length === 1 ? movements[0]?.id : undefined)
    const definition = action ? this.#movementAction(action) : null
    if (!definition) return
    const values = definition.arguments.map(() => 0)
    if (!decodeActionValues(definition.arguments, values).ok) return
    const seq =
      Math.max(this.#lastServerSeq.get(slot) ?? 0, ...queued.map((input) => input.seq)) + 1
    // A soltura vale sobre o que a vaga ainda tinha na fila (no quadro, a maior sequência vence).
    this.#uplink = this.#uplink.filter(
      (item) => item.kind !== 'input' || item.input.playerSlot !== slot,
    )
    this.#uplink.push({
      kind: 'input',
      input: {
        playerSlot: slot,
        seatEpoch,
        seq,
        tick: this.#state.tick,
        action: definition.id,
        values,
      },
    })
  }

  /**
   * `queued` quando a ação entrou na fila; `waiting` quando é um reenvio da que ainda não ficou
   * durável (o ACK sai quando ficar); `confirmed` quando ela já está no diário durável.
   */
  receiveCommand(slot: PlayerSlot, seatEpoch: number, message: RoomCommandMessage): CommandReceipt {
    this.#requireSeat(slot, seatEpoch)
    if (!this.#validAction(message.action, message.values))
      throw new AuthorityError('RULES_INVALID')
    const owner = this.#seatOwner.get(slot)
    const framedAt = owner ? this.#framed.get(operationKey(owner, message.operationId)) : undefined
    if (framedAt !== undefined) return framedAt <= this.#durableSeq ? 'confirmed' : 'waiting'
    const queued = (item: Uplink) =>
      item.kind === 'command' &&
      item.slot === slot &&
      item.seatEpoch === seatEpoch &&
      item.command.operationId === message.operationId
    if (this.#uplink.some(queued) || this.#backlog.some(queued)) return 'waiting'
    // Pausada ou não, a ação espera na fila limitada; a cheia recusa sem derrubar ninguém.
    if (this.queuedCommands >= limits.maxPendingCommandsPerRoom)
      throw new AuthorityError('RATE_LIMITED')
    const { viewTick, ...command } = message
    this.#uplink.push({
      kind: 'command',
      slot,
      seatEpoch,
      command: { ...command, values: [...command.values] },
      viewTick,
    })
    return 'queued'
  }

  pause(): void {
    if (this.#status !== 'running') throw new AuthorityError('WRONG_STATUS')
    this.#status = 'paused'
    // O último pedido de movimento de cada vaga vale; os anteriores não chegam ao kernel.
    const latest = new Map<PlayerSlot, number>()
    this.#uplink.forEach((item, index) => {
      if (item.kind === 'input') latest.set(item.input.playerSlot, index)
    })
    this.#uplink = this.#uplink.filter(
      (item, index) => item.kind !== 'input' || latest.get(item.input.playerSlot) === index,
    )
  }

  resume(): void {
    if (this.#status !== 'paused') throw new AuthorityError('WRONG_STATUS')
    this.#status = 'running'
  }

  /** Em fila: a operação espera a anterior (nunca recusa por estar ocupada). */
  #serialized<T>(task: () => Promise<T>): Promise<T> {
    const run = this.#queue.then(task, task)
    this.#queue = run.catch(() => undefined)
    return run
  }

  #fail(error: unknown): never {
    this.#failure = error instanceof RoomKernelError ? error.code : ('SERVICE_UNAVAILABLE' as const)
    this.#status = 'failed'
    const kernel = this.#kernel
    this.#kernel = null
    kernel?.dispose().catch(() => undefined)
    throw error instanceof RoomKernelError ? error : new RoomKernelError('SERVICE_UNAVAILABLE')
  }

  #recipients(
    result: RoomKernelStep,
    recipients: readonly { slot: PlayerSlot; seatEpoch: number }[],
  ): Map<PlayerSlot, ConfirmedSnapshot> {
    // A projeção lê só o estado público, o privado de cada destinatário, efeitos e resultados. O
    // frame autoritativo bruto fica no processo do kernel e nunca chega aqui. O público é conferido
    // uma vez por tick, não uma por destinatário (MP-58).
    return projectRecipients(
      result,
      {
        simulationId: this.config.simulationId,
        processGeneration: this.config.processGeneration,
        kernelHash: this.config.kernelHash,
        rulesHash: this.config.rulesHash,
      },
      recipients,
    )
  }

  /** Abre a rodada no kernel com quem está na sala e dá a cada um o primeiro estado confirmado. */
  start(): Promise<TickReport> {
    this.#alive()
    return this.#serialized(async () => {
      if (this.#status !== 'lobby') throw new AuthorityError('WRONG_STATUS')
      if (this.#roster.size < this.config.minimumPlayers)
        throw new AuthorityError('NOT_ENOUGH_PLAYERS')
      const players = [...this.#roster].sort()
      this.#transition = 'starting'
      const seed = this.config.seed()
      let kernel: RoomKernel
      try {
        kernel = await this.config.kernels.open({
          rules: this.config.rules,
          seed,
          simulationId: this.config.simulationId,
          players,
          hostSlot: players[0]!,
        })
      } catch (error) {
        // A rodada nem abriu (sem capacidade, processo fora): a sala segue no lobby e quem entrou
        // ou saiu na janela fica como pediu.
        this.#transition = null
        for (const slot of this.#pendingJoins) this.#roster.add(slot)
        for (const slot of this.#pendingLeaves) this.#roster.delete(slot)
        this.#pendingJoins.clear()
        this.#pendingLeaves.clear()
        this.#rejoin.clear()
        if (error instanceof RoomKernelError) throw error
        throw new RoomKernelError('SERVICE_UNAVAILABLE')
      }
      if (this.#status !== 'lobby') {
        this.#transition = null
        await kernel.dispose()
        throw new AuthorityError('WRONG_STATUS')
      }
      try {
        this.#kernel = kernel
        this.#state = kernel.state
        this.#round++
        this.#roundSeed = seed
        this.#roundPlayers = players
        this.#roundHost = players[0]!
        // A troca de rodada e o tick de abertura ocupam posições do diário; o checkpoint da
        // abertura (que a sala grava antes de entregar) cobre os dois.
        this.#seq += 2
        // Tick de abertura (vazio): dá a cada jogador o primeiro estado confirmado.
        const frame: KernelFrame = {
          version: 1,
          tick: this.#state.tick + 1,
          hostSlot: players[0]!,
          inputs: [],
          commands: [],
          events: [],
        }
        const result = await kernel.step(frame)
        this.#state = readState(result.publicState)
        const deliveries: Delivery[] = []
        for (const slot of players) {
          this.#seats.set(slot, this.#epochOf(slot))
          this.#seatOwner.set(slot, this.#occupants.get(slot) ?? `slot:${slot}`)
        }
        const recipients = players.map((slot) => ({ slot, seatEpoch: this.#epochOf(slot) }))
        const projected = this.#recipients(result, recipients)
        for (const { slot, seatEpoch } of recipients)
          deliveries.push({
            slot,
            seatEpoch,
            occupant: this.#occupants.get(slot) ?? `slot:${slot}`,
            snapshot: projected.get(slot)!,
            urgent: true,
          })
        // Quem entrou na janela do começo entra pela janela segura; quem saiu sai por evento.
        for (const slot of this.#pendingJoins) this.#roster.delete(slot)
        this.#status = 'running'
        this.#transition = null
        return {
          tick: this.#state.tick,
          deliveries,
          joined: [],
          left: [],
          joinRefused: [],
          journal: null,
          commands: [],
          irreversible: true,
        }
      } catch (error) {
        this.#transition = null
        return this.#fail(error)
      }
    })
  }

  /** O frame canônico do tick: ordem do kernel, nunca a ordem de chegada da rede. */
  #buildFrame(tick: number): KernelFrame {
    const current = this.#state!
    const players = new Set(current.players)
    const inputs = new Map<PlayerSlot, KernelInput>()
    const commands: KernelCommand[] = []
    const arrived = this.#uplink
    this.#uplink = []
    for (const message of arrived) {
      if (message.kind === 'input') {
        const { input } = message
        const valid =
          players.has(input.playerSlot) &&
          input.seatEpoch === this.#epochOf(input.playerSlot) &&
          input.tick <= tick &&
          tick - input.tick <= INPUT_WINDOW_TICKS &&
          input.seq > (this.#lastServerSeq.get(input.playerSlot) ?? -1)
        const chosen = inputs.get(input.playerSlot)
        if (!valid || (chosen && chosen.seq >= input.seq)) {
          this.#staleInputs++
          continue
        }
        if (chosen) this.#staleInputs++
        inputs.set(input.playerSlot, input)
        continue
      }
      this.#backlog.push(message)
    }
    // Teto do frame: o que passar fica para os próximos ticks, na ordem de chegada.
    for (const message of this.#backlog.splice(0, FRAME_COMMAND_LIMIT)) {
      if (!players.has(message.slot) || message.seatEpoch !== this.#epochOf(message.slot)) continue
      const owner = this.#seatOwner.get(message.slot) ?? `slot:${message.slot}`
      const key = operationKey(owner, message.command.operationId)
      // A mesma ação nunca entra em dois quadros (nem depois de uma retomada).
      if (this.#framed.has(key)) continue
      this.#frame(key, this.#seq + 1)
      this.#cursor++
      commands.push({
        playerSlot: message.slot,
        seatEpoch: message.seatEpoch,
        cursor: this.#cursor,
        operationId: message.command.operationId,
        expectedRevision: message.command.expectedRevision,
        action: message.command.action,
        entityId: message.command.entityId,
        values: [...message.command.values],
        authorizedRewindTick:
          current.mode === 'competitive-action'
            ? Math.max(
                current.phaseStartedTick,
                tick - REWIND_WINDOW_TICKS,
                Math.min(message.viewTick, tick),
              )
            : null,
      })
    }
    for (const input of inputs.values()) {
      this.#lastServerSeq.set(input.playerSlot, input.seq)
      if (this.#movementAction(input.action)) this.#lastMovement.set(input.playerSlot, input.action)
    }
    const events: KernelEvent[] = []
    const after = new Set(players)
    for (const slot of [...this.#pendingLeaves].sort()) {
      if (!after.has(slot)) continue
      events.push({ kind: 'player-left', playerSlot: slot, seatEpoch: this.#epochOf(slot) })
      after.delete(slot)
    }
    for (const slot of [...this.#pendingJoins].sort()) {
      if (after.has(slot) || events.length >= 8) continue
      events.push({ kind: 'player-joined', playerSlot: slot, seatEpoch: this.#epochOf(slot) })
      after.add(slot)
    }
    const deadline = current.turnDeadlineTick
    if (
      deadline !== null &&
      tick >= deadline &&
      current.currentPlayer !== null &&
      current.roundReady &&
      !current.finished &&
      after.has(current.currentPlayer) &&
      this.#lastTimeout !== `${deadline}:${current.revision}`
    ) {
      // O relógio da vez é da sala (o kernel não lê relógio): fim de vez é um evento explícito.
      this.#lastTimeout = `${deadline}:${current.revision}`
      events.push({
        kind: 'turn-timeout',
        playerSlot: current.currentPlayer,
        seatEpoch: this.#epochOf(current.currentPlayer),
        expectedRevision: current.revision,
        deadlineTick: deadline,
      })
    }
    const host =
      current.hostSlot !== null && after.has(current.hostSlot)
        ? current.hostSlot
        : ([...after].sort()[0] ?? current.hostSlot ?? 1)
    return {
      version: 1,
      tick,
      hostSlot: host,
      inputs: [...inputs.values()].sort((a, b) => a.playerSlot - b.playerSlot),
      commands,
      events,
    }
  }

  /** Aplica o resultado dos eventos: quem saiu sai, quem entrou ganha visão; pendente espera. */
  #settleEvents(result: RoomKernelStep, report: TickReport) {
    for (const outcome of result.eventOutcomes) {
      if (outcome.kind === 'player-left' && outcome.accepted) {
        this.#epochs.set(outcome.playerSlot, outcome.seatEpoch + 1)
        this.#pendingLeaves.delete(outcome.playerSlot)
        this.#roster.delete(outcome.playerSlot)
        // Troca de ocupante: o novo entra no próximo frame, com a época que acabou de subir.
        if (this.#rejoin.delete(outcome.playerSlot)) this.#pendingJoins.add(outcome.playerSlot)
        this.#seatOwner.delete(outcome.playerSlot)
        if (this.#seats.delete(outcome.playerSlot))
          report.left.push({ slot: outcome.playerSlot, seatEpoch: outcome.seatEpoch })
        this.#lastServerSeq.delete(outcome.playerSlot)
        this.#lastMovement.delete(outcome.playerSlot)
        this.#backlog = this.#backlog.filter((message) => message.slot !== outcome.playerSlot)
        this.#uplink = this.#uplink.filter((message) =>
          message.kind === 'input'
            ? message.input.playerSlot !== outcome.playerSlot
            : message.slot !== outcome.playerSlot,
        )
      }
      if (outcome.kind === 'player-joined') {
        if (outcome.accepted) {
          this.#pendingJoins.delete(outcome.playerSlot)
          this.#roster.add(outcome.playerSlot)
          this.#seats.set(outcome.playerSlot, outcome.seatEpoch)
          this.#seatOwner.set(
            outcome.playerSlot,
            this.#occupants.get(outcome.playerSlot) ?? `slot:${outcome.playerSlot}`,
          )
          report.joined.push({ slot: outcome.playerSlot, seatEpoch: outcome.seatEpoch })
        } else if (outcome.code !== 'ADMISSION_PENDING') {
          // Recusa definitiva (não é a janela de admissão): o pedido sai da fila.
          this.#pendingJoins.delete(outcome.playerSlot)
          report.joinRefused.push({
            slot: outcome.playerSlot,
            code: outcome.code ?? 'RULES_INVALID',
          })
        }
      }
      if (outcome.kind === 'player-left' && !outcome.accepted)
        this.#pendingLeaves.delete(outcome.playerSlot)
    }
  }

  /** Um tick: monta o frame, roda o kernel e projeta o estado de cada vaga. Pausada, não anda. */
  step(onFrame?: (frame: KernelFrame) => void): Promise<TickReport | null> {
    this.#alive()
    return this.#serialized(async () => {
      if (this.#status !== 'running') return null
      const kernel = this.#kernel!
      const tick = this.#state!.tick + 1
      const frame = this.#buildFrame(tick)
      onFrame?.(structuredClone(frame))
      try {
        const result = await kernel.step(frame)
        if (this.#kernel !== kernel) return null
        this.#state = readState(result.publicState)
        this.#seq++
        const occupants = [...this.#occupants].sort((a, b) => a[0] - b[0])
        const owners = [...this.#seatOwner].sort((a, b) => a[0] - b[0])
        const report: TickReport = {
          tick: this.#state.tick,
          deliveries: [],
          joined: [],
          left: [],
          joinRefused: [],
          journal: {
            seq: this.#seq,
            round: this.#round,
            frame: structuredClone(frame),
            occupants,
            owners,
            publicHash: result.publicHash,
          },
          commands: frame.commands.map((command) => ({
            occupant: this.#seatOwner.get(command.playerSlot) ?? `slot:${command.playerSlot}`,
            operationId: command.operationId,
          })),
          irreversible:
            frame.commands.length > 0 ||
            frame.events.length > 0 ||
            result.effects.length > 0 ||
            result.outcomes.length > 0,
          ...(result.workMs === undefined ? {} : { kernelWorkMs: result.workMs }),
          ...(result.cpuMs === undefined ? {} : { kernelCpuMs: result.cpuMs }),
        }
        this.#settleEvents(result, report)
        const recipients = [...this.#seats]
          .filter(([slot]) => result.privateStates.has(slot))
          .map(([slot, seatEpoch]) => ({ slot, seatEpoch }))
        const projected = this.#recipients(result, recipients)
        for (const { slot, seatEpoch } of recipients) {
          const snapshot = projected.get(slot)!
          report.deliveries.push({
            slot,
            seatEpoch,
            occupant: this.#seatOwner.get(slot) ?? `slot:${slot}`,
            snapshot,
            urgent: snapshot.effects.length > 0 || snapshot.outcomes.length > 0,
          })
        }
        return report
      } catch (error) {
        return this.#fail(error)
      }
    })
  }

  /**
   * MP-23: a vez em tempo real não para durante a queda. Logo depois da retomada, antes de alguém
   * voltar, a rodada de turnos anda sozinha (quadros vazios, que a sala anota no diário) o tempo que
   * passou fora do ar, no máximo até o fim da vez: se a vez venceu durante a queda, o fim dela vale
   * aqui, antes de qualquer entrada nova. Sem vez correndo (ação, lobby, pausa, rodada acabada),
   * nada anda. Devolve os quadros andados, na ordem.
   */
  async catchUpTurn(elapsedMs: number): Promise<TickReport[]> {
    this.#alive()
    const state = this.#state
    if (
      this.#status !== 'running' ||
      !state ||
      state.finished ||
      state.turnDeadlineTick === null ||
      state.currentPlayer === null
    )
      return []
    const steps = turnCatchUpSteps({
      elapsedMs,
      tick: state.tick,
      turnDeadlineTick: state.turnDeadlineTick,
    })
    const reports: TickReport[] = []
    for (let index = 0; index < steps; index++) {
      const report = await this.step()
      if (!report) break
      reports.push(report)
    }
    return reports
  }

  /** Recomeço: a rodada acaba e a sala volta ao lobby com quem estava (e quem esperava entrar). */
  restart(): Promise<void> {
    this.#alive()
    return this.#serialized(async () => {
      if (this.#status !== 'running' && this.#status !== 'paused')
        throw new AuthorityError('WRONG_STATUS')
      this.#transition = 'restarting'
      try {
        for (const slot of this.#seats.keys()) this.#roster.add(slot)
        for (const slot of this.#pendingJoins) this.#roster.add(slot)
        // Quem pediu para sair (sem troca de ocupante) não volta na rodada seguinte.
        for (const slot of this.#pendingLeaves)
          if (!this.#rejoin.has(slot)) this.#roster.delete(slot)
        this.#pendingJoins.clear()
        this.#pendingLeaves.clear()
        this.#rejoin.clear()
        await this.#clearRound()
        this.#status = 'lobby'
        // A volta ao lobby é uma posição do diário: o checkpoint do lobby fica nela.
        this.#seq++
      } finally {
        this.#transition = null
      }
    })
  }

  async #clearRound() {
    const kernel = this.#kernel
    this.#kernel = null
    this.#seats.clear()
    this.#seatOwner.clear()
    this.#uplink = []
    this.#backlog = []
    this.#state = null
    this.#cursor = 0
    this.#lastServerSeq = new Map()
    this.#lastMovement = new Map()
    this.#lastTimeout = null
    this.#epochs = new Map(PLAYER_SLOTS.map((slot) => [slot, 1]))
    this.#roundSeed = null
    this.#roundPlayers = []
    this.#roundHost = null
    await kernel?.dispose()
  }

  /**
   * O retrato para o checkpoint (6.5), tirado na fila das operações: o estado da autoridade e o
   * checkpoint do kernel são do MESMO ponto do diário (`seq`). Sem rodada, só a autoridade.
   */
  capture(): Promise<{ snapshot: AuthoritySnapshot; kernel: Uint8Array | null }> {
    this.#alive()
    return this.#serialized(async () => {
      if (this.#status !== 'lobby' && this.#status !== 'running' && this.#status !== 'paused')
        throw new AuthorityError('WRONG_STATUS')
      const kernel = this.#kernel ? await this.#kernel.checkpoint() : null
      return { snapshot: this.#export(), kernel }
    })
  }

  #export(): AuthoritySnapshot {
    const sorted = <T>(entries: Iterable<[PlayerSlot, T]>) =>
      [...entries].sort((a, b) => a[0] - b[0])
    return {
      status: this.#status as AuthoritySnapshot['status'],
      round: this.#round,
      seq: this.#seq,
      roster: [...this.#roster].sort(),
      pendingJoins: [...this.#pendingJoins].sort(),
      pendingLeaves: [...this.#pendingLeaves].sort(),
      rejoin: [...this.#rejoin].sort(),
      occupants: sorted(this.#occupants),
      seats: sorted(this.#seats),
      seatOwner: sorted(this.#seatOwner),
      epochs: sorted(this.#epochs),
      cursor: this.#cursor,
      lastServerSeq: sorted(this.#lastServerSeq),
      lastTimeout: this.#lastTimeout,
      seed: this.#roundSeed ? structuredClone(this.#roundSeed) : null,
      players: [...this.#roundPlayers],
      hostSlot: this.#roundHost,
      state: this.#state ? structuredClone(this.#state) : null,
    }
  }

  /**
   * A retomada (6.5) numa autoridade nova: o retrato do checkpoint, o kernel restaurado com a
   * mesma semente e os quadros do diário depois dele, repetidos na ordem. Cada quadro tem de dar o
   * MESMO hash público que deu na primeira vez; o estado restaurado tem de ser o do retrato.
   * Qualquer divergência recusa a retomada inteira (`RecoveryMismatch`).
   */
  async restoreFrom(
    snapshot: AuthoritySnapshot,
    kernelCheckpoint: Uint8Array | null,
    frames: readonly JournalFrame[],
  ): Promise<void> {
    if (this.#status !== 'lobby' || this.#kernel || this.#seq !== 0 || this.#round !== 0)
      throw new AuthorityError('WRONG_STATUS')
    const playing = snapshot.status === 'running' || snapshot.status === 'paused'
    if (playing !== (kernelCheckpoint !== null) || (!playing && frames.length > 0))
      throw new RecoveryMismatch('checkpoint-shape')
    this.#round = snapshot.round
    this.#seq = snapshot.seq
    this.#durableSeq = snapshot.seq
    for (const slot of snapshot.roster) this.#roster.add(slot)
    for (const slot of snapshot.pendingJoins) this.#pendingJoins.add(slot)
    for (const slot of snapshot.pendingLeaves) this.#pendingLeaves.add(slot)
    for (const slot of snapshot.rejoin) this.#rejoin.add(slot)
    for (const [slot, occupant] of snapshot.occupants) this.#occupants.set(slot, occupant)
    for (const [slot, epoch] of snapshot.seats) this.#seats.set(slot, epoch)
    for (const [slot, owner] of snapshot.seatOwner) this.#seatOwner.set(slot, owner)
    this.#epochs = new Map(snapshot.epochs)
    this.#cursor = snapshot.cursor
    this.#lastServerSeq = new Map(snapshot.lastServerSeq)
    this.#lastTimeout = snapshot.lastTimeout
    if (!playing || !kernelCheckpoint) return
    if (!snapshot.seed || !snapshot.state || snapshot.hostSlot === null)
      throw new RecoveryMismatch('checkpoint-shape')
    this.#roundSeed = snapshot.seed
    this.#roundPlayers = [...snapshot.players]
    this.#roundHost = snapshot.hostSlot
    const kernel = await this.config.kernels.restore({
      rules: this.config.rules,
      seed: snapshot.seed,
      simulationId: this.config.simulationId,
      players: snapshot.players,
      hostSlot: snapshot.hostSlot,
      checkpoint: kernelCheckpoint,
    })
    this.#kernel = kernel
    try {
      // O kernel autenticou o checkpoint; o ponto dele tem de ser o do retrato. A paridade do
      // estado é provada pelo hash de cada quadro repetido.
      const restored = kernel.state
      if (
        restored.tick !== snapshot.state.tick ||
        restored.revision !== snapshot.state.revision ||
        restored.round !== snapshot.state.round
      )
        throw new RecoveryMismatch('checkpoint-state')
      this.#state = kernel.state
      for (const entry of frames) await this.#replay(kernel, entry)
    } catch (error) {
      this.#kernel = null
      await kernel.dispose().catch(() => undefined)
      throw error
    }
    this.#status = snapshot.status
  }

  async #replay(kernel: RoomKernel, entry: JournalFrame) {
    if (entry.seq !== this.#seq + 1 || entry.round !== this.#round)
      throw new RecoveryMismatch('journal-order')
    if (entry.frame.tick !== this.#state!.tick + 1) throw new RecoveryMismatch('journal-order')
    this.#occupants.clear()
    for (const [slot, occupant] of entry.occupants) this.#occupants.set(slot, occupant)
    this.#seatOwner.clear()
    for (const [slot, owner] of entry.owners) this.#seatOwner.set(slot, owner)
    for (const command of entry.frame.commands) {
      const owner = this.#seatOwner.get(command.playerSlot) ?? `slot:${command.playerSlot}`
      this.#frame(operationKey(owner, command.operationId), entry.seq)
      this.#cursor = Math.max(this.#cursor, command.cursor)
    }
    for (const input of entry.frame.inputs) {
      this.#lastServerSeq.set(input.playerSlot, input.seq)
      if (this.#movementAction(input.action)) this.#lastMovement.set(input.playerSlot, input.action)
    }
    for (const event of entry.frame.events)
      if (event.kind === 'turn-timeout')
        this.#lastTimeout = `${event.deadlineTick}:${event.expectedRevision}`
    const result = await kernel.step(entry.frame)
    if (result.publicHash !== entry.publicHash) throw new RecoveryMismatch('journal-hash')
    this.#state = readState(result.publicState)
    // Entradas e saídas repetidas mexem só na contabilidade das vagas (nada é entregue).
    this.#settleEvents(result, {
      tick: this.#state.tick,
      deliveries: [],
      joined: [],
      left: [],
      joinRefused: [],
      journal: null,
      commands: [],
      irreversible: false,
    })
    this.#seq = entry.seq
    this.#durableSeq = entry.seq
  }

  async dispose(): Promise<void> {
    if (this.#status === 'disposed') return
    this.#status = 'disposed'
    this.#occupants.clear()
    this.#rejoin.clear()
    this.#roster.clear()
    this.#pendingJoins.clear()
    this.#pendingLeaves.clear()
    await this.#clearRound().catch(() => undefined)
  }
}

const decoder = new TextDecoder()
const readState = (bytes: Uint8Array): PublicState => JSON.parse(decoder.decode(bytes))

/**
 * Quantos quadros a vez anda depois de uma queda (MP-23): o tempo fora do ar em ticks inteiros, no
 * máximo até o tick do fim da vez (o quadro desse tick leva o fim da vez). Tempo negativo (relógio
 * de outro processo atrasado) não anda nada.
 */
export function turnCatchUpSteps(input: {
  elapsedMs: number
  tick: number
  turnDeadlineTick: number
}): number {
  const elapsed = Math.floor((Math.max(0, input.elapsedMs) * limits.authoritativeHz) / 1000)
  return Math.max(0, Math.min(elapsed, input.turnDeadlineTick - input.tick))
}
