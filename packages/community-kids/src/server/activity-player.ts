import 'server-only'
import {
  type ActivityStorage,
  createActivityPlayerRoutes,
  createGuardianPairRoutes,
} from '@sistemazero/member-shell/routes/activity-player'
import {
  bufferFromStream,
  r2CreateObjectPrivate,
  r2GetObjectPrivate,
} from '@sistemazero/member-shell/server/r2'
import { shell } from './shell'

/**
 * Bucket privado do Kids (`R2_PRIVATE_BUCKET`, o mesmo em que o Admin grava os materiais da
 * P1-10). Criar é atômico: a chave é derivada do conteúdo, então repetir não troca bytes.
 */
const storage: ActivityStorage = {
  async read(key, maxBytes) {
    const object = await r2GetObjectPrivate(key)
    const bytes = await bufferFromStream(object.body, maxBytes)
    return { bytes, contentType: object.contentType }
  },
  async create(key, bytes, contentType) {
    await r2CreateObjectPrivate({
      key,
      body: bytes,
      contentType,
      cacheControl: 'private, no-store',
    })
  },
}

/** P1-11: player de atividades da criança e dupla na área dos pais (rotas finas em app/api). */
export const activityPlayer = createActivityPlayerRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
  storage,
})
export const guardianPairs = createGuardianPairRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
