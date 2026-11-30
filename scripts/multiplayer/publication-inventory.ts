import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { canonicalJson } from '../../packages/core/src/creations/content-fingerprint'
import { IdentityUuidSchema } from '../../packages/core/src/identity'
import { studioPublicationOwnerMaterial } from '../../packages/core/src/multiplayer'
import type { PublicationInventoryObservation } from '../../packages/hub/src/infrastructure/persistence/drizzle/studio-publication-inventory.repository'
import { PublicationEvidenceService } from '../../packages/members/src/application/studio/publication-binding.service'
import type {
  StudioProfileOwnershipPort,
  StudioPublicationProofPort,
} from '../../packages/members/src/domain/ports/studio-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../packages/members/src/domain/studio/publication-binding.errors'
import type { StudioRevisionProofGateway } from '../../packages/members/src/infrastructure/gateways/studio-revision-proof.gateway'

export interface PublicationInventoryEntry {
  observation: PublicationInventoryObservation
  revisions: Array<{
    revision: string
    resolution: 'verified-evidence' | 'unresolved'
    receiptHash: string | null
    reason: string | null
  }>
  resolution: 'verified-evidence' | 'unresolved'
  reason: string | null
}

/** No repository with write capability is accepted by this procedure. */
export async function collectPublicationInventory(deps: {
  observations: {
    page(after: string | null, limit: number): Promise<PublicationInventoryObservation[]>
  }
  source: StudioPublicationProofPort
  profiles: StudioProfileOwnershipPort
  revisions: Pick<StudioRevisionProofGateway, 'inspect' | 'read'>
  maxPublications?: number
}) {
  const max = deps.maxPublications ?? 10000
  if (!Number.isSafeInteger(max) || max < 1 || max > 100000)
    throw new Error('Limite de inventário inválido.')
  const evidence = new PublicationEvidenceService(deps),
    entries: PublicationInventoryEntry[] = []
  let after: string | null = null
  const failure = (error: unknown) =>
    error instanceof PublicationOwnershipUnresolvedError ? error.reason : 'source-unavailable'
  for (;;) {
    const page = await deps.observations.page(after, 50)
    if (!page.length) break
    for (const observation of page) {
      // The inventory is observational; its result is never itself a financial authorization.
      if (entries.length >= max)
        throw new Error(
          'Inventário excedeu o limite explícito. Nenhum relatório completo foi emitido.',
        )
      const entry: PublicationInventoryEntry = {
        observation,
        revisions: [],
        resolution: 'unresolved',
        reason: null,
      }
      entries.push(entry)
      if (!IdentityUuidSchema.safeParse(observation.publicationId).success) {
        entry.reason = 'invalid-publication-id'
        continue
      }
      if (observation.truncated) {
        entry.reason = 'ambiguous'
        continue
      }
      try {
        const proof = await deps.source.read(observation.publicationId)
        if (!proof) {
          entry.reason = 'source-unresolved'
          continue
        }
        const reservation = observation.records.filter((r) => r.source === 'reservation'),
          thread = observation.records.filter((r) => r.source === 'thread')
        if (
          reservation.length !== 1 ||
          thread.length !== 1 ||
          reservation[0]!.id !== proof.reservationId ||
          thread[0]!.id !== proof.threadId ||
          [reservation[0]!, thread[0]!].some(
            (r) =>
              r.authorId !== proof.authorId ||
              r.accountId?.toLowerCase() !== proof.accountId ||
              r.audience !== proof.audience,
          ) ||
          reservation[0]!.authorIdentity !== proof.authorIdentity ||
          reservation[0]!.snapshotHash !== proof.snapshotHash
        ) {
          entry.reason = 'changed-during-inventory'
          continue
        }
        if (proof.authorIdentity !== 'profile') {
          entry.reason = 'account-identity'
          continue
        }
        const ownerHash = createHash('sha256')
          .update(studioPublicationOwnerMaterial(proof.authorId, proof.accountId))
          .digest('hex')
        const publication = await deps.revisions.inspect({
          publicationId: observation.publicationId,
          ownerHash,
        })
        if (!publication) {
          entry.reason = 'revision-unverified'
          continue
        }
        for (const revision of publication.revisions) {
          try {
            const verified = await evidence.verify(observation.publicationId, revision.revision)
            const expectedReceiptHash = createHash('sha256')
              .update(canonicalJson({ version: 1, proof, revision }))
              .digest('hex')
            if (
              verified.receiptHash !== expectedReceiptHash ||
              verified.binding.accountId !== proof.accountId ||
              verified.binding.profileId !== proof.authorId ||
              verified.binding.audience !== proof.audience ||
              canonicalJson(verified.binding.space) !== canonicalJson(proof.space)
            ) {
              entry.revisions.push({
                revision: revision.revision,
                resolution: 'unresolved',
                receiptHash: null,
                reason: 'changed-during-inventory',
              })
            } else
              entry.revisions.push({
                revision: revision.revision,
                resolution: 'verified-evidence',
                receiptHash: verified.receiptHash,
                reason: null,
              })
          } catch (error) {
            entry.revisions.push({
              revision: revision.revision,
              resolution: 'unresolved',
              receiptHash: null,
              reason: failure(error),
            })
          }
        }
        entry.revisions.sort((a, b) => a.revision.localeCompare(b.revision, 'en'))
        if (
          entry.revisions.length &&
          entry.revisions.every((r) => r.resolution === 'verified-evidence')
        )
          entry.resolution = 'verified-evidence'
        else entry.reason = 'revision-unresolved'
      } catch (error) {
        entry.reason = failure(error)
      }
    }
    const cursor = page.at(-1)!.publicationId
    if (cursor === after) throw new Error('O cursor do inventário não avançou.')
    after = cursor
  }
  const data = {
    version: 1 as const,
    complete: true as const,
    consistency: 'read-only-per-page-and-live-authorities' as const,
    entries,
  }
  return { ...data, inventoryHash: createHash('sha256').update(canonicalJson(data)).digest('hex') }
}

function csvCell(value: string) {
  // Spreadsheets must not interpret externally supplied identifiers as executable formulae.
  const escaped = /^\s*[=+@-]/.test(value) || value.charCodeAt(0) <= 31 ? `'${value}` : value
  return `"${escaped.replaceAll('"', '""')}"`
}
export function inventoryCsv(report: Awaited<ReturnType<typeof collectPublicationInventory>>) {
  const rows = [
    [
      'inventoryHash',
      'publicationId',
      'identities',
      'revision',
      'resolution',
      'receiptHash',
      'reason',
    ],
  ]
  for (const entry of report.entries) {
    for (const revision of entry.revisions.length ? entry.revisions : [null]) {
      rows.push([
        report.inventoryHash,
        entry.observation.publicationId,
        JSON.stringify(entry.observation.records),
        revision?.revision ?? '',
        revision?.resolution ?? entry.resolution,
        revision?.receiptHash ?? '',
        revision?.reason ?? entry.reason ?? '',
      ])
    }
  }
  return `${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`
}

/** Exclusive paths: a repeated run cannot overwrite the inventory used to approve a later plan. */
export async function writePublicationInventory(
  directory: string,
  runId: string,
  report: Awaited<ReturnType<typeof collectPublicationInventory>>,
) {
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(runId)) throw new Error('Identificador de execução inválido.')
  const json = join(directory, `${runId}.json`),
    csv = join(directory, `${runId}.csv`)
  await writeFile(json, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
  await writeFile(csv, inventoryCsv(report), { flag: 'wx', mode: 0o600 })
  // JSON is the authoritative complete receipt; a CSV failure leaves it available for diagnosis.
  return { json, csv, inventoryHash: report.inventoryHash }
}
