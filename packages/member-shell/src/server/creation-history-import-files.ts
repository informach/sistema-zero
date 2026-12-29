import 'server-only'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import {
  CREATION_HISTORY_OBJECTS_PATH,
  CreationHistoryObjectClaimResultSchema,
  type CreationHistoryObjectEntry,
  type CreationHistoryObjectMeasurement,
  CreationHistoryObjectMeasureResultSchema,
} from '@sistemazero/core/creations/creation-history-import-wire'
import { CREATION_BLOB_CONTENT_TYPE } from './creation-download'
import { r2CreateObjectUgc, r2GetObjectUgc } from './r2'

/**
 * Virada, lote V4 (escuro): o caminho dos bytes da importação do histórico das criações. Lê cada
 * objeto V1 imutável e grava os mesmos bytes na chave canônica só se ela ainda não existe
 * (`r2CreateObjectUgc`, `If-None-Match: *`: o R2 recusa com 412 e nunca sobrescreve). Depois lê o
 * destino, abre o gzip, confere o JSON e devolve a medida (sha256 do gzip e do JSON, tamanhos). O
 * Members compõe o recibo e só aceita bytes idênticos e iguais à linha V1. Nenhuma rota viva chama
 * este módulo: desde o lote V7a o operador roda uma passada pelo `railway ssh` no contêiner do app
 * com o R2 (`creation-history-copy-run.ts`), falando com o Members pela rede privada (token interno,
 * nunca o gateway público). O V1 nunca é apagado.
 */
export interface CreationHistoryImportTransport {
  post(path: string, body: unknown): Promise<{ status: number; body: unknown }>
}

const MAX_GZIP_BYTES = 40 * 1024 * 1024
const MAX_JSON_BYTES = 128 * 1024 * 1024
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

async function readWholeObject(key: string): Promise<Uint8Array | null> {
  const object = await r2GetObjectUgc(key)
  if (!object) return null
  const reader = object.body.getReader(),
    chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_GZIP_BYTES) {
      await reader.cancel()
      throw new Error('Objeto acima do teto da importação.')
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return bytes
}

/** O JSON dentro do gzip precisa abrir; um objeto que não abre fica sem recibo. */
function openJson(bytes: Uint8Array): Uint8Array {
  const json = gunzipSync(bytes, { maxOutputLength: MAX_JSON_BYTES })
  JSON.parse(json.toString('utf8'))
  return new Uint8Array(json)
}

export function measureCreationHistoryCopy(
  source: Uint8Array,
  target: Uint8Array,
): CreationHistoryObjectMeasurement {
  return {
    sourceGzipSha256: sha256(source),
    targetGzipSha256: sha256(target),
    sourceJsonSha256: sha256(openJson(source)),
    targetJsonSha256: sha256(openJson(target)),
    sourceBytes: source.byteLength,
    targetBytes: target.byteLength,
  }
}

function sameBytes(left: Uint8Array, right: Uint8Array) {
  if (left.byteLength !== right.byteLength) return false
  for (let index = 0; index < left.byteLength; index++)
    if (left[index] !== right[index]) return false
  return true
}

function sameKeys(entry: CreationHistoryObjectEntry) {
  return (
    createHash('sha256').update(entry.sourceKey).digest('hex') === entry.sourceKeyHash &&
    createHash('sha256').update(entry.targetKey).digest('hex') === entry.targetKeyHash
  )
}

/** Grava só se a chave não existe; `false` quando já existia (412). */
function createObject(key: string, bytes: Uint8Array) {
  // Todo objeto da importação é uma criação em gzip (o trabalhador só mede gzip de JSON).
  return r2CreateObjectUgc({ key, body: bytes, contentType: CREATION_BLOB_CONTENT_TYPE })
}

/** Uma passada pela fila: cada objeto planejado é copiado, medido e registrado uma vez. */
export async function copyCreationHistoryImportObjects(deps: {
  transport: CreationHistoryImportTransport
  /** Grava só se a chave não existe (`If-None-Match: *`); `false` quando já existia. */
  createObject?: (key: string, bytes: Uint8Array) => Promise<boolean>
  readObject?: (key: string) => Promise<Uint8Array | null>
  limit?: number
  maxPages?: number
}) {
  const create = deps.createObject ?? createObject,
    read = deps.readObject ?? readWholeObject,
    limit = deps.limit ?? 50
  let measured = 0,
    replayed = 0,
    missing = 0,
    conflicts = 0,
    failed = 0,
    unavailable = false,
    after: string | null = null
  for (let page = 0; page < (deps.maxPages ?? 1000); page++) {
    let claim: { status: number; body: unknown }
    try {
      claim = await deps.transport.post(`${CREATION_HISTORY_OBJECTS_PATH}/claim`, { after, limit })
    } catch {
      unavailable = true
      break
    }
    if (claim.status === 204) break
    const parsed = CreationHistoryObjectClaimResultSchema.safeParse(claim.body)
    if (claim.status !== 200 || !parsed.success) {
      unavailable = true
      break
    }
    for (const entry of parsed.data.entries) {
      try {
        if (!sameKeys(entry)) throw new Error('Chave do recibo divergente.')
        const source = await read(entry.sourceKey)
        if (!source) {
          missing++
          continue
        }
        // A gravação é condicional no próprio R2: um destino que já existe nunca é sobrescrito,
        // nem numa corrida entre dois trabalhadores. Se ele tem bytes diferentes (a cópia de
        // outra linha que reaproveitou a chave), o objeto fica sem recibo e a chave segue
        // bloqueada.
        await create(entry.targetKey, source)
        const target = await read(entry.targetKey)
        if (!target) throw new Error('A cópia não apareceu no destino.')
        if (!sameBytes(target, source)) {
          conflicts++
          continue
        }
        const response = await deps.transport.post(`${CREATION_HISTORY_OBJECTS_PATH}/measure`, {
          sourceKeyHash: entry.sourceKeyHash,
          targetKeyHash: entry.targetKeyHash,
          planHash: entry.planHash,
          measurement: measureCreationHistoryCopy(source, target),
        })
        const result = CreationHistoryObjectMeasureResultSchema.safeParse(response.body)
        if (response.status !== 200 || !result.success) throw new Error('Recibo recusado.')
        if (result.data.state === 'replayed') replayed++
        else measured++
      } catch {
        failed++
      }
    }
    const last = parsed.data.entries.at(-1)
    after = last ? `${last.sourceKeyHash}:${last.targetKeyHash}:${last.planHash}` : null
    if (parsed.data.entries.length < limit) break
  }
  return { measured, replayed, missing, conflicts, failed, unavailable }
}
