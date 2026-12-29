import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { STUDIO_PARTS_FORMAT, STUDIO_PARTS_VERSION } from '../studio/project-format'

/**
 * Projeto de casa na oficina (proposta Família, Etapa 4, item 10; técnica 08). A família escolhe
 * uma criação do Estúdio da criança e aceita o compartilhamento; o Members confere a vaga, lê a
 * criação no armazenamento, confere a compatibilidade com o bloco e guarda uma CÓPIA privada. A
 * sala abre o projeto do bloco a partir dessa cópia na primeira vez. O original nunca muda, e o
 * educador não lista nem abre as criações de casa: vê só que o projeto partiu de uma construção
 * anterior.
 */

/** O texto que a família aceita. Mudou o texto, muda a versão. */
export const LIVE_HOME_COPY_TERMS_VERSION = 'oficina-projeto-de-casa-2026-12-06'

const ItemIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)

/**
 * O projeto de casa entra no PRIMEIRO projeto do Estúdio da oficina (o primeiro bloco Estúdio na
 * ordem dos encontros), onde a cadeia do projeto começa. A família não escolhe bloco.
 */
export const LiveHomeCopyCommandSchema = z.strictObject({
  itemId: ItemIdSchema,
  termsVersion: z.literal(LIVE_HOME_COPY_TERMS_VERSION),
  accepted: z.literal(true),
})
export type LiveHomeCopyCommand = z.infer<typeof LiveHomeCopyCommandSchema>

export const LiveHomeCopyRecordSchema = z.strictObject({
  blockId: IdentityUuidSchema,
  projectKey: z.string().min(1).max(300),
  source: z.strictObject({
    tool: z.literal('studio'),
    itemId: ItemIdSchema,
    revision: z.number().int().positive(),
    name: z.string().max(120),
  }),
  objectKey: z.string().min(1).max(400),
  sha256: Sha256Schema,
  bytes: z.number().int().positive(),
  acceptedBy: IdentityUuidSchema,
  acceptedAt: InstantSchema,
  termsVersion: z.literal(LIVE_HOME_COPY_TERMS_VERSION),
})
export type LiveHomeCopyRecord = z.infer<typeof LiveHomeCopyRecordSchema>

/** O que a sala mostra: só a origem, nunca o arquivo de casa. */
export interface LiveHomeCopyProvenance {
  name: string
  acceptedAt: string
}

/** Uma criação que a família pode trazer (lida no índice, nunca enumerada pelo educador). */
export interface LiveHomeCandidate {
  itemId: string
  name: string
  kind: string
  revision: number
  updatedAt: string
}

/** Teto da cópia: o mesmo porte de um projeto do Estúdio guardado na conta. */
export const LIVE_HOME_COPY_MAX_BYTES = 8 * 1024 * 1024

/** A cópia mora no bucket privado, por vaga e conteúdo: o original nunca é tocado. */
export function liveHomeCopyObjectKey(enrollmentId: string, blockId: string, sha256: string) {
  IdentityUuidSchema.parse(enrollmentId)
  IdentityUuidSchema.parse(blockId)
  Sha256Schema.parse(sha256)
  return `live-home-copies/v1/${enrollmentId}/${blockId}/${sha256}.json`
}

/** Prefixo das cópias de uma vaga (retirada quando a vaga sai ou a conta é apagada). */
export function liveHomeCopyPrefix(enrollmentId: string) {
  IdentityUuidSchema.parse(enrollmentId)
  return `live-home-copies/v1/${enrollmentId}/`
}

export class LiveHomeCopyUnreadableError extends Error {}

/**
 * Remonta o projeto do Estúdio guardado na conta: o manifesto `sz-studio-parts` v1 (o programa sem
 * os assets + o hash de cada asset, na ordem) ou o documento inteiro (fio simples, antigo). Cada
 * parte é conferida pelo hash do texto. O armazenamento SELADO (cenário regional do Pinta, v2) é
 * recusado: ele carrega referências a materiais que esta cópia não sabe transferir.
 */
export async function assembleStudioHomeProject(
  manifestText: string,
  readPart: (hash: string) => Promise<string>,
  sha256Hex: (text: string) => Promise<string>,
): Promise<Record<string, unknown>> {
  let raw: unknown
  try {
    raw = JSON.parse(manifestText)
  } catch {
    throw new LiveHomeCopyUnreadableError('O projeto guardado não pôde ser lido.')
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new LiveHomeCopyUnreadableError('O projeto guardado não pôde ser lido.')
  const value = raw as Record<string, unknown>
  if (value.format !== STUDIO_PARTS_FORMAT) return value
  if (value.version !== STUDIO_PARTS_VERSION)
    throw new LiveHomeCopyUnreadableError(
      'Este projeto usa um cenário que ainda não pode ir para a oficina. Escolha outro projeto.',
    )
  const program = value.program,
    hashes = value.assets
  if (
    !program ||
    typeof program !== 'object' ||
    Array.isArray(program) ||
    !Array.isArray(hashes) ||
    !hashes.every((hash) => typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash))
  )
    throw new LiveHomeCopyUnreadableError('O projeto guardado não pôde ser lido.')
  const assets = new Map<string, unknown>()
  for (const hash of new Set(hashes as string[])) {
    const text = await readPart(hash)
    if ((await sha256Hex(text)) !== hash)
      throw new LiveHomeCopyUnreadableError('Uma parte do projeto guardado não confere.')
    assets.set(hash, JSON.parse(text) as unknown)
  }
  return {
    ...(program as Record<string, unknown>),
    assets: (hashes as string[]).map((hash) => assets.get(hash)),
  }
}
