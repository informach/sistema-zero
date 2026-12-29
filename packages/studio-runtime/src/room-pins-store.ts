import { isStudioPublicationHash, isStudioPublicationId } from '@sistemazero/core/studio'

/**
 * MP-27: o pin de uma revisão por sala. Cada sala aberta sobre uma publicação prende a revisão que
 * usa; o coletor de lixo nunca apaga uma revisão presa por um pin dentro do prazo, mesmo que ela
 * já tenha saído do histórico da publicação. Fica fora de `published/` (o coletor só apaga lá) e
 * não guarda nada de pessoa: só a publicação, a revisão e a referência da sala.
 */
export interface RoomPin {
  playId: string
  revision: string
  /** SHA-256 de `source.json` da revisão, gravado no pin: vale mesmo fora do histórico. */
  sourceHash: string
  /** A referência da sala no runtime (a chave de criação que o BFF prende à sala). */
  roomId: string
  generation: number
  rightsEpoch: number
  leaseUntil: number
  createdAt: number
}

/** O mínimo do R2 que os pins usam (o mesmo contrato do `PublicationBucket`). */
export interface RoomPinBucket {
  list(options: { prefix: string; limit: number; cursor?: string }): Promise<{
    objects: { key: string; uploaded: Date }[]
    truncated: boolean
    cursor?: string
  }>
  get(key: string): Promise<{ size: number; text(): Promise<string> } | null>
  put(key: string, value: string): Promise<unknown>
  delete(keys: string[]): Promise<void>
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const roomPinPrefix = (playId: string) => `room-pins/${playId}/`
export const roomPinKey = (playId: string, roomId: string) =>
  `${roomPinPrefix(playId)}${roomId}.json`

/** Uma publicação nunca tem mais pins do que isto (três salas por autor; folga para repetição). */
export const MAX_PINS_PER_PUBLICATION = 64

export function parseRoomPin(value: unknown): RoomPin | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const pin = value as Record<string, unknown>
  const integer = (input: unknown, min: number) =>
    typeof input === 'number' && Number.isSafeInteger(input) && input >= min
  if (
    !isStudioPublicationId(pin.playId) ||
    !isStudioPublicationHash(pin.revision) ||
    !isStudioPublicationHash(pin.sourceHash) ||
    typeof pin.roomId !== 'string' ||
    !UUID.test(pin.roomId) ||
    !integer(pin.generation, 1) ||
    !integer(pin.rightsEpoch, 0) ||
    !integer(pin.leaseUntil, 1) ||
    !integer(pin.createdAt, 0)
  )
    return null
  return {
    playId: pin.playId,
    revision: pin.revision,
    sourceHash: pin.sourceHash,
    roomId: pin.roomId,
    generation: pin.generation as number,
    rightsEpoch: pin.rightsEpoch as number,
    leaseUntil: pin.leaseUntil as number,
    createdAt: pin.createdAt as number,
  }
}

export async function readRoomPin(
  bucket: Pick<RoomPinBucket, 'get'>,
  playId: string,
  roomId: string,
): Promise<RoomPin | null> {
  if (!isStudioPublicationId(playId) || !UUID.test(roomId)) return null
  const stored = await bucket.get(roomPinKey(playId, roomId))
  if (!stored || stored.size > 4096) return null
  try {
    const pin = parseRoomPin(JSON.parse(await stored.text()))
    return pin && pin.playId === playId && pin.roomId === roomId ? pin : null
  } catch {
    return null
  }
}

/**
 * Os pins de uma publicação. `valid`: os dentro do prazo (seguram revisões); `expired`: os que o
 * coletor pode apagar. Pin ilegível segura TUDO (`unreadable`), como o registro ilegível no coletor:
 * ilegível não prova nada.
 */
export async function listRoomPins(bucket: RoomPinBucket, playId: string, now: number) {
  const page = await bucket.list({ prefix: roomPinPrefix(playId), limit: MAX_PINS_PER_PUBLICATION })
  const valid: RoomPin[] = []
  const expired: string[] = []
  let unreadable = page.truncated
  for (const file of page.objects) {
    if (!file.key.startsWith(roomPinPrefix(playId))) continue
    const roomId = file.key.slice(roomPinPrefix(playId).length).replace(/\.json$/, '')
    const pin = await readRoomPin(bucket, playId, roomId)
    if (!pin) {
      unreadable = true
      continue
    }
    if (pin.leaseUntil > now) valid.push(pin)
    else expired.push(file.key)
  }
  return { valid, expired, unreadable }
}

/** Apaga todos os pins de uma publicação (moderação ou retirada da reserva). */
export async function deleteRoomPins(bucket: RoomPinBucket, playId: string) {
  const prefix = roomPinPrefix(playId)
  const page = await bucket.list({ prefix, limit: 1000 })
  const keys = page.objects.map((file) => file.key).filter((key) => key.startsWith(prefix))
  if (keys.length) await bucket.delete(keys)
}
