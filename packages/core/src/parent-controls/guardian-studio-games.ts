import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { PensaBoardDocumentSchema } from '../pensa/board'
import {
  GUARDIAN_CREATION_THUMB_MAX,
  GUARDIAN_CREATION_THUMB_PATTERN,
  GuardianCreationItemIdSchema,
} from './guardian-creations'

/**
 * Os jogos do Estúdio na área do responsável (galeria do Estúdio da Faísca, 18/12/2026). Decisões
 * dela: o "Tirar daqui" da criança ESCONDE o jogo (uma marca no servidor), o adulto pode "Trazer de
 * volta" por 30 dias (a marca sai e o MESMO jogo reaparece) e só depois o aparelho da criança apaga
 * de vez; o nome novo que o adulto escolhe vale na próxima vez que a criança abrir o Estúdio (o
 * aparelho dela renomeia como dona: o adulto nunca grava nas criações da criança).
 *
 * - Marca `removed`: a criança grava (na própria sessão), o adulto ou a própria criança resolve com
 *   `restored` dentro do prazo, o aparelho resolve com `deleted` depois de
 *   `GUARDIAN_STUDIO_REMOVED_DAYS`.
 * - Marca `rename`: o adulto grava (`manage_consents`), o aparelho resolve com `applied`; um nome
 *   novo troca o que esperava (`replaced`) e o adulto pode desistir (`canceled`).
 */
export const GUARDIAN_STUDIO_REMOVED_DAYS = 30
export const GUARDIAN_STUDIO_REMOVED_MS = GUARDIAN_STUDIO_REMOVED_DAYS * 24 * 60 * 60 * 1000
/** Quantos jogos a aba mostra (os mais novos), como as outras criações. */
export const GUARDIAN_STUDIO_GAMES_LIMIT = 60
/** Quantos jogos tirados ficam guardados ao mesmo tempo por perfil. */
export const GUARDIAN_STUDIO_REMOVED_MAX = 200
/** O nome de um jogo (o mesmo teto do nome do projeto no Estúdio). */
export const GUARDIAN_STUDIO_GAME_NAME_MAX = 60

export const STUDIO_GAME_MARK_KINDS = ['removed', 'rename'] as const
export type StudioGameMarkKind = (typeof STUDIO_GAME_MARK_KINDS)[number]
export const STUDIO_GAME_MARK_RESOLUTIONS = [
  'restored',
  'deleted',
  'applied',
  'replaced',
  'canceled',
] as const
export type StudioGameMarkResolution = (typeof STUDIO_GAME_MARK_RESOLUTIONS)[number]

/**
 * As ferramentas com marcas (19/12/2026): os jogos do Estúdio e, desde as galerias da Faísca, os
 * desenhos do Pinta, os modelos do Molda e as ideias do Pensa. As mesmas regras (tirar por 30 dias,
 * nome novo do adulto) valem para todas; a coluna `tool` da tabela separa uma da outra.
 */
export const STUDIO_GAME_MARK_TOOLS = ['studio', 'pinta', 'molda', 'pensa', 'sonora'] as const
export type StudioGameMarkTool = (typeof STUDIO_GAME_MARK_TOOLS)[number]
export type GuardianGameTool = StudioGameMarkTool

/** O documento do Sonora aceita 120 unidades UTF-16, sem cortar um par substituto. */
export function sonoraSongName(input: string): string | null {
  const name = pensaIdeaName(input)
  return (
    name
      ?.slice(0, 120)
      .replace(/[\uD800-\uDBFF]$/, '')
      .trim() || null
  )
}

/** O teto do nome de um desenho no Pinta (`PINTA_LIMITS.maxNameChars`). */
export const PINTA_DRAWING_NAME_MAX = 48
/** O teto do nome de um modelo no Molda (`MOLDA_LIMITS.maxNameChars`). */
export const MOLDA_MODEL_NAME_MAX = 48
/** O teto do título de uma ideia do Pensa (`pensa_boards.title`, varchar(120)). */
export const PENSA_IDEA_NAME_MAX = 120

/**
 * O teto do nome novo numa marca, de qualquer ferramenta (o maior deles, o do Pensa). Cada
 * ferramenta corta pela própria régua antes de gravar; este é o teto do CHECK e dos contratos.
 */
export const STUDIO_GAME_MARK_NAME_MAX = Math.max(
  GUARDIAN_STUDIO_GAME_NAME_MAX,
  PINTA_DRAWING_NAME_MAX,
  MOLDA_MODEL_NAME_MAX,
  PENSA_IDEA_NAME_MAX,
)

/**
 * A régua do nome de criação do Pinta e do Molda (CÓPIA de `normalizeAssetName` dos dois, que é
 * a mesma; o do Pinta é conferido por teste de paridade lá): sem acento, minúsculas, espaço vira
 * hífen, só letras, números e hífen, cortado no teto (o nome comprido é cortado, não recusado).
 * `null` quando não sobra nada.
 */
function assetName(input: string, max: number): string | null {
  const name = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '')
  return /^[a-z0-9][a-z0-9-]*$/.test(name) ? name : null
}

/** O nome como o Pinta guarda, até 48. */
export function pintaDrawingName(input: string): string | null {
  return assetName(input, PINTA_DRAWING_NAME_MAX)
}

/** O nome como o Molda guarda (a mesma régua do Pinta, `normalizeAssetName` do Molda), até 48. */
export function moldaModelName(input: string): string | null {
  return assetName(input, MOLDA_MODEL_NAME_MAX)
}

/**
 * O título de uma ideia do Pensa: sem caracteres de controle, espaços juntados, de 1 a 120 (o
 * comprido é cortado). `null` quando fica vazio.
 */
export function pensaIdeaName(input: string): string | null {
  const name = input
    // biome-ignore lint/suspicious/noControlCharactersInRegex: tira os caracteres de controle.
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!name) return null
  return Array.from(name).slice(0, PENSA_IDEA_NAME_MAX).join('').trim() || null
}

/** Quando o jogo tirado deixa de poder voltar (e o aparelho da criança o apaga de vez). */
export function studioGameRemovedExpiresAt(removedAt: Date): Date {
  return new Date(removedAt.getTime() + GUARDIAN_STUDIO_REMOVED_MS)
}

/**
 * O nome como o Estúdio guarda: sem caracteres de controle, espaços juntados, no teto. `null`
 * quando fica vazio.
 */
export function studioGameName(input: string): string | null {
  const name = input
    // biome-ignore lint/suspicious/noControlCharactersInRegex: tira os caracteres de controle.
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!name) return null
  return Array.from(name).slice(0, GUARDIAN_STUDIO_GAME_NAME_MAX).join('').trim() || null
}

const NameSchema = z.string().min(1).max(200)
const ThumbSchema = z
  .string()
  .max(GUARDIAN_CREATION_THUMB_MAX)
  .regex(GUARDIAN_CREATION_THUMB_PATTERN)
  .nullable()

/** Um jogo do Estúdio na aba do responsável. */
export const GuardianStudioGameSchema = z.strictObject({
  id: GuardianCreationItemIdSchema,
  name: NameSchema,
  updatedAt: InstantSchema,
  thumb: ThumbSchema,
  /** O nome novo que o adulto escolheu e que espera a criança abrir o Estúdio. */
  pendingName: z.string().min(1).max(STUDIO_GAME_MARK_NAME_MAX).nullable(),
})
export type GuardianStudioGame = z.infer<typeof GuardianStudioGameSchema>

/** Um jogo que a criança tirou da galeria e que ainda pode voltar. */
export const GuardianStudioRemovedGameSchema = z.strictObject({
  id: GuardianCreationItemIdSchema,
  name: NameSchema,
  thumb: ThumbSchema,
  removedAt: InstantSchema,
  /** Depois desta data o jogo não volta mais (o aparelho da criança o apaga de vez). */
  expiresAt: InstantSchema,
})
export type GuardianStudioRemovedGame = z.infer<typeof GuardianStudioRemovedGameSchema>

export const GuardianStudioGamesSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  items: z.array(GuardianStudioGameSchema).max(GUARDIAN_STUDIO_GAMES_LIMIT),
  removed: z.array(GuardianStudioRemovedGameSchema).max(GUARDIAN_STUDIO_REMOVED_MAX),
})
export type GuardianStudioGames = z.infer<typeof GuardianStudioGamesSchema>

/** O nome novo (do Família para o Members). */
export const GuardianStudioRenameInputSchema = z.strictObject({
  name: z.string().min(1).max(200),
})

/** A resposta do trazer de volta e do nome novo. */
export const GuardianStudioGameActionSchema = z.strictObject({
  id: GuardianCreationItemIdSchema,
  restored: z.boolean().optional(),
  removed: GuardianStudioRemovedGameSchema.optional(),
  pendingName: z.string().min(1).max(STUDIO_GAME_MARK_NAME_MAX).nullable().optional(),
})
export type GuardianStudioGameAction = z.infer<typeof GuardianStudioGameActionSchema>

/** As marcas abertas, como o aparelho da criança lê ao abrir o Estúdio. */
export const StudioGameMarksSchema = z.strictObject({
  removed: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        itemId: GuardianCreationItemIdSchema,
        removedAt: InstantSchema,
        expiresAt: InstantSchema,
      }),
    )
    .max(GUARDIAN_STUDIO_REMOVED_MAX),
  renames: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        itemId: GuardianCreationItemIdSchema,
        name: z.string().min(1).max(STUDIO_GAME_MARK_NAME_MAX),
      }),
    )
    .max(GUARDIAN_STUDIO_GAMES_LIMIT),
})
export type StudioGameMarks = z.infer<typeof StudioGameMarksSchema>

/** A criança tirou um jogo da galeria (depois do Desfazer). */
export const StudioGameRemoveInputSchema = z.strictObject({
  itemId: GuardianCreationItemIdSchema,
  name: z.string().min(1).max(200),
})

/**
 * O lado da criança de uma marca: o aparelho apagou de vez (`deleted`), aplicou o nome novo
 * (`applied`) ou ela trouxe a criação de volta da caixa "Tirei daqui" (`restored`, 24/12/2026).
 */
export const STUDIO_GAME_MARK_CHILD_RESOLUTIONS = ['deleted', 'applied', 'restored'] as const
export type StudioGameMarkChildResolution = (typeof STUDIO_GAME_MARK_CHILD_RESOLUTIONS)[number]
export const StudioGameMarkResolveInputSchema = z.strictObject({
  resolution: z.enum(STUDIO_GAME_MARK_CHILD_RESOLUTIONS),
})
export const StudioGameMarkResolvedSchema = z.strictObject({
  id: IdentityUuidSchema,
  resolved: z.boolean(),
})

/**
 * O nome do arquivo de uma ideia do Pensa baixada pelo responsável (o `.pensa.json` que o "Abrir
 * cópia" do Pensa lê; a mesma régua do "Baixar uma cópia" do Pensa adulto). `quadro` quando o
 * título não deixa nada.
 */
export function pensaIdeaFileName(title: string): string {
  const slug =
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/g, '') || 'quadro'
  return `${slug}.pensa.json`
}

/**
 * A baixa de uma ideia do Pensa pelo responsável (19/12/2026): o documento do quadro, que o
 * Família salva como `fileName` (o conteúdo do arquivo é `JSON.stringify(document)`).
 */
export const GuardianPensaIdeaDownloadSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  id: z.uuid(),
  name: NameSchema,
  updatedAt: InstantSchema,
  fileName: z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}\.pensa\.json$/),
  document: PensaBoardDocumentSchema,
})
export type GuardianPensaIdeaDownload = z.infer<typeof GuardianPensaIdeaDownloadSchema>
