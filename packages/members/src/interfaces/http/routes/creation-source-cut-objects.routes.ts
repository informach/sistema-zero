import {
  CREATION_HISTORY_OBJECTS_PATH,
  CreationHistoryObjectClaimSchema,
  CreationHistoryObjectMeasureSchema,
} from '@sistemazero/core/creations/creation-history-import-wire'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { CreationHistoryUnavailableError } from '../../../domain/creations/creation-history'
import type { CreationHistoryImportRepository } from '../../../domain/ports/creation-history-import.port'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

/**
 * Virada, lotes V4 e V7a: a rota privada dos bytes da importação. Só o token interno e o
 * member-shell; nenhuma identidade de usuário entra. Montada no Members desde o lote V7a (a rede
 * privada, para o trabalhador dos bytes que o operador roda no contêiner do app com o R2, ver
 * `scripts/criacoes/copiar-bytes.ts` e `member-shell/scripts/remote/criacoes-copia-bytes.ts`), e
 * NUNCA no gateway público.
 */
export interface CreationSourceCutObjectsRoutesDeps {
  internalToken: string | undefined
  imports: Pick<CreationHistoryImportRepository, 'claimPrecopies' | 'measurePrecopy'>
}
export function creationSourceCutObjectsRoutes(deps: CreationSourceCutObjectsRoutesDeps) {
  return new Elysia({ prefix: CREATION_HISTORY_OBJECTS_PATH })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim()) throw new CreationHistoryUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      assertMemberShellConsumer(headers['x-consumer-id'])
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Use o contrato interno dos bytes da importação.')
    })
    .post(
      '/claim',
      async ({ body, set }) => {
        const entries = await deps.imports.claimPrecopies(body)
        if (!entries.length) {
          set.status = 204
          return
        }
        return { entries }
      },
      { body: CreationHistoryObjectClaimSchema },
    )
    .post('/measure', ({ body }) => deps.imports.measurePrecopy(body), {
      body: CreationHistoryObjectMeasureSchema,
    })
}
