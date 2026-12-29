import type { AuthoritySnapshot, JournalFrame } from '../../domain/ports/checkpoint.port'
import type { CheckpointBlobStore } from '../../domain/ports/checkpoint-blob-store.port'
import { type JournalCipher, SealedBlobRefused } from '../../infrastructure/storage/journal-cipher'
import type { JournalRows } from '../rooms/room-runtime.store'
import { decodeCheckpoint, decodeJournalBatch, RecoveryRefusal } from './checkpoint.service'

/**
 * Ordena os quadros do diário depois do checkpoint (todas as gerações). Cada posição aparece uma
 * vez e em sequência a partir do checkpoint: posição repetida (lote gravado duas vezes, de uma
 * geração ou de outra) ou buraco recusam a retomada inteira, sem escolher um dos dois.
 */
export function planReplay(
  checkpointSeq: number,
  batches: readonly (readonly JournalFrame[])[],
): JournalFrame[] {
  const frames = batches
    .flat()
    .filter((frame) => frame.seq > checkpointSeq)
    .sort((a, b) => a.seq - b.seq)
  let expected = checkpointSeq + 1
  for (const frame of frames) {
    if (frame.seq < expected) throw new RecoveryRefusal('journal-repeated')
    if (frame.seq !== expected) throw new RecoveryRefusal('journal-gap')
    expected++
  }
  return frames
}

export interface LoadedJournal {
  snapshot: AuthoritySnapshot | null
  kernel: Uint8Array | null
  frames: JournalFrame[]
  operations: { profileId: string; operationId: string }[]
}

async function read(
  blobs: CheckpointBlobStore,
  cipher: JournalCipher,
  row: JournalRows['batches'][number] | NonNullable<JournalRows['checkpoint']>,
  truncated: RecoveryRefusal['reason'],
): Promise<Uint8Array> {
  // MP-58: a cauda do diário vem na própria linha do banco; o lote antigo e o checkpoint, do
  // armazenamento privado. Os dois passam pelo mesmo lacre (hash, chave e autenticação).
  const inline = 'inline' in row ? (row.inline ?? null) : null
  const stored = inline ?? (await blobs.get(row.blobRef))
  if (!stored) throw new RecoveryRefusal(truncated)
  try {
    return cipher.open(stored, row, row.blobRef)
  } catch (error) {
    // Cifrado com uma chave que o anel não tem mais (ou nunca teve): recusa terminal com motivo.
    if (error instanceof SealedBlobRefused && error.reason === 'blob-key')
      throw new RecoveryRefusal('key-unknown')
    // Objeto truncado, trocado ou de outro lugar: nada dele é usado.
    if (error instanceof SealedBlobRefused) throw new RecoveryRefusal(truncated)
    throw error
  }
}

/**
 * Lê e confere o diário de uma sala para a retomada: o checkpoint (hash dos bytes, autenticação,
 * versão, sala, posição, regras e kernel) e os lotes depois dele (os mesmos passos), na ordem.
 * Sem checkpoint, a sala só pode voltar ao lobby e sem nenhum quadro.
 */
export async function loadJournal(input: {
  roomId: string
  rulesHash: string
  kernelHash: string
  rows: JournalRows
  blobs: CheckpointBlobStore
  cipher: JournalCipher
}): Promise<LoadedJournal> {
  const { rows } = input
  let snapshot: AuthoritySnapshot | null = null
  let kernel: Uint8Array | null = null
  if (rows.checkpoint) {
    const decoded = decodeCheckpoint(
      await read(input.blobs, input.cipher, rows.checkpoint, 'checkpoint-truncated'),
      {
        roomId: input.roomId,
        seq: rows.checkpoint.seq,
        rulesHash: input.rulesHash,
        kernelHash: input.kernelHash,
      },
    )
    snapshot = decoded.snapshot
    kernel = decoded.kernel
  }
  const batches: JournalFrame[][] = []
  for (const row of rows.batches)
    batches.push(
      decodeJournalBatch(await read(input.blobs, input.cipher, row, 'journal-truncated'), {
        roomId: input.roomId,
        firstSeq: row.firstSeq,
        lastSeq: row.lastSeq,
      }),
    )
  const frames = planReplay(rows.checkpoint?.seq ?? 0, batches)
  if (!snapshot && frames.length) throw new RecoveryRefusal('journal-gap')
  return { snapshot, kernel, frames, operations: rows.operations }
}
