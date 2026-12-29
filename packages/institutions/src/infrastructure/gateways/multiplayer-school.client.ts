import {
  SCHOOL_ROOMS_INTERNAL_PREFIX,
  SCHOOL_ROOMS_TOKEN_HEADER,
  type SchoolClassSwitchOffInput,
  type SchoolRoomCloseInput,
  type SchoolRoomRemoveInput,
  type SchoolRoomsQuery,
  type SchoolRoomsQueryResult,
  SchoolRoomsQueryResultSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import { z } from 'zod'
import {
  SchoolGameRoomGoneError,
  SchoolGameRoomsUnavailableError,
  type SchoolRoomsGateway,
} from '../../domain/school-game-rooms'

/** Cabe no prazo da borda (10 s): o serviço de salas responde e avisa a sala aberta. */
const MULTIPLAYER_TIMEOUT_MS = 6_000
const Closed = z.object({ closed: z.number().int().min(0) })

/**
 * Multiplayer na escola: o serviço das escolas pergunta e age no serviço de salas pela rota privada
 * (`/internal/v1/school/*`), sem a borda, com o token próprio do par. Nunca manda identidade da
 * borda: quem age vai no corpo (`actor`), já conferido aqui. Fora do ar ou resposta torta:
 * `SchoolGameRoomsUnavailableError`; sala fechada ou de outra turma (404): `SchoolGameRoomGoneError`.
 */
export class MultiplayerSchoolClient implements SchoolRoomsGateway {
  constructor(
    private readonly deps: {
      url: URL
      token: string
      fetch?: typeof fetch
      onUnavailable?: (detail: string) => void
    },
  ) {}

  async query(input: SchoolRoomsQuery): Promise<SchoolRoomsQueryResult> {
    const body = await this.post('/rooms/query', input)
    const parsed = SchoolRoomsQueryResultSchema.safeParse(body)
    if (!parsed.success) return this.unavailable('invalid-response')
    return parsed.data
  }

  async close(roomId: string, input: SchoolRoomCloseInput): Promise<void> {
    await this.post(`/rooms/${encodeURIComponent(roomId)}/close`, input)
  }

  async remove(roomId: string, input: SchoolRoomRemoveInput): Promise<void> {
    await this.post(`/rooms/${encodeURIComponent(roomId)}/remove`, input)
  }

  async switchOff(input: SchoolClassSwitchOffInput): Promise<number> {
    const parsed = Closed.safeParse(await this.post('/classes/switch-off', input))
    if (!parsed.success) return this.unavailable('invalid-response')
    return parsed.data.closed
  }

  private async post(path: string, body: unknown): Promise<unknown> {
    let response: Response
    try {
      response = await (this.deps.fetch ?? fetch)(
        new URL(`${SCHOOL_ROOMS_INTERNAL_PREFIX}${path}`, this.deps.url),
        {
          method: 'POST',
          cache: 'no-store',
          redirect: 'error',
          headers: {
            'content-type': 'application/json',
            [SCHOOL_ROOMS_TOKEN_HEADER]: this.deps.token,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(MULTIPLAYER_TIMEOUT_MS),
        },
      )
    } catch (error) {
      return this.unavailable(error instanceof Error ? error.name : 'unknown')
    }
    if (response.status === 404) {
      await response.body?.cancel().catch(() => undefined)
      throw new SchoolGameRoomGoneError()
    }
    if (response.status !== 200) {
      await response.body?.cancel().catch(() => undefined)
      return this.unavailable(`status-${response.status}`)
    }
    try {
      return await response.json()
    } catch {
      return this.unavailable('invalid-json')
    }
  }

  private unavailable(detail: string): never {
    this.deps.onUnavailable?.(detail)
    throw new SchoolGameRoomsUnavailableError()
  }
}
