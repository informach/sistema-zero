import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { HubShowcaseCursorSchema } from '@sistemazero/core/hub-subject-report'
import { GUARDIAN_CREATION_ITEM_ID_PATTERN } from '@sistemazero/core/parent-controls/guardian-creations'
import { Elysia, t } from 'elysia'
import type { GetGuardianCourseProgressService } from '../../../application/guardians/get-guardian-course-progress.service'
import type { GetGuardianDashboardService } from '../../../application/guardians/get-guardian-dashboard.service'
import type { GetGuardianGamesService } from '../../../application/guardians/get-guardian-games.service'
import type { GetGuardianLessonNotesService } from '../../../application/guardians/get-guardian-lesson-notes.service'
import type { GuardianCreationsService } from '../../../application/guardians/guardian-creations.service'
import type { GuardianPensaIdeasService } from '../../../application/guardians/guardian-pensa-ideas.service'
import type { GuardianStudioGamesService } from '../../../application/guardians/guardian-studio-games.service'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import { assertInternalCaller } from '../auth'
import { resolveParentActor } from '../parent-actor'

const CreationToolParam = t.Union([t.Literal('pinta'), t.Literal('molda')])

/** Reporting is independent of purchase, creator login and the child's Study session. */
export function guardianProgressRoutes(deps: {
  service:
    | (Pick<GetGuardianCourseProgressService, 'execute'> &
        Partial<Pick<GetGuardianCourseProgressService, 'gameDestination'>>)
    | undefined
  dashboard?: Pick<GetGuardianDashboardService, 'execute'>
  games?: Pick<GetGuardianGamesService, 'execute'>
  /** "O que contou nas aulas": os registros recentes do que a criança escreveu ou falou na aula. */
  lessonNotes?: Pick<GetGuardianLessonNotesService, 'execute' | 'drawings' | 'investigations'>
  /** As criações da criança na aba Criações do Família (16/12/2026). */
  creations?: Pick<
    GuardianCreationsService,
    'list' | 'download' | 'drops' | 'createDrop' | 'cancelDrop'
  >
  /** Os jogos do Estúdio: os tirados, o trazer de volta e o nome novo (18/12/2026). */
  studioGames?: Pick<
    GuardianStudioGamesService,
    'list' | 'remove' | 'restore' | 'rename' | 'cancelRename'
  >
  /** Os desenhos do Pinta (19/12/2026): o mesmo serviço, com a ferramenta `pinta`. */
  pintaDrawings?: Pick<
    GuardianStudioGamesService,
    'list' | 'remove' | 'restore' | 'rename' | 'cancelRename'
  >
  /** Os modelos do Molda (19/12/2026): o mesmo serviço, com a ferramenta `molda`. */
  moldaModels?: Pick<
    GuardianStudioGamesService,
    'list' | 'remove' | 'restore' | 'rename' | 'cancelRename'
  >
  sonoraSongs?: Pick<
    GuardianStudioGamesService,
    'list' | 'remove' | 'restore' | 'rename' | 'cancelRename'
  >
  /** As ideias do Pensa (19/12/2026): o mesmo serviço, com a ferramenta `pensa`. */
  pensaIdeas?: Pick<
    GuardianStudioGamesService,
    'list' | 'remove' | 'restore' | 'rename' | 'cancelRename'
  >
  /** A baixa de uma ideia do Pensa (19/12/2026): o documento do quadro. */
  pensaIdeaDownload?: Pick<GuardianPensaIdeasService, 'download'>
  internalToken: string | undefined
}) {
  const creations = () => {
    if (!deps.creations) throw new ParentAuthorityUnavailableError()
    return deps.creations
  }
  const studioGames = () => {
    if (!deps.studioGames) throw new ParentAuthorityUnavailableError()
    return deps.studioGames
  }
  const pintaDrawings = () => {
    if (!deps.pintaDrawings) throw new ParentAuthorityUnavailableError()
    return deps.pintaDrawings
  }
  const moldaModels = () => {
    if (!deps.moldaModels) throw new ParentAuthorityUnavailableError()
    return deps.moldaModels
  }
  const sonoraSongs = () => {
    if (!deps.sonoraSongs) throw new ParentAuthorityUnavailableError()
    return deps.sonoraSongs
  }
  const pensaIdeas = () => {
    if (!deps.pensaIdeas) throw new ParentAuthorityUnavailableError()
    return deps.pensaIdeas
  }
  const pensaIdeaDownload = () => {
    if (!deps.pensaIdeaDownload) throw new ParentAuthorityUnavailableError()
    return deps.pensaIdeaDownload
  }
  const gameParams = t.Object({
    profileId: t.String({ format: 'uuid' }),
    gameId: t.String({ pattern: GUARDIAN_CREATION_ITEM_ID_PATTERN }),
  })
  const noQuery = (request: Request, message: string) => {
    if (new URL(request.url).searchParams.size > 0) throw new ValidationError(message)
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
        '/members/parents/children/:profileId/games',
        ({ headers, params, query, request }) => {
          if (
            [...new URL(request.url).searchParams.keys()].some(
              (key) => !['afterAt', 'afterId'].includes(key),
            ) ||
            Boolean(query.afterAt) !== Boolean(query.afterId)
          )
            throw new ValidationError('Cursor dos jogos inválido.')
          if (!deps.games) throw new ParentAuthorityUnavailableError()
          const after =
            query.afterAt && query.afterId
              ? HubShowcaseCursorSchema.parse({ createdAt: query.afterAt, id: query.afterId })
              : null
          return deps.games.execute(resolveParentActor(headers), params.profileId, { after })
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object(
            { afterAt: t.Optional(t.String()), afterId: t.Optional(t.String({ format: 'uuid' })) },
            { additionalProperties: false },
          ),
        },
      )
      .get(
        '/members/parents/children/:profileId/lesson-notes',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta dos registros não aceita filtros.')
          if (!deps.lessonNotes) throw new ParentAuthorityUnavailableError()
          return deps.lessonNotes.execute(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/lesson-drawings',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta dos desenhos não aceita filtros.')
          if (!deps.lessonNotes) throw new ParentAuthorityUnavailableError()
          return deps.lessonNotes.drawings(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      // O diário de testes do Inventor (11/12/2026): os testes recentes, com a aula e a parte.
      .get(
        '/members/parents/children/:profileId/investigations',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta dos testes não aceita filtros.')
          if (!deps.lessonNotes) throw new ParentAuthorityUnavailableError()
          return deps.lessonNotes.investigations(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      // Criações na área do responsável (16/12/2026): a lista e a baixa com `read_progress`; o
      // "Trazer arquivo para a criança" com `manage_consents`. A chave do arquivo vai só ao BFF.
      // Os jogos do Estúdio (galeria do Estúdio da Faísca, 18/12/2026): a lista com
      // `read_progress`; trazer de volta e o nome novo com `manage_consents`. O adulto nunca grava
      // nas criações da criança: o nome novo espera o aparelho dela.
      .get(
        '/members/parents/children/:profileId/studio-games',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A consulta dos jogos não aceita filtros.')
          return studioGames().list(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .post(
        '/members/parents/children/:profileId/studio-games/:gameId/remove',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Tirar da galeria não aceita filtros.')
          return studioGames().remove(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/parents/children/:profileId/studio-games/:gameId/restore',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Trazer de volta não aceita filtros.')
          return studioGames().restore(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .put(
        '/members/parents/children/:profileId/studio-games/:gameId/name',
        ({ headers, params, body, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'O nome novo não aceita filtros.')
          return studioGames().rename(actor, params.profileId, params.gameId, body)
        },
        {
          params: gameParams,
          query: t.Object({}, { additionalProperties: false }),
          body: t.Object(
            { name: t.String({ minLength: 1, maxLength: 200 }) },
            { additionalProperties: false },
          ),
        },
      )
      .delete(
        '/members/parents/children/:profileId/studio-games/:gameId/name',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Desistir do nome não aceita filtros.')
          return studioGames().cancelRename(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      // Os desenhos do Pinta (galeria do Pinta da Faísca, 19/12/2026): as mesmas regras dos jogos.
      .get(
        '/members/parents/children/:profileId/pinta-drawings',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A consulta dos desenhos não aceita filtros.')
          return pintaDrawings().list(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .post(
        '/members/parents/children/:profileId/pinta-drawings/:gameId/remove',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Tirar da galeria não aceita filtros.')
          return pintaDrawings().remove(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/parents/children/:profileId/pinta-drawings/:gameId/restore',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Trazer de volta não aceita filtros.')
          return pintaDrawings().restore(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .put(
        '/members/parents/children/:profileId/pinta-drawings/:gameId/name',
        ({ headers, params, body, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'O nome novo não aceita filtros.')
          return pintaDrawings().rename(actor, params.profileId, params.gameId, body)
        },
        {
          params: gameParams,
          query: t.Object({}, { additionalProperties: false }),
          body: t.Object(
            { name: t.String({ minLength: 1, maxLength: 200 }) },
            { additionalProperties: false },
          ),
        },
      )
      .delete(
        '/members/parents/children/:profileId/pinta-drawings/:gameId/name',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Desistir do nome não aceita filtros.')
          return pintaDrawings().cancelRename(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      // Os modelos do Molda (galeria do Molda da Faísca, 19/12/2026): as mesmas regras dos jogos.
      .get(
        '/members/parents/children/:profileId/molda-models',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A consulta dos modelos não aceita filtros.')
          return moldaModels().list(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .post(
        '/members/parents/children/:profileId/molda-models/:gameId/remove',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Tirar da galeria não aceita filtros.')
          return moldaModels().remove(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/parents/children/:profileId/molda-models/:gameId/restore',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Trazer de volta não aceita filtros.')
          return moldaModels().restore(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .put(
        '/members/parents/children/:profileId/molda-models/:gameId/name',
        ({ headers, params, body, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'O nome novo não aceita filtros.')
          return moldaModels().rename(actor, params.profileId, params.gameId, body)
        },
        {
          params: gameParams,
          query: t.Object({}, { additionalProperties: false }),
          body: t.Object(
            { name: t.String({ minLength: 1, maxLength: 200 }) },
            { additionalProperties: false },
          ),
        },
      )
      .delete(
        '/members/parents/children/:profileId/molda-models/:gameId/name',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Desistir do nome não aceita filtros.')
          return moldaModels().cancelRename(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      // As músicas do Sonora: as mesmas regras dos jogos.
      .get(
        '/members/parents/children/:profileId/sonora-songs',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A consulta das músicas não aceita filtros.')
          return sonoraSongs().list(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .post(
        '/members/parents/children/:profileId/sonora-songs/:gameId/remove',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Tirar da galeria não aceita filtros.')
          return sonoraSongs().remove(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/parents/children/:profileId/sonora-songs/:gameId/restore',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Trazer de volta não aceita filtros.')
          return sonoraSongs().restore(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .put(
        '/members/parents/children/:profileId/sonora-songs/:gameId/name',
        ({ headers, params, body, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'O nome novo não aceita filtros.')
          return sonoraSongs().rename(actor, params.profileId, params.gameId, body)
        },
        {
          params: gameParams,
          query: t.Object({}, { additionalProperties: false }),
          body: t.Object(
            { name: t.String({ minLength: 1, maxLength: 200 }) },
            { additionalProperties: false },
          ),
        },
      )
      .delete(
        '/members/parents/children/:profileId/sonora-songs/:gameId/name',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Desistir do nome não aceita filtros.')
          return sonoraSongs().cancelRename(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      // As ideias do Pensa (galeria do Pensa da Faísca, 19/12/2026): as mesmas regras dos jogos.
      .get(
        '/members/parents/children/:profileId/pensa-ideas',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A consulta das ideias não aceita filtros.')
          return pensaIdeas().list(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .post(
        '/members/parents/children/:profileId/pensa-ideas/:gameId/remove',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Tirar da galeria não aceita filtros.')
          return pensaIdeas().remove(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/members/parents/children/:profileId/pensa-ideas/:gameId/restore',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Trazer de volta não aceita filtros.')
          return pensaIdeas().restore(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      .put(
        '/members/parents/children/:profileId/pensa-ideas/:gameId/name',
        ({ headers, params, body, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'O nome novo não aceita filtros.')
          return pensaIdeas().rename(actor, params.profileId, params.gameId, body)
        },
        {
          params: gameParams,
          query: t.Object({}, { additionalProperties: false }),
          body: t.Object(
            { name: t.String({ minLength: 1, maxLength: 200 }) },
            { additionalProperties: false },
          ),
        },
      )
      .delete(
        '/members/parents/children/:profileId/pensa-ideas/:gameId/name',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Desistir do nome não aceita filtros.')
          return pensaIdeas().cancelRename(actor, params.profileId, params.gameId)
        },
        { params: gameParams, query: t.Object({}, { additionalProperties: false }) },
      )
      // A baixa da ideia do Pensa (19/12/2026): o documento do quadro e o nome do `.pensa.json`
      // (`GuardianPensaIdeaDownloadSchema`); o Pensa não guarda arquivo, então não há chave.
      .get(
        '/members/parents/children/:profileId/pensa-ideas/:gameId/download',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A baixa da ideia não aceita filtros.')
          return pensaIdeaDownload().download(actor, params.profileId, params.gameId)
        },
        {
          params: t.Object({
            profileId: t.String({ format: 'uuid' }),
            gameId: t.String({ format: 'uuid' }),
          }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/creations/:tool',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A consulta das criações não aceita filtros.')
          return creations().list(actor, params.profileId, params.tool)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }), tool: CreationToolParam }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/creations/:tool/drops',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A consulta dos envios não aceita filtros.')
          return creations().drops(actor, params.profileId, params.tool)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }), tool: CreationToolParam }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .post(
        '/members/parents/children/:profileId/creations/:tool/drops',
        ({ headers, params, body, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'O envio não aceita filtros.')
          return creations().createDrop(actor, params.profileId, params.tool, body)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }), tool: CreationToolParam }),
          query: t.Object({}, { additionalProperties: false }),
          body: t.Object(
            {
              id: t.String({ format: 'uuid' }),
              key: t.String({ minLength: 1, maxLength: 300 }),
              fileName: t.String({ minLength: 1, maxLength: 120 }),
              sizeBytes: t.Integer({ minimum: 1 }),
            },
            { additionalProperties: false },
          ),
        },
      )
      .delete(
        '/members/parents/children/:profileId/creations/:tool/drops/:dropId',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'O cancelamento não aceita filtros.')
          return creations().cancelDrop(actor, params.profileId, params.tool, params.dropId)
        },
        {
          params: t.Object({
            profileId: t.String({ format: 'uuid' }),
            tool: CreationToolParam,
            dropId: t.String({ format: 'uuid' }),
          }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/creations/:tool/:creationId/download',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'A baixa da criação não aceita filtros.')
          return creations().download(actor, params.profileId, params.tool, params.creationId)
        },
        {
          params: t.Object({
            profileId: t.String({ format: 'uuid' }),
            tool: CreationToolParam,
            creationId: t.String({ pattern: GUARDIAN_CREATION_ITEM_ID_PATTERN }),
          }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/game-destination',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          noQuery(request, 'Esta consulta não aceita filtros.')
          if (!deps.service?.gameDestination) throw new ParentAuthorityUnavailableError()
          return deps.service.gameDestination(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/dashboard',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta de progresso não aceita filtros adicionais.')
          if (!deps.dashboard) throw new ParentAuthorityUnavailableError()
          return deps.dashboard.execute(actor, params.profileId)
        },
        {
          params: t.Object({ profileId: t.String({ format: 'uuid' }) }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
      .get(
        '/members/parents/children/:profileId/courses/:courseId/progress',
        ({ headers, params, request }) => {
          const actor = resolveParentActor(headers)
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A consulta de progresso não aceita filtros adicionais.')
          if (!deps.service) throw new ParentAuthorityUnavailableError()
          return deps.service.execute(actor, params.profileId, params.courseId)
        },
        {
          params: t.Object({
            profileId: t.String({ format: 'uuid' }),
            courseId: t.String({ format: 'uuid' }),
          }),
          query: t.Object({}, { additionalProperties: false }),
        },
      )
  )
}
