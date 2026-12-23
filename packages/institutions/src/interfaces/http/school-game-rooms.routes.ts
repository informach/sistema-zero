import { UnauthorizedError } from '@sistemazero/core/http'
import {
  SCHOOL_ROOM_STANDING_PATH,
  SCHOOL_ROOMS_TOKEN_HEADER,
} from '@sistemazero/core/multiplayer/school-rooms'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { InstitutionSchoolGameRoomsService } from '../../application/institution-school-game-rooms.service'
import { assertInternalCaller, schoolActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const classParams = t.Object({ institutionId: uuid, classId: uuid })
const roomParams = t.Object({ institutionId: uuid, classId: uuid, roomId: uuid })
const playerParams = t.Object({ institutionId: uuid, classId: uuid, roomId: uuid, profileId: uuid })
/** O motivo vai inteiro ao contrato do Core (a régua do "Outro motivo" mora lá). */
const reasonBody = t.Object(
  { reason: t.String({ maxLength: 40 }), text: t.Optional(t.String({ maxLength: 800 })) },
  { additionalProperties: false },
)

/**
 * Multiplayer na escola (23/12/2026): as salas de jogo da turma no app Escola, ao lado das outras
 * telas da turma (prefixo `/institutions/space/:institutionId/school`), pela borda com o
 * `x-internal-token` e `private, no-store`. O vínculo de escola vem do `x-auth-institutions` (o id
 * da URL só escolhe); o convite aceito é conferido no banco e, nas escritas, o vínculo no Auth.
 *
 * - `GET /classes/:classId/game-rooms`: `{enabled, rooms, today}` (professor só nas turmas dele,
 *   coordenação em todas; gestão 403).
 * - `POST /classes/:classId/game-rooms/:roomId/close` e
 *   `.../:roomId/players/:profileId/remove` com `{reason, text?}` (sem motivo: 400).
 * - `PUT /classes/:classId/game-rooms/switch` com `{enabled}`: o combinado da turma.
 * - `GET /game-rooms`: o cartão da Visão da unidade (gestão e coordenação).
 * - `GET /classes/:classId/game-rooms/log?de=&ate=`: o registro completo do período (Relatórios,
 *   gestão e coordenação; só leitura).
 */
export function schoolGameRoomsSpaceRoutes(deps: {
  rooms: InstitutionSchoolGameRoomsService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/space' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/:institutionId/school/classes/:classId/game-rooms',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.rooms.classRooms(
          institutionId,
          params.classId.toLowerCase(),
          schoolActor(headers, institutionId),
        )
      },
      { params: classParams },
    )
    .get(
      '/:institutionId/school/classes/:classId/game-rooms/log',
      ({ params, headers, query }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.rooms.log(
          institutionId,
          params.classId.toLowerCase(),
          { from: query.de, to: query.ate },
          schoolActor(headers, institutionId),
        )
      },
      {
        params: classParams,
        query: t.Object({
          de: t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' }),
          ate: t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' }),
        }),
      },
    )
    .post(
      '/:institutionId/school/classes/:classId/game-rooms/:roomId/close',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.rooms.close(
          institutionId,
          params.classId.toLowerCase(),
          params.roomId,
          body,
          schoolActor(headers, institutionId, { write: true }),
        )
      },
      { params: roomParams, body: reasonBody },
    )
    .post(
      '/:institutionId/school/classes/:classId/game-rooms/:roomId/players/:profileId/remove',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.rooms.remove(
          institutionId,
          params.classId.toLowerCase(),
          params.roomId,
          params.profileId,
          body,
          schoolActor(headers, institutionId, { write: true }),
        )
      },
      { params: playerParams, body: reasonBody },
    )
    .put(
      '/:institutionId/school/classes/:classId/game-rooms/switch',
      ({ params, headers, body }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.rooms.setSwitch(
          institutionId,
          params.classId.toLowerCase(),
          body,
          schoolActor(headers, institutionId, { write: true }),
        )
      },
      {
        params: classParams,
        body: t.Object({ enabled: t.Boolean() }, { additionalProperties: false }),
      },
    )
    .get(
      '/:institutionId/school/game-rooms',
      ({ params, headers }) => {
        const institutionId = params.institutionId.toLowerCase()
        return deps.rooms.unit(institutionId, schoolActor(headers, institutionId))
      },
      { params: t.Object({ institutionId: uuid }) },
    )
}

/**
 * A pergunta do serviço de salas (sem a borda): a turma de agora do aluno do crachá. Só com o token
 * próprio do par (`MULTIPLAYER_SCHOOL_TOKEN`), sem `Authorization` e sem identidade da borda. Sem o
 * token configurado, a rota não existe (401).
 */
export function schoolGameRoomsInternalRoutes(deps: {
  rooms: InstitutionSchoolGameRoomsService
  token?: string
}) {
  return new Elysia().post(
    SCHOOL_ROOM_STANDING_PATH,
    ({ headers, body, set }) => {
      const provided = headers[SCHOOL_ROOMS_TOKEN_HEADER]
      if (
        !deps.token ||
        !provided ||
        !safeEqual(provided, deps.token) ||
        headers.authorization ||
        Object.keys(headers).some((name) => name.toLowerCase().startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Rota interna não configurada.')
      set.headers['cache-control'] = 'private, no-store'
      return deps.rooms.standing(body)
    },
    {
      body: t.Object(
        { institutionId: uuid, profileId: uuid, sessionId: uuid },
        { additionalProperties: false },
      ),
    },
  )
}
