import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { ValidationError } from '@sistemazero/core/errors'
import { studioProjectHasRecordedVoice } from '@sistemazero/core/studio/recorded-voice'
import {
  type StudioSchoolWallRuntimeDecision,
  StudioSchoolWallRuntimeDecisionSchema,
  StudioSchoolWallRuntimeRequestSchema,
} from '@sistemazero/core/studio/runtime-authorization'
import { studioProjectUsesUnreleasedExtension } from '@sistemazero/core/studio/unreleased-extensions'
import { z } from 'zod'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import {
  isSchoolWallSourceRecord,
  type SchoolWallSourceReader,
} from '../../domain/ports/school-wall-source.port'
import type { StudioRuntimePolicy } from '../../domain/studio/runtime-policy'
import {
  SchoolWallRecordedVoiceError,
  SchoolWallSourceChangedError,
  SchoolWallUnreleasedExtensionError,
} from './school-wall-source.service'

const DECISION_TTL_MS = 30_000
const Uuid = z.uuid().transform((value) => value.toLowerCase())

/**
 * Quem joga, como o BFF conferiu no mesmo pedido: o crachá (a sessão do tablet, que o serviço das
 * escolas acabou de aceitar pela borda) ou a pessoa da equipe no app Escola.
 */
const Viewer = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('school_student'),
    profileId: Uuid,
    institutionId: Uuid,
    sessionId: Uuid,
  }),
  z.strictObject({ kind: z.literal('school_staff'), userId: Uuid }),
])
const Body = z.strictObject({
  viewer: Viewer,
  source: z.strictObject({ profileId: Uuid, lessonId: Uuid, blockId: Uuid }),
  request: StudioSchoolWallRuntimeRequestSchema,
})

/** O sujeito do pedido como chegou (antes do esquema), só para a régua da voz gravada. */
function subjectAsSent(body: unknown): unknown {
  if (!body || typeof body !== 'object') return null
  const request = (body as { request?: unknown }).request
  if (!request || typeof request !== 'object') return null
  return (request as { subject?: unknown }).subject
}

/**
 * Revisão do D2: a rota de quem joga (`/runtime/student` para o crachá, `/runtime/staff` para a
 * equipe). A borda limita cada rota pelo campo de quem joga daquele tipo; o corpo de outro tipo é
 * recusado, para nenhum pedido escapar do limite com o campo vazio.
 */
export type SchoolWallRuntimeViewerKind = z.infer<typeof Viewer>['kind']

/**
 * D2 (Sistema Zero Escola): o ambiente Python de um jogo do mural da escola, só para o BFF
 * (consumidor HMAC `member-shell`). O serviço das escolas já decidiu, para quem joga e agora, que o
 * envio abre; o BFF leu e conferiu os bytes da versão do envio e manda o sujeito dela. Aqui:
 *
 * - a fonte de agora do autor (o objeto canônico confirmado do rascunho da aula, na aula publicada
 *   com a vitrine) precisa ser a mesma revisão e a mesma impressão do envio: editar invalida;
 * - o projeto é o do bloco (o rascunho da aula guarda o programa com o id do bloco) e não usa
 *   extensão em construção (`SCHOOL_WALL_UNRELEASED_EXTENSION`);
 * - só executar e pausar, com a régua de jogar a versão pronta (a mesma da página pública), sem
 *   paletas, edição, terminal, exportação ou publicação;
 * - o ator é quem joga: o escopo do crachá (o BFF troca pela vista do tablet antes da página) ou a
 *   conta da equipe. Nenhuma escrita: pedir o ambiente nunca admite nem grava.
 * - revisão do D2: o bloco cujo projeto inicial passou a usar a extensão em construção recusa com
 *   `SCHOOL_WALL_UNRELEASED_EXTENSION` (a frase da regra), não com "o jogo mudou".
 * - proteção do menor (07/12/2026): o sujeito com fala gravada (`capture: 'microphone'`) recusa com
 *   409 `SCHOOL_WALL_RECORDED_VOICE` e a frase de quem só vê. Limite: o Members não lê os bytes do
 *   envio; quem confere a voz nos bytes é o BFF (`school-wall-files.ts`).
 */
export class SchoolWallRuntimeService {
  constructor(
    private readonly reader: SchoolWallSourceReader,
    private readonly policy: StudioRuntimePolicy | undefined,
    private readonly clock: () => number = Date.now,
  ) {}

  async execute(
    body: unknown,
    route: SchoolWallRuntimeViewerKind,
  ): Promise<StudioSchoolWallRuntimeDecision> {
    const parsed = Body.safeParse(body)
    // Proteção do menor (07/12/2026): o jogo com a voz gravada da criança não abre no mural. O BFF já
    // recusa antes, lendo os bytes do envio; aqui é a defesa em profundidade. O sujeito do contrato
    // não leva os materiais (o esquema estrito recusa `assets`), então a régua olha o sujeito como
    // chegou, antes do esquema: o BFF que repassar uma fala marcada recebe a recusa da voz.
    if (studioProjectHasRecordedVoice(subjectAsSent(body))) throw new SchoolWallRecordedVoiceError()
    if (!parsed.success || parsed.data.viewer.kind !== route)
      throw new ValidationError('Pedido do ambiente do mural inválido.')
    const { viewer, source, request } = parsed.data
    if (!this.policy || request.subject.programmingLanguage !== 'python')
      throw new AccessDeniedError('O ambiente deste jogo não está disponível.')
    if (request.subject.id.toLowerCase() !== source.blockId)
      throw new ValidationError('O jogo não é o do bloco da aula.')
    // A extensão escondida (o Multiplayer) não roda no mural enquanto estiver em construção.
    if (studioProjectUsesUnreleasedExtension(request.subject))
      throw new SchoolWallUnreleasedExtensionError()
    const [read] = await this.reader.read([source])
    if (read && 'refused' in read) throw new SchoolWallUnreleasedExtensionError()
    const record = isSchoolWallSourceRecord(read) ? read : null
    if (
      !record ||
      record.revision !== request.context.revision ||
      record.contentFingerprint !== request.context.contentFingerprint
    )
      throw new SchoolWallSourceChangedError()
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
    return StudioSchoolWallRuntimeDecisionSchema.parse({
      version: 1,
      actor:
        viewer.kind === 'school_student'
          ? {
              userId: viewer.profileId,
              accountId: null,
              school: {
                purpose: 'school_learning_scope_v1',
                profileId: viewer.profileId,
                institutionId: viewer.institutionId,
                sessionId: viewer.sessionId,
              },
            }
          : { userId: viewer.userId, accountId: viewer.userId },
      context: request.context,
      projectId: request.subject.id,
      revision: request.revision,
      subjectSha256: await sha256Hex(canonicalJson(request.subject)),
      runtime: request.subject.runtime,
      releaseStatus: resolved.releaseStatus,
      operation: 'execute',
      capabilities: resolved.capabilities.filter(
        (capability) => capability === 'execute' || capability === 'pause',
      ),
      grantedExtensionIds: [...resolved.grantedExtensionIds],
      catalog: resolved.catalog,
      blockIds: [],
      curation,
      frame: { url: resolved.frame.url, allowedOrigins: [...resolved.frame.allowedOrigins] },
      issuedAt,
      expiresAt: issuedAt + DECISION_TTL_MS,
    })
  }
}
