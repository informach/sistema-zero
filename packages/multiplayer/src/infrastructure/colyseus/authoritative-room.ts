import { type Client, CloseCode, Room } from '@colyseus/core'
import {
  MULTIPLAYER_LIMITS_V1 as limits,
  type MultiplayerErrorCode,
  type PlayerSlot,
} from '@sistemazero/core/multiplayer'
import {
  parseRoomClientMessage,
  ROOM_CLIENT_MESSAGES,
  ROOM_SERVER_MESSAGES,
  type RoomInfoMessage,
  type RoomRefusedMessage,
} from '@sistemazero/multiplayer-client/room-protocol'
import { AuthorityError, type TickReport } from '../../application/rooms/room-authority'
import type { ConsumedSeat, RoomRuntimeStore } from '../../application/rooms/room-runtime.store'
import { RoomKernelError } from '../../domain/ports/room-kernel.port'
import { RoomRefusal } from '../../domain/room-refusal'
import { ConnectionBudget, RoomOutputBudget } from './connection-budget'
import type { RoomRuntime } from './room-runtime-factory'

/** Códigos de fechamento da sala para o cliente (faixa 4000-4999 do WebSocket). */
export const ROOM_CLOSE_CODES = Object.freeze({
  replaced: 4001,
  protocol: 4002,
  slow: 4003,
  ended: 4004,
  failed: 4005,
  fenced: 4006,
} as const)

const TICK_MS = 1000 / limits.authoritativeHz
/** Estado confirmado no ritmo dos deltas (15 Hz); efeito ou resultado próprio vai na hora. */
const DELIVERY_EVERY_TICKS = Math.max(1, Math.round(limits.authoritativeHz / limits.deltaHz))
const encoder = new TextEncoder()

export interface AuthoritativeRoomDeps {
  store: RoomRuntimeStore
  /**
   * Entrega o runtime que o serviço já montou para esta sala, uma vez, contra o segredo da
   * criação. Sem ele, a sala não nasce: não existe matchmaking público.
   */
  takeRuntime(roomId: string, token: unknown): RoomRuntime | null
  now?: () => number
  log?: (event: string, details?: Record<string, unknown>) => void
}

interface Binding {
  client: Client
  seat: ConsumedSeat
  budget: ConnectionBudget
  needsSnapshot: boolean
  consented: boolean
}

interface CreateOptions {
  roomId?: unknown
  token?: unknown
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function refusalOf(error: unknown): MultiplayerErrorCode {
  if (error instanceof RoomRefusal || error instanceof RoomKernelError) return error.code
  if (error instanceof AuthorityError) {
    if (error.code === 'RATE_LIMITED' || error.code === 'RULES_INVALID') return error.code
    if (error.code === 'PLAYER_LIMIT') return 'PLAYER_LIMIT'
    return 'STALE_GENERATION'
  }
  return 'SERVICE_UNAVAILABLE'
}

/**
 * A sala do Colyseus que liga sockets à autoridade (MP-18). Cada cliente entra consumindo a
 * reserva que a borda emitiu (uso único), e a sala sabe a vaga dele pelo banco, nunca pelo que
 * ele diz. O tick roda a 30 Hz sem recuperar ticks perdidos; o kernel roda no processo do pool.
 */
export function createAuthoritativeRoomClass(deps: AuthoritativeRoomDeps) {
  const now = deps.now ?? (() => performance.now())
  const log = deps.log ?? (() => {})

  return class AuthoritativeRoom extends Room {
    #runtime: RoomRuntime | null = null
    readonly #bindings = new Map<string, Binding>()
    readonly #bySession = new Map<string, string>()
    readonly #ready = new Set<PlayerSlot>()
    /** Há lugar guardado (queda ou reserva nova) esperando conexão: a sala não está vazia. */
    #waiting = false
    #sweeping = false
    #output = new RoomOutputBudget(now())
    #ticking = false
    #ending = false
    #emptySince: number | null = null
    #lobbySince: number | null = null
    #stopLost: (() => void) | null = null
    /** Última renovação da posse que o banco confirmou. */
    #renewedAt = now()
    #timers: ReturnType<typeof setInterval>[] = []

    override onCreate(options: CreateOptions) {
      if (typeof options?.roomId !== 'string' || !UUID.test(options.roomId))
        throw new RoomRefusal('TICKET_INVALID')
      const runtime = deps.takeRuntime(options.roomId, options.token)
      if (!runtime) throw new RoomRefusal('TICKET_INVALID')
      this.roomId = options.roomId
      // Quatro vagas; a folga é só para a troca de conexão de quem já joga.
      this.maxClients = limits.playersPerRoom * 2
      this.autoDispose = false
      this.setPatchRate(null)
      this.#runtime = runtime
      this.#lobbySince = now()
      this.#emptySince = now()
      this.#stopLost = runtime.onKernelLost((code) => void this.#fail(code))
      this.onMessage('*', (client, type, payload) => this.#message(client, type, payload))
      this.#timers.push(
        setInterval(() => void this.#tick(), TICK_MS),
        setInterval(() => void this.#renew(), limits.processLeaseRenewMs),
        setInterval(() => void this.#housekeeping(), 1_000),
      )
      log('room.opened', { roomId: this.roomId, generation: runtime.opened.generation })
    }

    override async onAuth(_client: Client, options: { reservationId?: unknown }) {
      const runtime = this.#runtime
      if (!runtime || this.#ending) throw new RoomRefusal('STALE_GENERATION')
      if (typeof options?.reservationId !== 'string' || !UUID.test(options.reservationId))
        throw new RoomRefusal('TICKET_INVALID')
      return deps.store.consume({
        roomId: runtime.opened.roomId,
        generation: runtime.opened.generation,
        reservationId: options.reservationId,
      })
    }

    override onJoin(client: Client, _options: unknown, seat: ConsumedSeat) {
      const runtime = this.#runtime!
      const previous = this.#bindings.get(seat.profileId)
      this.#bindings.set(seat.profileId, {
        client,
        seat,
        budget: new ConnectionBudget(now()),
        needsSnapshot: true,
        consented: false,
      })
      this.#bySession.set(client.sessionId, seat.profileId)
      if (
        previous &&
        previous.client !== client &&
        this.#bySession.delete(previous.client.sessionId)
      ) {
        // Troca de conexão: a antiga (ainda aberta) sai sem levar o lugar junto.
        previous.client.leave(ROOM_CLOSE_CODES.replaced)
      }
      try {
        runtime.authority.join(seat.slot as PlayerSlot)
      } catch (error) {
        this.#refuse(client, refusalOf(error))
      }
      this.#emptySince = null
      this.#broadcastInfo()
    }

    override async onLeave(client: Client, code?: number) {
      const profileId = this.#bySession.get(client.sessionId)
      if (!profileId) return
      this.#bySession.delete(client.sessionId)
      const binding = this.#bindings.get(profileId)
      if (!binding || binding.client !== client) return
      const runtime = this.#runtime
      if (!runtime || this.#ending) return
      const slot = binding.seat.slot as PlayerSlot
      if (code === CloseCode.CONSENTED || binding.consented) {
        this.#bindings.delete(profileId)
        this.#ready.delete(slot)
        await deps.store.left(runtime.opened.roomId, profileId).catch(() => false)
        runtime.authority.leave(slot)
        this.#broadcastInfo()
        return
      }
      // Queda: o lugar e a época ficam guardados pelo prazo de reconexão (a volta passa de novo
      // pela reserva da borda, que conserva lugar e época). A varredura tira quem não voltar.
      if (await deps.store.dropped(runtime.opened.roomId, profileId).catch(() => null))
        this.#waiting = true
    }

    /** Tira do kernel quem caiu e não voltou, ou pediu o lugar de novo e nunca conectou. */
    async #sweepSeats() {
      const runtime = this.#runtime
      if (!runtime || this.#ending || this.#sweeping) return
      this.#sweeping = true
      try {
        const rows = await deps.store.seats(runtime.opened.roomId)
        const active = new Map(rows.map((row) => [row.slot, row]))
        this.#waiting = rows.some((row) => row.status !== 'connected')
        let changed = false
        for (const slot of [1, 2, 3, 4] as PlayerSlot[]) {
          if (!runtime.authority.inRoster(slot) || active.has(slot)) continue
          for (const [profileId, binding] of this.#bindings)
            if (binding.seat.slot === slot && !this.#bySession.has(binding.client.sessionId))
              this.#bindings.delete(profileId)
          this.#ready.delete(slot)
          runtime.authority.leave(slot)
          changed = true
        }
        if (changed) this.#broadcastInfo()
      } catch {
        /* a próxima varredura tenta de novo */
      } finally {
        this.#sweeping = false
      }
    }

    #bindingOf(client: Client): Binding | null {
      const profileId = this.#bySession.get(client.sessionId)
      const binding = profileId ? this.#bindings.get(profileId) : undefined
      return binding && binding.client === client ? binding : null
    }

    #isHost(binding: Binding): boolean {
      return binding.seat.profileId === this.#runtime?.opened.hostProfileId
    }

    #refuse(client: Client, code: MultiplayerErrorCode, operationId: string | null = null) {
      const message: RoomRefusedMessage = { code, operationId }
      client.send(ROOM_SERVER_MESSAGES.refused, message)
    }

    async #message(client: Client, type: string | number, payload: unknown) {
      const binding = this.#bindingOf(client)
      const runtime = this.#runtime
      if (!binding || !runtime || this.#ending) return
      const at = now()
      const parsed = parseRoomClientMessage(type, payload)
      if (!parsed.ok) {
        if (binding.budget.violation()) client.leave(ROOM_CLOSE_CODES.protocol)
        else this.#refuse(client, 'PROTOCOL_MISMATCH')
        return
      }
      const { message } = parsed
      const slot = binding.seat.slot as PlayerSlot
      const authority = runtime.authority
      try {
        if (message.type === ROOM_CLIENT_MESSAGES.input) {
          if (!binding.budget.input(at)) return
          const epoch = authority.seatEpoch(slot)
          if (epoch === null) return
          authority.receiveInput(slot, epoch, message.value)
          return
        }
        if (!binding.budget.action(at)) {
          this.#refuse(
            client,
            'RATE_LIMITED',
            message.type === ROOM_CLIENT_MESSAGES.command ? message.value.operationId : null,
          )
          return
        }
        switch (message.type) {
          case ROOM_CLIENT_MESSAGES.command: {
            const epoch = authority.seatEpoch(slot)
            if (epoch === null) throw new AuthorityError('STALE_GENERATION')
            authority.receiveCommand(slot, epoch, message.value)
            client.send(ROOM_SERVER_MESSAGES.ack, { operationId: message.value.operationId })
            return
          }
          case ROOM_CLIENT_MESSAGES.ready:
            if (authority.status === 'lobby' && authority.inRoster(slot)) {
              this.#ready.add(slot)
              this.#broadcastInfo()
            }
            return
          case ROOM_CLIENT_MESSAGES.leave:
            binding.consented = true
            client.leave(CloseCode.CONSENTED)
            return
          case ROOM_CLIENT_MESSAGES.start:
          case ROOM_CLIENT_MESSAGES.pause:
          case ROOM_CLIENT_MESSAGES.resume:
          case ROOM_CLIENT_MESSAGES.restart:
            if (!this.#isHost(binding)) throw new RoomRefusal('SPACE_FORBIDDEN')
            await this.#hostControl(message.type)
            return
        }
      } catch (error) {
        if (error instanceof RoomKernelError) return void this.#fail(error.code)
        this.#refuse(
          client,
          refusalOf(error),
          message.type === ROOM_CLIENT_MESSAGES.command ? message.value.operationId : null,
        )
      }
    }

    async #hostControl(type: string) {
      const runtime = this.#runtime!
      const authority = runtime.authority
      if (type === ROOM_CLIENT_MESSAGES.start) {
        const roster = authority.players
        // Prontidão: todos os que estão na sala disseram que estão prontos.
        if (roster.some((slot) => !this.#ready.has(slot)))
          throw new RoomRefusal('ADMISSION_PENDING')
        const report = await authority.start()
        await deps.store.markRunning(runtime.opened.roomId, runtime.opened.generation)
        this.#lobbySince = null
        this.#deliver(report)
      } else if (type === ROOM_CLIENT_MESSAGES.pause) authority.pause()
      else if (type === ROOM_CLIENT_MESSAGES.resume) authority.resume()
      else {
        await authority.restart()
        this.#ready.clear()
        this.#lobbySince = now()
      }
      this.#broadcastInfo()
    }

    async #tick() {
      const runtime = this.#runtime
      if (!runtime || this.#ending || this.#ticking) return
      if (runtime.authority.status !== 'running') return
      this.#ticking = true
      try {
        const report = await runtime.authority.step()
        if (report) {
          this.#deliver(report)
          if (report.joined.length || report.left.length || report.joinRefused.length)
            this.#broadcastInfo()
        }
      } catch (error) {
        // A autoridade ocupada (recomeço do anfitrião em curso) só pula este tick; o kernel que
        // falhou acaba a sala.
        if (!(error instanceof AuthorityError)) await this.#fail(refusalOf(error))
      } finally {
        this.#ticking = false
      }
    }

    #clientOf(slot: PlayerSlot): Binding | null {
      for (const binding of this.#bindings.values())
        if (binding.seat.slot === slot && this.#bySession.has(binding.client.sessionId))
          return binding
      return null
    }

    #deliver(report: TickReport) {
      const at = now()
      for (const delivery of report.deliveries) {
        const binding = this.#clientOf(delivery.slot)
        if (!binding) continue
        const due =
          delivery.urgent || binding.needsSnapshot || report.tick % DELIVERY_EVERY_TICKS === 0
        if (!due) continue
        const queue = binding.budget.sendQueue(bufferedBytes(binding.client), at)
        if (queue === 'drop') {
          binding.client.leave(ROOM_CLOSE_CODES.slow)
          continue
        }
        const bytes = encoder.encode(JSON.stringify(delivery.snapshot)).length
        if (queue === 'skip' || !this.#output.spend(bytes, at)) {
          binding.needsSnapshot = true
          continue
        }
        binding.client.send(ROOM_SERVER_MESSAGES.snapshot, delivery.snapshot)
        binding.needsSnapshot = false
      }
    }

    #broadcastInfo() {
      const runtime = this.#runtime
      if (!runtime) return
      const authority = runtime.authority
      const host = this.#bindings.get(runtime.opened.hostProfileId)
      const status =
        authority.status === 'running' || authority.status === 'paused' ? authority.status : 'lobby'
      for (const binding of this.#bindings.values()) {
        if (!this.#bySession.has(binding.client.sessionId)) continue
        const slot = binding.seat.slot as PlayerSlot
        const info: RoomInfoMessage = {
          version: 1,
          status: this.#ending ? 'closing' : status,
          round: authority.round,
          minimumPlayers: runtime.opened.manifest.minimumPlayers,
          players: authority.players,
          ready: [...this.#ready].sort(),
          hostSlot: (host?.seat.slot as PlayerSlot | undefined) ?? null,
          you: { slot, seatEpoch: authority.seatEpoch(slot) ?? binding.seat.seatEpoch },
        }
        binding.client.send(ROOM_SERVER_MESSAGES.room, info)
      }
    }

    async #renew() {
      const runtime = this.#runtime
      if (!runtime || this.#ending) return
      let owned: boolean
      try {
        owned = await deps.store.renew(runtime.opened.roomId, runtime.opened.generation)
        if (owned) this.#renewedAt = now()
      } catch {
        // Banco fora do ar: a posse vale até o prazo da última renovação, nunca além.
        owned = now() - this.#renewedAt < limits.processLeaseMs
      }
      // Sem posse, a sala não confirma mais nada: outro dono, outra geração ou sala fechada.
      if (!owned) await this.#end('lease-lost', ROOM_CLOSE_CODES.fenced, false)
    }

    async #housekeeping() {
      const runtime = this.#runtime
      if (!runtime || this.#ending) return
      const at = now()
      const live = new Set(
        [...this.#bindings.values()]
          .filter((binding) => this.#bySession.has(binding.client.sessionId))
          .map((binding) => binding.seat.slot),
      )
      // Vaga na sala sem conexão viva: confere no banco quem ainda tem lugar guardado.
      if (
        this.#waiting ||
        ([1, 2, 3, 4] as PlayerSlot[]).some(
          (slot) => runtime.authority.inRoster(slot) && !live.has(slot),
        )
      )
        await this.#sweepSeats()
      if (live.size > 0 || this.#waiting) this.#emptySince = null
      else this.#emptySince ??= at
      if (this.#emptySince !== null && at - this.#emptySince >= limits.emptyRoomMs)
        return this.#end('empty', ROOM_CLOSE_CODES.ended, true)
      if (
        runtime.authority.status === 'lobby' &&
        this.#lobbySince !== null &&
        at - this.#lobbySince >= limits.lobbyIdleMs
      )
        return this.#end('lobby-idle', ROOM_CLOSE_CODES.ended, true)
    }

    async #fail(code: MultiplayerErrorCode) {
      if (this.#ending) return
      log('room.failed', { roomId: this.roomId, code })
      for (const binding of this.#bindings.values())
        if (this.#bySession.has(binding.client.sessionId)) this.#refuse(binding.client, code)
      await this.#end('kernel-failed', ROOM_CLOSE_CODES.failed, true)
    }

    /** Fim da sala: para o tick, solta o kernel, tira todos e devolve slot e vaga no banco. */
    async #end(reason: string, closeCode: number, owned: boolean) {
      if (this.#ending) return
      this.#ending = true
      const runtime = this.#runtime
      for (const timer of this.#timers) clearInterval(timer)
      this.#timers = []
      this.#stopLost?.()
      if (runtime) {
        await runtime.authority.dispose()
        if (owned)
          await deps.store
            .close(runtime.opened.roomId, runtime.opened.generation, reason)
            .catch(() => false)
      }
      for (const binding of this.#bindings.values())
        if (this.#bySession.has(binding.client.sessionId)) binding.client.leave(closeCode)
      this.#bindings.clear()
      this.#bySession.clear()
      log('room.ended', { roomId: this.roomId, reason })
      await this.disconnect(closeCode).catch(() => undefined)
    }

    /** O serviço manda encerrar (desligamento ou fim pedido por quem hospeda). */
    async shutdown(reason: string) {
      await this.#end(reason, ROOM_CLOSE_CODES.ended, true)
    }

    override async onDispose() {
      if (!this.#ending) await this.#end('disposed', ROOM_CLOSE_CODES.ended, true)
    }
  }
}

/** Fila de envio do socket do Bun (bytes ainda não escritos). Outros transportes: zero. */
export function bufferedBytes(client: Client): number {
  const ws = (client as unknown as { ref?: { ws?: { getBufferedAmount?: () => number } } }).ref?.ws
  const amount = typeof ws?.getBufferedAmount === 'function' ? ws.getBufferedAmount() : 0
  return Number.isFinite(amount) ? amount : 0
}
