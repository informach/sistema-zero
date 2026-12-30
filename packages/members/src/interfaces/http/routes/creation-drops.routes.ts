import { UnauthorizedError } from '@sistemazero/core/http'
import { GUARDIAN_CREATION_ITEM_ID_PATTERN } from '@sistemazero/core/parent-controls/guardian-creations'
import { Elysia, t } from 'elysia'
import type { CreationDropsService } from '../../../application/creations/creation-drops.service'
import type { PensaIdeaMarksService } from '../../../application/creations/pensa-idea-marks.service'
import type { StudioGameMarksService } from '../../../application/creations/studio-game-marks.service'
import type { ResolveLearnerExecutionService } from '../../../application/learning/resolve-learner-execution.service'
import {
  CreationDropSoDaCriancaError,
  GuardianCreationsUnavailableError,
} from '../../../domain/guardians/guardian-creations.errors'
import { assertInternalCaller, resolveAccountId, resolveUserId } from '../auth'
import { createLearningStorageRequest } from '../learning-storage-request'
import { ownPersonaActor } from '../own-persona-actor'

/**
 * O perfil da criança na própria sessão (`x-auth-kids-context: student`): nem a conta adulta, nem o
 * suporte, nem o tablet da escola recebem os arquivos do responsável.
 */
function criancaDoEnvio(headers: Record<string, string | undefined>) {
  if (
    headers['x-auth-kids-context'] !== 'student' ||
    headers['x-auth-impersonator-id'] !== undefined ||
    headers['x-auth-impersonation-mode'] !== undefined
  )
    throw new CreationDropSoDaCriancaError()
  const profileId = resolveUserId(headers)
  if (profileId === resolveAccountId(headers)) throw new CreationDropSoDaCriancaError()
  return { profileId }
}

/**
 * "Trazer arquivo para a criança" (Criações, 16/12/2026), o lado da criança:
 * `GET /members/creation-drops?tool=pinta|molda` lê os arquivos que esperam (com a chave, só para o
 * BFF assinar) e `POST /members/creation-drops/:dropId/ack` confirma que a ferramenta importou.
 */
export function creationDropsRoutes(deps: {
  service: Pick<CreationDropsService, 'list' | 'ack'> | undefined
  /** As marcas dos jogos do Estúdio, o lado da criança (18/12/2026). */
  studioGameMarks?: Pick<StudioGameMarksService, 'claimRename' | 'list' | 'remove' | 'resolve'>
  /** As marcas dos desenhos do Pinta (19/12/2026): as mesmas regras, outra ferramenta. */
  pintaDrawingMarks?: Pick<StudioGameMarksService, 'claimRename' | 'list' | 'remove' | 'resolve'>
  /** As marcas dos modelos do Molda (19/12/2026): as mesmas regras. */
  moldaModelMarks?: Pick<StudioGameMarksService, 'claimRename' | 'list' | 'remove' | 'resolve'>
  /** As marcas das músicas do Sonora (29/12/2026): as mesmas regras. */
  sonoraSongMarks?: Pick<StudioGameMarksService, 'claimRename' | 'list' | 'remove' | 'resolve'>
  /**
   * As marcas das ideias do Pensa (19/12/2026): ao ler, o servidor apaga de vez as ideias tiradas
   * há mais de 30 dias (o Pensa não guarda nada no aparelho).
   */
  pensaIdeaMarks?: Pick<PensaIdeaMarksService, 'claimRename' | 'list' | 'remove' | 'resolve'>
  learner?: Pick<ResolveLearnerExecutionService, 'resolve'>
  clock?: () => Date
  internalToken: string | undefined
}) {
  const servico = () => {
    if (!deps.service) throw new GuardianCreationsUnavailableError()
    return deps.service
  }
  const marks = () => {
    if (!deps.studioGameMarks) throw new GuardianCreationsUnavailableError()
    return deps.studioGameMarks
  }
  const drawingMarks = () => {
    if (!deps.pintaDrawingMarks) throw new GuardianCreationsUnavailableError()
    return deps.pintaDrawingMarks
  }
  const modelMarks = () => {
    if (!deps.moldaModelMarks) throw new GuardianCreationsUnavailableError()
    return deps.moldaModelMarks
  }
  const songMarks = () => {
    if (!deps.sonoraSongMarks) throw new GuardianCreationsUnavailableError()
    return deps.sonoraSongMarks
  }
  const ideaMarks = () => {
    if (!deps.pensaIdeaMarks) throw new GuardianCreationsUnavailableError()
    return deps.pensaIdeaMarks
  }
  const removedBody = t.Object(
    {
      itemId: t.String({ pattern: GUARDIAN_CREATION_ITEM_ID_PATTERN }),
      name: t.String({ minLength: 1, maxLength: 200 }),
    },
    { additionalProperties: false },
  )
  const resolveBody = t.Object(
    {
      resolution: t.Union([
        t.Literal('deleted'),
        t.Literal('applied'),
        t.Literal('restored'),
        t.Literal('claim-rename'),
      ]),
    },
    { additionalProperties: false },
  )
  const context = async (headers: Record<string, string | undefined>) => {
    const child = criancaDoEnvio(headers)
    if (!deps.learner) throw new GuardianCreationsUnavailableError()
    const scope = await createLearningStorageRequest({
      headers,
      internalToken: deps.internalToken,
      learner: deps.learner,
      clock: deps.clock,
    }).resolve()
    if (scope.kind !== 'learner_profile' || scope.scope.identity.profileId !== child.profileId)
      throw new CreationDropSoDaCriancaError()
    return scope
  }
  return (
    new Elysia()
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      })
      .get(
        '/members/creation-drops',
        async ({ headers, query }) => servico().list(await context(headers), query.tool),
        {
          query: t.Object(
            { tool: t.Union([t.Literal('pinta'), t.Literal('molda')]) },
            { additionalProperties: false },
          ),
        },
      )
      .post(
        '/members/creation-drops/:dropId/ack',
        async ({ headers, params }) => servico().ack(await context(headers), params.dropId),
        { params: t.Object({ dropId: t.String({ format: 'uuid' }) }) },
      )
      // As marcas dos jogos do Estúdio (galeria do Estúdio da Faísca, 18/12/2026): o "Tirar daqui"
      // grava a marca; ao abrir o Estúdio, o host lê as abertas e confirma o que fez com cada uma.
      .get(
        '/members/studio-game-marks',
        async ({ headers }) => marks().list(await context(headers)),
        { query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/studio-game-marks/removed',
        async ({ headers, body }) => marks().remove(await context(headers), body),
        {
          body: t.Object(
            {
              itemId: t.String({ pattern: GUARDIAN_CREATION_ITEM_ID_PATTERN }),
              name: t.String({ minLength: 1, maxLength: 200 }),
            },
            { additionalProperties: false },
          ),
        },
      )
      .post(
        '/members/studio-game-marks/:markId/resolve',
        async ({ headers, params, body }) =>
          body.resolution === 'claim-rename'
            ? marks().claimRename(await context(headers), params.markId)
            : marks().resolve(await context(headers), params.markId, body),
        { params: t.Object({ markId: t.String({ format: 'uuid' }) }), body: resolveBody },
      )
      // As marcas dos desenhos do Pinta (galeria do Pinta da Faísca, 19/12/2026): o mesmo jeito.
      .get(
        '/members/pinta-drawing-marks',
        async ({ headers }) => drawingMarks().list(await context(headers)),
        { query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/pinta-drawing-marks/removed',
        async ({ headers, body }) => drawingMarks().remove(await context(headers), body),
        { body: removedBody },
      )
      .post(
        '/members/pinta-drawing-marks/:markId/resolve',
        async ({ headers, params, body }) =>
          body.resolution === 'claim-rename'
            ? drawingMarks().claimRename(await context(headers), params.markId)
            : drawingMarks().resolve(await context(headers), params.markId, body),
        { params: t.Object({ markId: t.String({ format: 'uuid' }) }), body: resolveBody },
      )
      // As marcas dos modelos do Molda (galeria do Molda da Faísca, 19/12/2026): o mesmo jeito.
      .get(
        '/members/molda-model-marks',
        async ({ headers }) => modelMarks().list(await context(headers)),
        { query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/molda-model-marks/removed',
        async ({ headers, body }) => modelMarks().remove(await context(headers), body),
        { body: removedBody },
      )
      .post(
        '/members/molda-model-marks/:markId/resolve',
        async ({ headers, params, body }) =>
          body.resolution === 'claim-rename'
            ? modelMarks().claimRename(await context(headers), params.markId)
            : modelMarks().resolve(await context(headers), params.markId, body),
        { params: t.Object({ markId: t.String({ format: 'uuid' }) }), body: resolveBody },
      )
      // As marcas das músicas do Sonora (29/12/2026): o mesmo jeito.
      .get(
        '/members/sonora-song-marks',
        async ({ headers }) => songMarks().list(await context(headers)),
        { query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/sonora-song-marks/removed',
        async ({ headers, body }) => songMarks().remove(await context(headers), body),
        { body: removedBody },
      )
      .post(
        '/members/sonora-song-marks/:markId/resolve',
        async ({ headers, params, body }) =>
          body.resolution === 'claim-rename'
            ? songMarks().claimRename(await context(headers), params.markId)
            : songMarks().resolve(await context(headers), params.markId, body),
        { params: t.Object({ markId: t.String({ format: 'uuid' }) }), body: resolveBody },
      )
      // As marcas das ideias do Pensa (galeria do Pensa da Faísca, 19/12/2026): o mesmo jeito, e a
      // leitura apaga de vez as ideias vencidas pelo apagar do Pensa, na sessão da criança.
      .get(
        '/members/pensa-idea-marks',
        async ({ headers }) => {
          const scope = await context(headers)
          return ideaMarks().list(scope, ownPersonaActor(headers))
        },
        { query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/pensa-idea-marks/removed',
        async ({ headers, body }) => ideaMarks().remove(await context(headers), body),
        { body: removedBody },
      )
      .post(
        '/members/pensa-idea-marks/:markId/resolve',
        async ({ headers, params, body }) =>
          body.resolution === 'claim-rename'
            ? ideaMarks().claimRename(await context(headers), params.markId)
            : ideaMarks().resolve(await context(headers), params.markId, body),
        { params: t.Object({ markId: t.String({ format: 'uuid' }) }), body: resolveBody },
      )
  )
}
