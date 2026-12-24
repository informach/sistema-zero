import {
  StudioSealedPartRefSchema,
  StudioSealedReceiptSchema,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  STUDIO_ROOM_CAPABILITY_TOKEN,
  STUDIO_ROOM_LEASE_PATH,
  STUDIO_ROOM_SOURCE_PATH,
} from '@sistemazero/core/studio/artifact-authorization'
import { z } from 'zod'

/**
 * A forma do pedido de origem (`RoomOriginRequest` do protocolo), conferida antes da fonte: tipo
 * explícito, sem campo a mais. A forma não prova nada; a fonte é quem confere a cópia e o dono.
 */
const location = z.strictObject({
  storageKey: z.string().min(1).max(1024),
  url: z.string().min(1).max(8192),
})

export const SavedProjectRoomRequestSchema = z
  .strictObject({
    kind: z.literal('saved-project'),
    projectId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
    revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    audience: z.enum(['kids', 'adult']),
    receipt: StudioSealedReceiptSchema,
    source: location,
    parts: z.array(z.strictObject({ ref: StudioSealedPartRefSchema, ...location.shape })).max(128),
  })
  .refine(
    (value) =>
      new Set(value.parts.map((part) => part.ref.hash)).size === value.parts.length &&
      new Set(value.parts.map((part) => part.storageKey)).size === value.parts.length,
    'A cópia repete uma parte.',
  )

/**
 * A capacidade que o Worker assinou para a sala: URL absoluta (teto de 4096), sem credencial,
 * query nem fragmento, no caminho exato da capacidade (`<prefixo><token>`). A ORIGEM (a base do
 * studio-runtime do ambiente) só a fonte confere, contra a configuração.
 */
function capabilityUrl(prefix: string) {
  return z
    .string()
    .max(4096)
    .refine((value) => {
      let url: URL
      try {
        url = new URL(value)
      } catch {
        return false
      }
      if (url.username || url.password || url.search || url.hash) return false
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
      if (!url.pathname.startsWith(prefix)) return false
      return STUDIO_ROOM_CAPABILITY_TOKEN.test(url.pathname.slice(prefix.length))
    }, 'Capacidade da sala inválida.')
}

const sha256 = z.string().regex(/^[a-f0-9]{64}$/)

/**
 * MP-27: a publicação na revisão ativa presa à sala (o pin do studio-runtime). A forma não prova
 * nada: a fonte pergunta o autor ao Members e confere a fonte lida contra a revisão e o hash.
 */
export const PublicationRoomRequestSchema = z.strictObject({
  kind: z.literal('publication'),
  publicationId: z.uuid(),
  revision: sha256,
  audience: z.enum(['kids', 'adult']),
  pin: z.strictObject({
    roomId: z.uuid(),
    sourceHash: sha256,
    sourceUrl: capabilityUrl(STUDIO_ROOM_SOURCE_PATH),
    leaseUrl: capabilityUrl(STUDIO_ROOM_LEASE_PATH),
    leaseUntil: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  }),
})

/**
 * Multiplayer na escola: o rascunho do bloco do Estúdio da aula. Nenhuma chave vem no pedido (o
 * serviço as deriva do perfil da sessão do crachá); só os endereços assinados e o que cada parte
 * deve ter. Partes repetidas recusam.
 */
const signedUrl = z.string().min(1).max(8192)
export const SchoolLessonDraftRoomRequestSchema = z
  .strictObject({
    kind: z.literal('school-lesson-draft'),
    lessonId: z.uuid(),
    blockId: z.uuid(),
    revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    generationCreatedAt: z.iso.datetime({ precision: 6 }),
    source: z.strictObject({ url: signedUrl }),
    parts: z
      .array(
        z.strictObject({
          hash: sha256,
          bytes: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
          rev: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
          url: signedUrl,
        }),
      )
      .max(128),
  })
  .refine(
    (value) => new Set(value.parts.map((part) => part.hash)).size === value.parts.length,
    'O rascunho repete uma parte.',
  )

export const RoomOriginRequestSchema = z.union([
  SavedProjectRoomRequestSchema,
  PublicationRoomRequestSchema,
  SchoolLessonDraftRoomRequestSchema,
])
