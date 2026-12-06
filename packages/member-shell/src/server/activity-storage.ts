import 'server-only'
import type { ActivityStorage } from '../routes/activity-player'
import { bufferFromStream, r2CreateObjectPrivate, r2GetObjectPrivate } from './r2'

/**
 * Bucket privado das atividades (`R2_PRIVATE_BUCKET`, o mesmo em que o Admin grava os materiais
 * da P1-10): o projeto da tentativa da criança (Kids) e o da demonstração do responsável
 * (Família). Os dois apps precisam apontar para o MESMO bucket. Criar é atômico: a chave é
 * derivada do conteúdo, então repetir não troca bytes.
 */
export const privateActivityStorage: ActivityStorage = {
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
