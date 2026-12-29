import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * As criações da criança na área do responsável (decisão de 16/12/2026): a aba "Criações" da
 * página da criança no Família lista os desenhos do Pinta e as criações do Molda (mesmo as que a
 * criança não publicou), baixa cada uma e traz um arquivo para a criança. A regra de 15/12 ("nenhum
 * adulto lê as criações antes de publicar") passa a valer só para o Mural.
 *
 * - Leitura: o Members lista pela mesma fonte viva da galeria da criança (`read_progress`) e, na
 *   baixa, devolve só a chave do arquivo, que o BFF troca por um link curto.
 * - "Trazer arquivo para a criança": o adulto não grava nas criações da criança. O BFF guarda o
 *   arquivo no bucket privado, na pasta do perfil (`guardianCreationDropKey`), e o Members registra
 *   um envio pendente (`manage_consents`). A criança, ao abrir a ferramenta, recebe os pendentes, o
 *   host importa pelo importador da própria ferramenta (gravando como dona) e confirma.
 */
export const GUARDIAN_CREATION_TOOLS = ['pinta', 'molda'] as const
export const GuardianCreationToolSchema = z.enum(GUARDIAN_CREATION_TOOLS)
export type GuardianCreationTool = z.infer<typeof GuardianCreationToolSchema>

/** Quantas criações a aba mostra por ferramenta (as mais novas). */
export const GUARDIAN_CREATIONS_LIMIT = 60

/** O id de uma criação guardada (o mesmo das rotas do "Guardado na sua conta"). */
export const GUARDIAN_CREATION_ITEM_ID_PATTERN = '^[A-Za-z0-9_-]{1,64}$'
export const GuardianCreationItemIdSchema = z
  .string()
  .regex(new RegExp(GUARDIAN_CREATION_ITEM_ID_PATTERN))

/** A miniatura guardada com a criação (um data URL de imagem, no teto da borda do Members). */
export const GUARDIAN_CREATION_THUMB_MAX = 20_000
export const GUARDIAN_CREATION_THUMB_PATTERN = /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/
const ThumbSchema = z
  .string()
  .max(GUARDIAN_CREATION_THUMB_MAX)
  .regex(GUARDIAN_CREATION_THUMB_PATTERN)
  .nullable()

/** Uma criação na lista da aba (sem chave: a baixa pede o link à parte). */
export const GuardianCreationSummarySchema = z.strictObject({
  id: GuardianCreationItemIdSchema,
  name: z.string().min(1).max(200),
  kind: z.string().min(1).max(40),
  updatedAt: InstantSchema,
  bytes: z.number().int().nonnegative(),
  formatVersion: z.number().int().min(1).max(65_535),
  thumb: ThumbSchema,
})
export type GuardianCreationSummary = z.infer<typeof GuardianCreationSummarySchema>

export const GuardianCreationsSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  tool: GuardianCreationToolSchema,
  items: z.array(GuardianCreationSummarySchema).max(GUARDIAN_CREATIONS_LIMIT),
})
export type GuardianCreations = z.infer<typeof GuardianCreationsSchema>

/**
 * Onde está o arquivo de uma criação (do Members para o BFF; a chave nunca chega ao navegador).
 * O arquivo é o documento da ferramenta comprimido em gzip (`.pinta.json` do Pinta, JSON do Molda).
 */
export const GuardianCreationDownloadStoredSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  tool: GuardianCreationToolSchema,
  id: GuardianCreationItemIdSchema,
  name: z.string().min(1).max(200),
  kind: z.string().min(1).max(40),
  formatVersion: z.number().int().min(1).max(65_535),
  bytes: z.number().int().nonnegative(),
  key: z.string().min(1).max(500),
})
export type GuardianCreationDownloadStored = z.infer<typeof GuardianCreationDownloadStoredSchema>

/** O link curto da baixa (do BFF para o navegador do responsável). */
export const GuardianCreationDownloadSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  tool: GuardianCreationToolSchema,
  id: GuardianCreationItemIdSchema,
  name: z.string().min(1).max(200),
  kind: z.string().min(1).max(40),
  formatVersion: z.number().int().min(1).max(65_535),
  bytes: z.number().int().nonnegative(),
  /** O arquivo vem em gzip: o navegador descomprime antes de usar. */
  encoding: z.literal('gzip'),
  url: z.url(),
})
export type GuardianCreationDownload = z.infer<typeof GuardianCreationDownloadSchema>

/**
 * "Trazer arquivo para a criança". O teto de tamanho por ferramenta: o Pinta é o teto do "Trazer de
 * volta" dele (`MAX_BACKUP_FILE_BYTES`, 32 MB). O Molda aceita até 192 MB no "Trazer de volta", mas o
 * BFF segura o arquivo inteiro na memória para guardar no bucket, então o envio do responsável para
 * em 64 MB.
 */
export const GUARDIAN_CREATION_DROP_MAX_BYTES: Readonly<Record<GuardianCreationTool, number>> =
  Object.freeze({ pinta: 32 * 1024 * 1024, molda: 64 * 1024 * 1024 })
/** Quantos envios podem esperar a criança ao mesmo tempo (por perfil, nas duas ferramentas). */
export const GUARDIAN_CREATION_DROPS_PENDING_MAX = 10
/** Os arquivos que cada ferramenta traz de volta (o `accept` do campo de arquivo). */
export const GUARDIAN_CREATION_DROP_EXTENSIONS: Readonly<
  Record<GuardianCreationTool, readonly string[]>
> = Object.freeze({
  pinta: Object.freeze(['.pinta.json', '.json', '.zip']),
  molda: Object.freeze(['.molda.json', '.json', '.zip']),
})
export const GUARDIAN_CREATION_DROP_FILE_NAME_MAX = 120

const DROP_FOLDER = 'envios-do-responsavel'
const dropKeyPattern =
  /^creations\/([0-9a-f-]{36})\/envios-do-responsavel\/(pinta|molda)\/([0-9a-f-]{36})$/

/** A chave do arquivo enviado pelo responsável: na pasta do perfil, que a exclusão varre. */
export function guardianCreationDropKey(
  profileId: string,
  tool: GuardianCreationTool,
  dropId: string,
) {
  return `creations/${profileId.toLowerCase()}/${DROP_FOLDER}/${tool}/${dropId.toLowerCase()}`
}

/** A chave é a do envio `dropId` deste perfil e desta ferramenta (o Members só aceita esta). */
export function isGuardianCreationDropKey(
  key: string,
  profileId: string,
  tool: GuardianCreationTool,
  dropId: string,
) {
  const match = dropKeyPattern.exec(key)
  return (
    match !== null &&
    match[1] === profileId.toLowerCase() &&
    match[2] === tool &&
    match[3] === dropId.toLowerCase() &&
    IdentityUuidSchema.safeParse(match[3]).success
  )
}

/**
 * O nome do arquivo como a tela mostra e a ferramenta recebe: sem pasta, sem caracteres de
 * controle, com uma das extensões da ferramenta. `null` quando não serve.
 */
export function guardianCreationDropFileName(
  input: string,
  tool: GuardianCreationTool,
): string | null {
  const base = (input.split(/[\\/]/).pop() ?? '')
    // biome-ignore lint/suspicious/noControlCharactersInRegex: tira os caracteres de controle.
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
  if (!base || base.length > GUARDIAN_CREATION_DROP_FILE_NAME_MAX) return null
  const lower = base.toLowerCase()
  return GUARDIAN_CREATION_DROP_EXTENSIONS[tool].some(
    (extension) => lower.endsWith(extension) && lower.length > extension.length,
  )
    ? base
    : null
}

const FileNameSchema = z.string().min(1).max(GUARDIAN_CREATION_DROP_FILE_NAME_MAX)

/** Um envio que espera a criança, como o responsável vê. */
export const GuardianCreationDropSchema = z.strictObject({
  id: IdentityUuidSchema,
  tool: GuardianCreationToolSchema,
  fileName: FileNameSchema,
  sizeBytes: z.number().int().positive(),
  createdAt: InstantSchema,
})
export type GuardianCreationDrop = z.infer<typeof GuardianCreationDropSchema>

/** Os envios pendentes de uma ferramenta, mais o espaço que sobra no perfil. */
export const GuardianCreationDropsSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  tool: GuardianCreationToolSchema,
  drops: z.array(GuardianCreationDropSchema).max(GUARDIAN_CREATION_DROPS_PENDING_MAX),
  /** Quantos ainda cabem (nas duas ferramentas juntas). */
  remaining: z.number().int().min(0).max(GUARDIAN_CREATION_DROPS_PENDING_MAX),
})
export type GuardianCreationDrops = z.infer<typeof GuardianCreationDropsSchema>

/** O registro do envio (do BFF para o Members, depois de guardar o arquivo). */
export const GuardianCreationDropInputSchema = z.strictObject({
  id: IdentityUuidSchema,
  key: z.string().min(1).max(300),
  fileName: FileNameSchema,
  sizeBytes: z.number().int().positive(),
})
export type GuardianCreationDropInput = z.infer<typeof GuardianCreationDropInputSchema>

/** O cancelamento: a chave volta só para o BFF apagar o arquivo. */
export const GuardianCreationDropCanceledSchema = z.strictObject({
  id: IdentityUuidSchema,
  canceled: z.boolean(),
  key: z.string().min(1).max(300).nullable(),
})

/** Um envio pendente como o host da criança recebe do Members (com a chave, só até o BFF). */
export const CreationDropStoredSchema = z.strictObject({
  id: IdentityUuidSchema,
  tool: GuardianCreationToolSchema,
  fileName: FileNameSchema,
  sizeBytes: z.number().int().positive(),
  createdAt: InstantSchema,
  key: z.string().min(1).max(300),
})
export const CreationDropsStoredSchema = z.strictObject({
  tool: GuardianCreationToolSchema,
  drops: z.array(CreationDropStoredSchema).max(GUARDIAN_CREATION_DROPS_PENDING_MAX),
})
export type CreationDropsStored = z.infer<typeof CreationDropsStoredSchema>

/** O mesmo, do BFF da criança para o navegador: o link curto no lugar da chave. */
export const CreationDropsSchema = z.strictObject({
  tool: GuardianCreationToolSchema,
  drops: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        fileName: FileNameSchema,
        sizeBytes: z.number().int().positive(),
        createdAt: InstantSchema,
        url: z.url(),
      }),
    )
    .max(GUARDIAN_CREATION_DROPS_PENDING_MAX),
})
export type CreationDrops = z.infer<typeof CreationDropsSchema>

/** A confirmação da criança: a chave volta só para o BFF apagar o arquivo já importado. */
export const CreationDropAckSchema = z.strictObject({
  id: IdentityUuidSchema,
  imported: z.boolean(),
  key: z.string().min(1).max(300).nullable(),
})
