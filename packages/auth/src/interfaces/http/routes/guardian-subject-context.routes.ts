import {
  GUARDIAN_SUBJECT_CONTEXT_PATH,
  GuardianSubjectContextRequestSchema,
} from '@sistemazero/core/guardian-subject-context'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ReadGuardianSubjectContextService } from '../../../application/internal/read-guardian-subject-context.service'
import { requireInternalFactSource } from '../internal-auth'

export function guardianSubjectContextRoutes(deps: {
  service: ReadGuardianSubjectContextService
  internalToken: string | undefined
}) {
  return (
    new Elysia()
      // O `onRequest` vale para todo pedido do serviço (roda antes do roteamento): a trava só pode
      // agir no caminho desta rota. Sem isso, o `/readyz` do healthcheck recebia 401 e o deploy do
      // Auth na staging falhava (04/12/2026).
      .onRequest(({ request, set }) => {
        const path = new URL(request.url).pathname
        if (path !== GUARDIAN_SUBJECT_CONTEXT_PATH && path !== `${GUARDIAN_SUBJECT_CONTEXT_PATH}/`)
          return
        set.headers['cache-control'] = 'private, no-store'
        const headers = Object.fromEntries(request.headers)
        requireInternalFactSource(headers, deps.internalToken)
        if (headers['x-consumer-id'] !== 'members' || headers.cookie || new URL(request.url).search)
          throw new UnauthorizedError('Consumidor ou origem interna inválidos.')
      })
      .post(GUARDIAN_SUBJECT_CONTEXT_PATH, ({ body }) => deps.service.execute(body), {
        body: GuardianSubjectContextRequestSchema.unwrap(),
      })
  )
}
