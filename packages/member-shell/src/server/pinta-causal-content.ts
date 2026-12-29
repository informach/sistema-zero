import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import { verifiedPedagogicalContent } from './pedagogical-content-facts'
import 'server-only'
import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  PINTA_CAUSAL_LIMITS,
  PintaCausalManifestSchema,
} from '@sistemazero/core/creations/pinta-causal'
import {
  UnverifiedGzipContent as PintaCausalUnverifiedContent,
  readVerifiedCreationGzip,
} from '@sistemazero/core/http/gzip-file'
import {
  inspectPintaCausalDocument,
  MAX_PINTA_CAUSAL_DOCUMENT_BYTES,
  type PintaCausalDocument,
  type PintaCausalDocumentExpectation,
  verifyWorkshopRuleSheets,
} from '@sistemazero/pinta/assets/causal'
import type { R2PrivateObject } from './r2'

export {
  readVerifiedCreationGzip,
  UnverifiedGzipContent as PintaCausalUnverifiedContent,
} from '@sistemazero/core/http/gzip-file'

export interface PintaCausalBlobExpectation extends PintaCausalDocumentExpectation {
  bytes: number
  /** No claimed digest for an old unverified pointer during backfill. */
  sha256?: string
}

export interface VerifiedPintaCausalBlob extends Pick<PintaCausalDocument, 'asset' | 'manifest'> {
  pedagogicalContent: PedagogicalVerifiedContent
  sha256: string
  gzip: Buffer
}

export function readVerifiedPintaGzip(
  blob: R2PrivateObject,
  expected: Pick<PintaCausalBlobExpectation, 'bytes' | 'sha256'>,
  signal?: AbortSignal,
) {
  return readVerifiedCreationGzip(
    blob,
    expected,
    {
      compressedBytes: PINTA_CAUSAL_LIMITS.itemBytes,
      jsonBytes: MAX_PINTA_CAUSAL_DOCUMENT_BYTES,
    },
    signal,
  )
}

/** Validates the stored gzip and retains those exact bytes when the caller needs to seal a copy. */
export async function readPintaCausalBlob(
  blob: R2PrivateObject,
  expected: PintaCausalBlobExpectation,
  signal?: AbortSignal,
): Promise<VerifiedPintaCausalBlob> {
  const { gzip, sha256, text } = await readVerifiedPintaGzip(blob, expected, signal)
  const document = inspectPintaCausalDocument(text, expected)
  if (!document)
    throw new PintaCausalUnverifiedContent('A revisão do desenho não pode ser conferida.')
  const { asset, authorial } = document
  const manifest = expected.allowWorkshop
    ? await verifyWorkshopRuleSheets(document)
    : document.manifest
  if (!manifest)
    throw new PintaCausalUnverifiedContent(
      'A folha observada pelas regras difere da versão guardada.',
    )
  const authoredFingerprint = {
    version: 1 as const,
    sha256: createHash('sha256')
      .update(canonicalJson({ version: 1, pinta: authorial }))
      .digest('hex'),
  }
  const complete = PintaCausalManifestSchema.safeParse({ ...manifest, authoredFingerprint })
  if (!complete.success)
    throw new PintaCausalUnverifiedContent('A prova do desenho excede o orçamento do manifesto.')
  return {
    asset,
    manifest: complete.data,
    sha256,
    gzip,
    pedagogicalContent: {
      ...verifiedPedagogicalContent('pinta', asset, text, authorial),
      gzipSha256: sha256,
    },
  }
}
