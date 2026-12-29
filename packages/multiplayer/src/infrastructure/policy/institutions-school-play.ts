import {
  SCHOOL_ROOM_STANDING_PATH,
  SCHOOL_ROOMS_TOKEN_HEADER,
  type SchoolRoomStanding,
  type SchoolRoomStandingRequest,
  SchoolRoomStandingSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import { type SchoolPlay, SchoolPlayUnavailable } from '../../domain/ports/school-play.port'

/** A pergunta cabe no prazo da abertura e do lugar (a borda espera 10 s; o Auth responde atrás). */
const INSTITUTIONS_TIMEOUT_MS = 3_000

/**
 * A situação do aluno da escola, perguntada ao serviço das escolas pela rota privada
 * (`SCHOOL_ROOM_STANDING_PATH`) com o token próprio do par (`MP_SCHOOL_TOKEN`). Fora do ar, status
 * estranho ou resposta fora do contrato: `SchoolPlayUnavailable` (nunca liberado).
 */
export class InstitutionsSchoolPlay implements SchoolPlay {
  constructor(
    private readonly deps: {
      institutionsUrl: URL
      token: string
      fetch?: typeof fetch
      onUnavailable?: (name: string) => void
    },
  ) {}

  async standing(request: SchoolRoomStandingRequest): Promise<SchoolRoomStanding> {
    let response: Response
    try {
      response = await (this.deps.fetch ?? fetch)(
        new URL(SCHOOL_ROOM_STANDING_PATH, this.deps.institutionsUrl),
        {
          method: 'POST',
          cache: 'no-store',
          redirect: 'error',
          headers: {
            'content-type': 'application/json',
            [SCHOOL_ROOMS_TOKEN_HEADER]: this.deps.token,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(INSTITUTIONS_TIMEOUT_MS),
        },
      )
    } catch (error) {
      return this.unavailable(error instanceof Error ? error.name : 'unknown')
    }
    if (response.status !== 200) {
      await response.body?.cancel().catch(() => undefined)
      return this.unavailable(`status-${response.status}`)
    }
    let raw: unknown
    try {
      raw = await response.json()
    } catch {
      return this.unavailable('invalid-json')
    }
    const parsed = SchoolRoomStandingSchema.safeParse(raw)
    if (!parsed.success) return this.unavailable('invalid-response')
    return parsed.data
  }

  private unavailable(name: string): never {
    this.deps.onUnavailable?.(name)
    throw new SchoolPlayUnavailable(name)
  }
}
