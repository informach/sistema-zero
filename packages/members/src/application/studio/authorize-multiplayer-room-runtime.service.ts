import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import {
  STUDIO_MULTIPLAYER_ROOM_RUNTIME_TTL_MS,
  StudioMultiplayerRoomRuntimeDecisionSchema,
  type StudioMultiplayerRoomRuntimeRequest,
} from '@sistemazero/core/studio/runtime-authorization'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { StudioRuntimePolicy } from '../../domain/studio/runtime-policy'

/**
 * MP-45: o jogo Python da sala de jogo, na página de quem entra. Só o member-shell autenticado
 * atesta o jogo DA SALA (lido pela borda por quem tem lugar, na geração pedida). Como no jogo
 * publicado (`AuthorizePublicRuntimeService`): nenhum direito do aluno, só rodar e pausar, sem
 * paleta de blocos, por 30 segundos.
 */
export class AuthorizeMultiplayerRoomRuntimeService {
  constructor(
    private readonly policy: StudioRuntimePolicy | undefined,
    private readonly clock: () => number = Date.now,
  ) {}

  async execute(request: StudioMultiplayerRoomRuntimeRequest) {
    if (
      !this.policy ||
      request.subject.programmingLanguage !== 'python' ||
      request.operation !== 'execute'
    )
      throw new AccessDeniedError('O ambiente deste jogo não está disponível.')
    const curation = {
      pythonLevel: 3 as const,
      allowedModes: [request.subject.mode],
      allowLevelReveal: false,
    }
    const resolved = this.policy.authorize({
      project: request.subject,
      operation: 'execute',
      curation,
      grantedCapabilities: ['execute', 'pause'],
    })
    const issuedAt = this.clock()
    return StudioMultiplayerRoomRuntimeDecisionSchema.parse({
      version: 1,
      actor: null,
      context: request.context,
      projectId: request.subject.id,
      revision: request.revision,
      subjectSha256: await sha256Hex(canonicalJson(request.subject)),
      runtime: request.subject.runtime,
      operation: 'execute',
      ...resolved,
      // A sala nunca dá edição, instalação, REPL nem paleta: só rodar e pausar o jogo da sala.
      capabilities: resolved.capabilities.filter(
        (capability) => capability === 'execute' || capability === 'pause',
      ),
      blockIds: [],
      curation,
      issuedAt,
      expiresAt: issuedAt + STUDIO_MULTIPLAYER_ROOM_RUNTIME_TTL_MS,
    })
  }
}
