import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomBytes, randomUUID } from 'node:crypto'
import { R2CheckpointStore } from '../../src/infrastructure/storage/r2-checkpoint-store'
import { type S3Storage, startS3Storage } from '../e2e/s3-storage'

/**
 * MP-58: o `R2CheckpointStore` (por `fetch` com a assinatura SigV4 do serviço) contra um servidor
 * S3 que confere a assinatura de verdade (o VersityGW do ensaio, região `auto` como o R2). Prova
 * que a assinatura é aceita por quem não é o nosso código, e que a credencial errada é recusada.
 *
 * Precisa do Docker: roda na fundação do Multiplayer (`scripts/multiplayer/test-foundation.ts`,
 * a mesma que dá o banco e o Redis descartáveis em contêineres) e se pula sem ela.
 */
const enabled = Boolean(process.env.MP_TEST_DATABASE_URL && process.env.MP_TEST_REDIS_URL)

describe.skipIf(!enabled)('MP-58: checkpoints num S3 que confere o SigV4', () => {
  let s3: S3Storage
  let store: R2CheckpointStore

  beforeAll(async () => {
    s3 = await startS3Storage()
    store = new R2CheckpointStore({
      endpoint: s3.endpoint,
      accountId: 'ensaio',
      bucket: s3.bucket,
      accessKeyId: s3.accessKeyId,
      secretAccessKey: s3.secretAccessKey,
    })
  }, 180_000)
  afterAll(async () => {
    await s3?.stop()
  })

  test('grava, relê, lista, apaga; ausente é null', async () => {
    const prefix = `rooms/${randomUUID()}/`
    // Um retrato do kernel de tamanho real (alguns MiB) e lotes pequenos.
    const checkpoint = new Uint8Array(randomBytes(3 * 1024 * 1024))
    const keys = [
      `${prefix}g1/checkpoint/30-a`,
      `${prefix}g1/journal/1-b`,
      `${prefix}g1/journal/2-c`,
    ]
    await store.put(keys[0]!, checkpoint)
    await store.put(keys[1]!, new Uint8Array([1, 2, 3]))
    await store.put(keys[2]!, new Uint8Array([4]))
    expect(Buffer.from((await store.get(keys[0]!))!).equals(Buffer.from(checkpoint))).toBe(true)
    expect((await store.list(prefix, 100)).sort()).toEqual([...keys].sort())
    expect(await store.list(prefix, 2)).toHaveLength(2)
    for (const key of keys) await store.delete(key)
    expect(await store.list(prefix, 100)).toEqual([])
    expect(await store.get(keys[0]!)).toBeNull()
  }, 60_000)

  test('credencial errada e bucket que não existe são erro, não ausência', async () => {
    const key = `rooms/${randomUUID()}/g1/checkpoint/1-a`
    const wrongSecret = new R2CheckpointStore({
      endpoint: s3.endpoint,
      accountId: 'ensaio',
      bucket: s3.bucket,
      accessKeyId: s3.accessKeyId,
      secretAccessKey: 'x'.repeat(48),
    })
    await expect(wrongSecret.put(key, new Uint8Array([1]))).rejects.toMatchObject({ status: 403 })
    await expect(wrongSecret.get(key)).rejects.toMatchObject({ status: 403 })
    const wrongBucket = new R2CheckpointStore({
      endpoint: s3.endpoint,
      accountId: 'ensaio',
      bucket: `${s3.bucket}-outro`,
      accessKeyId: s3.accessKeyId,
      secretAccessKey: s3.secretAccessKey,
    })
    await expect(wrongBucket.get(key)).rejects.toMatchObject({ status: 404, code: 'NoSuchBucket' })
    expect(await store.get(key)).toBeNull()
  }, 60_000)
})
