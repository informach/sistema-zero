import 'server-only'
import { createHash } from 'node:crypto'
import {
  DEMO_PRIVATE_PURPOSE,
  type DemoPrivateJob,
  DemoPrivateJobSchema,
  DemoPrivateReceiptSchema,
  demoPrivateTombstone,
} from '@sistemazero/core/activity-demo-private'
import type { CanonicalRetirementGateway } from './canonical-creation-retirement'
import {
  bufferFromStream,
  r2CreateObjectPrivate,
  r2GetObjectPrivate,
  r2HeadObjectPrivate,
  r2ReplaceObjectPrivate,
} from './r2'

export interface DemoPrivateTombstoneStorage {
  head(key: string): Promise<{ etag: string | null; contentLength: number | null } | null>
  read(key: string): Promise<Uint8Array>
  create(key: string, bytes: Uint8Array): Promise<boolean>
  replace(key: string, bytes: Uint8Array, etag: string): Promise<boolean>
}

export const demoPrivateTombstoneStorage: DemoPrivateTombstoneStorage = {
  head: r2HeadObjectPrivate,
  async read(key) {
    return bufferFromStream((await r2GetObjectPrivate(key)).body, 4096)
  },
  create: (key, body) =>
    r2CreateObjectPrivate({
      key,
      body,
      contentType: 'application/json',
      cacheControl: 'private, no-store',
    }),
  replace: (key, body, etag) =>
    r2ReplaceObjectPrivate(
      { key, body, contentType: 'application/json', cacheControl: 'private, no-store' },
      etag,
    ),
}

/** CAS occupies the SAME key forever. No DELETE, prefix marker, or source project is retained. */
export async function fenceDemoPrivateObject(
  input: DemoPrivateJob,
  storage: DemoPrivateTombstoneStorage,
  clock: () => Date = () => new Date(),
) {
  const job = DemoPrivateJobSchema.parse(input),
    key = job.permit.storageKey,
    body = new TextEncoder().encode(demoPrivateTombstone(job)),
    hash = createHash('sha256').update(body).digest('hex')
  const current = () => {
    const now = clock().getTime()
    if (
      !Number.isFinite(now) ||
      now < Date.parse(job.lease.claimedAt) ||
      now >= Date.parse(job.lease.expiresAt)
    )
      throw new Error('A tentativa de remoção privada venceu.')
  }
  for (let index = 0; index < 4; index++) {
    current()
    const existing = await storage.head(key)
    current()
    // If upload already won, replace only its current ETag. If absent, race it atomically.
    const written = existing
      ? existing.etag && (await storage.replace(key, body, existing.etag))
      : await storage.create(key, body)
    current()
    if (!written) continue
    const head = await storage.head(key)
    current()
    if (!head?.etag || head.contentLength !== body.byteLength)
      throw new Error('Tombstone não confirmado.')
    const bytes = await storage.read(key)
    current()
    if (createHash('sha256').update(bytes).digest('hex') !== hash)
      throw new Error('Tombstone divergente.')
    const finalHead = await storage.head(key)
    current()
    if (finalHead?.etag !== head.etag || finalHead.contentLength !== body.byteLength)
      throw new Error('Tombstone alterado durante a verificação.')
    return { job, tombstoneSha256: hash, etag: head.etag }
  }
  throw new Error('O arquivo ainda está mudando; a remoção será repetida.')
}

/** Separate private queue. It never calls the legacy account-deletion/finalize endpoints. */
export async function drainDemoPrivateRetirements(deps: {
  gateway: CanonicalRetirementGateway
  storage?: DemoPrivateTombstoneStorage
  clock?: () => Date
}) {
  let completed = 0,
    failed = 0,
    unavailable = false
  for (let index = 0; index < 25; index++) {
    let job: DemoPrivateJob
    try {
      const claimed = await deps.gateway.gatewayFetchHmac(
        '/members/internal/activity-demo-private/claim',
        {
          method: 'POST',
          body: { purpose: DEMO_PRIVATE_PURPOSE },
        },
      )
      if (claimed.status === 204) break
      const parsed = DemoPrivateJobSchema.safeParse(
        claimed.body && typeof claimed.body === 'object' && 'job' in claimed.body
          ? claimed.body.job
          : null,
      )
      if (claimed.status !== 200 || !parsed.success) throw new Error('Intenção privada inválida.')
      job = parsed.data
    } catch {
      unavailable = true
      break
    }
    try {
      const proof = await fenceDemoPrivateObject(
        job,
        deps.storage ?? demoPrivateTombstoneStorage,
        deps.clock,
      )
      const reply = await deps.gateway.gatewayFetchHmac(
        '/members/internal/activity-demo-private/confirm',
        { method: 'POST', body: proof },
      )
      const receipt = DemoPrivateReceiptSchema.safeParse(reply.body)
      if (
        reply.status !== 200 ||
        !receipt.success ||
        receipt.data.operationId !== job.operationId ||
        receipt.data.permitId !== job.permit.permitId ||
        receipt.data.intentHash !== job.intentHash ||
        receipt.data.manifestHash !== job.manifestHash ||
        receipt.data.tombstoneSha256 !== proof.tombstoneSha256
      )
        throw new Error('ACK privado não confirmado.')
      completed++
    } catch {
      failed++
      try {
        const reply = await deps.gateway.gatewayFetchHmac(
          '/members/internal/activity-demo-private/fail',
          { method: 'POST', body: { job } },
        )
        if (reply.status !== 200) unavailable = true
      } catch {
        unavailable = true
      }
      if (unavailable) break
    }
  }
  return { completed, failed, unavailable }
}
