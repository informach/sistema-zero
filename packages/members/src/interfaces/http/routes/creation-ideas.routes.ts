import { activeIdeas, saveCreationIdeaSchema } from '@sistemazero/core/creation-ideas'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { CreationIdeasRepository } from '../../../infrastructure/persistence/drizzle/creation-ideas.repository'
import { assertInternalCaller, resolveAdultLearnerId } from '../auth'
import { editorialActor, type Headers } from './editorial.routes'

function admin(headers: Headers) {
  const actor = editorialActor(headers, true)
  if (!TEAM_ADMIN_ROLES.some((r) => r === actor.role))
    throw new ForbiddenError('Apenas a administração pode gerenciar o acervo.')
  return actor
}

export function creationIdeasRoutes({
  store,
  internalToken,
}: {
  store: Pick<CreationIdeasRepository, 'list' | 'save'>
  internalToken: string | undefined
}) {
  return new Elysia({ name: 'creation-ideas' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!internalToken?.trim()) throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], internalToken)
      if (headers['x-auth-app'] && headers['x-auth-app'] !== 'familia')
        throw new ForbiddenError('Use sua conta do Família.')
    })
    .get('/members/parents/creation-ideas', async ({ headers }) => {
      resolveAdultLearnerId(headers)
      return activeIdeas(await store.list(), Date.now())
    })
    .get('/members/admin/creation-ideas', ({ headers }) => {
      admin(headers)
      return store.list()
    })
    .post(
      '/members/admin/creation-ideas',
      async ({ headers, body, set }) => {
        const actor = admin(headers)
        const input = saveCreationIdeaSchema.safeParse(body)
        if (!input.success) throw new ValidationError('Confira os campos e as datas da ideia.')
        const item = await store.save(input.data, actor.userId)
        if (item) return item
        set.status = 409
        return {
          error: {
            code: 'VERSION_CONFLICT',
            message:
              'Outra pessoa atualizou esta ideia. Confira a versão mais recente antes de salvar.',
          },
        }
      },
      { body: t.Unknown() },
    )
}
