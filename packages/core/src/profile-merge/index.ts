import { IdentityUuidSchema } from '../identity'
import { sha256Hex } from '../security/hash'
import {
  PROFILE_MERGE_PEERS,
  type ProfileMergeChoices,
  ProfileMergeChoicesSchema,
  type ProfileMergeConsentRecord,
  ProfileMergeConsentRecordSchema,
  type ProfileMergeItem,
  type ProfileMergePair,
  ProfileMergePairSchema,
  type ProfileMergePeerApplyRequest,
  type ProfileMergePeerPreview,
  ProfileMergePeerPreviewSchema,
  type ProfileMergePeerReceipt,
  ProfileMergePeerReceiptSchema,
  type ProfileMergePeerRequest,
  type ProfileMergePeerRevertRequest,
  type ProfileMergePurpose,
} from './contracts'

export * from './contracts'
export * from './staff-revert'

export function profileMergeConsentScopeHash(
  record: Pick<ProfileMergeConsentRecord, 'runId' | 'pair' | 'previewHash' | 'choices'>,
) {
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_consent_scope_v1',
      runId: IdentityUuidSchema.parse(record.runId),
      pair: ProfileMergePairSchema.parse(record.pair),
      previewHash: record.previewHash,
      choicesHash: profileMergeChoicesHash(record.choices),
    }),
  )
}

function sortedCounts(counts: Record<string, number>) {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)))
}

function sortedItems(items: readonly ProfileMergeItem[]) {
  return [...items].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}

/** O hash da prévia inteira: o que o responsável viu e consentiu. */
export function profileMergePreviewHash(input: {
  runId: string
  pair: ProfileMergePair
  peers: readonly ProfileMergePeerPreview[]
}): string {
  const pair = ProfileMergePairSchema.parse(input.pair)
  const peers = [...input.peers]
    .map((peer) => ProfileMergePeerPreviewSchema.parse(peer))
    .sort((a, b) => PROFILE_MERGE_PEERS.indexOf(a.peer) - PROFILE_MERGE_PEERS.indexOf(b.peer))
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_preview_v1',
      runId: IdentityUuidSchema.parse(input.runId),
      pair,
      peers: peers.map((peer) => ({
        peer: peer.peer,
        moves: sortedCounts(peer.moves),
        kept: sortedCounts(peer.kept),
        items: sortedItems(peer.items),
        inventoryHash: peer.inventoryHash,
      })),
    }),
  )
}

/** O hash do consentimento: o que os pares conferem no propósito antes de aplicar. */
export function profileMergeConsentHash(input: unknown): string {
  const record = ProfileMergeConsentRecordSchema.parse(input)
  const scopeHash = profileMergeConsentScopeHash(record)
  if (record.guardians?.some((party) => party.approval && party.approval.scopeHash !== scopeHash))
    throw new Error('A concordância não corresponde à prévia e às escolhas apresentadas.')
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_consent_v1',
      record: {
        ...record,
        choices: Object.fromEntries(
          Object.entries(record.choices).sort(([a], [b]) => (a < b ? -1 : 1)),
        ),
      },
    }),
  )
}

export function profileMergePeerReceiptHash(
  input: Omit<ProfileMergePeerReceipt, 'receiptHash' | 'replay'> & {
    receiptHash?: string
    replay?: boolean
  },
): string {
  const { receiptHash: _hash, replay: _replay, ...rest } = input
  const receipt = ProfileMergePeerReceiptSchema.omit({ receiptHash: true, replay: true }).parse(
    rest,
  )
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_peer_receipt_v1',
      receipt: {
        ...receipt,
        moved: sortedCounts(receipt.moved),
        swapped: sortedCounts(receipt.swapped),
        kept: sortedCounts(receipt.kept),
        preserved: sortedCounts(receipt.preserved),
      },
    }),
  )
}

/** O recibo confere com o pedido e com o próprio hash. */
export function profileMergePeerReceiptMatches(
  receipt: ProfileMergePeerReceipt,
  request: ProfileMergePeerApplyRequest | ProfileMergePeerRevertRequest,
): boolean {
  return (
    receipt.peer === request.peer &&
    receipt.runId === request.runId &&
    receipt.action === request.action &&
    receipt.state === (request.action === 'apply' ? 'applied' : 'reverted') &&
    receipt.pair.sourceProfileId === request.pair.sourceProfileId &&
    receipt.pair.targetProfileId === request.pair.targetProfileId &&
    receipt.consentHash === request.consentHash &&
    profileMergePeerReceiptHash(receipt) === receipt.receiptHash
  )
}

/** O hash das escolhas de um par (o propósito leva o hash, nunca as chaves). */
export function profileMergeChoicesHash(choices: ProfileMergeChoices): string {
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_choices_v1',
      choices: Object.fromEntries(
        Object.entries(ProfileMergeChoicesSchema.parse(choices)).sort(([a], [b]) =>
          a < b ? -1 : 1,
        ),
      ),
    }),
  )
}

/**
 * O par confere o propósito relido contra o pedido que recebeu. Devolve `true` só quando a junção
 * autoriza exatamente esta ação, para este par de perfis, com o mesmo consentimento, o mesmo
 * inventário e as mesmas escolhas (na aplicação), e a janela ainda vale em `now`.
 */
export function profileMergePurposeAllows(
  purpose: ProfileMergePurpose,
  request: ProfileMergePeerRequest,
  now: Date,
): boolean {
  const run = purpose.run
  if (!run) return false
  if (purpose.request.runId !== request.runId || purpose.request.peer !== request.peer) return false
  if (Date.parse(purpose.validUntil) <= now.getTime()) return false
  if (
    run.pair.sourceProfileId !== request.pair.sourceProfileId ||
    run.pair.targetProfileId !== request.pair.targetProfileId ||
    run.allows !== request.action
  )
    return false
  if (request.action === 'preview') return true
  if (run.consentHash !== request.consentHash) return false
  if (request.action === 'revert') return true
  return (
    run.inventoryHash === request.inventoryHash &&
    run.choicesHash === profileMergeChoicesHash(request.choices)
  )
}
