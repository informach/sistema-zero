import { Elysia } from 'elysia'
import type { ProfileClassBandsService } from '../../application/profile-class-bands.service'
import { requireInternalConsumer } from './auth'

/**
 * `POST /institutions/internal/profile-class-bands` (trilhas por faixa, T3): só o consumidor HMAC
 * `members`, com o token interno e sem identidade de pessoa. O corpo é validado uma vez, pelo
 * contrato do core no serviço (`ProfileClassBandsRequestSchema`).
 */
export function profileClassBandsRoutes(deps: {
  bands: Pick<ProfileClassBandsService, 'execute'>
  internalToken: string | undefined
}) {
  return new Elysia({ prefix: '/institutions/internal' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalConsumer(headers, 'members', deps.internalToken)
    })
    .post('/profile-class-bands', ({ body }) => deps.bands.execute(body))
}
