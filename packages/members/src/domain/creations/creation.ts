import {
  type CreationStoragePartRef,
  isStudioSealedObjectKey,
  type StudioSealedReceipt,
} from '@sistemazero/core/creations/studio-sealed-storage'

/**
 * "Guardado na sua conta" (18/08/2026): as CRIAÇÕES dos editores livres — os jogos
 * do Estúdio Completo e os desenhos do Pinta — que o navegador sobe sozinho depois
 * do autosave, para voltarem sozinhos em outro computador (ou se o navegador
 * apagar). O `members` guarda só o ÍNDICE (metadados + quota); o blob comprimido
 * vive no R2 UGC privado, assinado pelo BFF (member-shell). Espelho do desenho dos
 * anexos do hub: registra → assina → o navegador envia → confirma.
 *
 * ⚠️ Regra de ouro do índice: NADA do que a lista mostra (nome, kind, `item_updated_at`,
 * thumb, `deleted_at`) muda na RESERVA — só no COMMIT, quando o blob já está no R2. A
 * reserva guarda tudo em `pending_*` e o commit promove. Sem isso, um PUT que não termina
 * deixava o índice apontando metadados novos para o blob velho, e o reconciliador da criança
 * perdia a referência do último estado confirmado.
 */
/**
 * ⚠️ O enum `creation_tool` do Postgres espelha esta lista (schema + migration): valor NOVO
 * entra sempre no FIM, com `ADD VALUE IF NOT EXISTS` numa migration própria (`0065`/`0072`/`0100`).
 * `molda` (04/09/2026) = a oficina 3D (modelos `.glb`, texturas, céus `.hdr`).
 * `lesson-studio`/`lesson-pinta` (10/10/2026) = o RASCUNHO do Estúdio e do Pinta DENTRO da fase,
 * um item por bloco (`itemId` = id do bloco). Ferramentas à parte, e não um "kind" das livres:
 * assim não entram em "Meus jogos", na galeria de entrega nem no portão de produto, e o acesso é
 * conferido pela FASE (ver `LessonDraftAccessService`). `lesson-molda` (29/11/2026) = o mesmo para
 * o bloco de Molda (o documento é o `sceneToJson` do modelo 3D).
 */
export const CREATION_TOOLS = [
  'studio',
  'pinta',
  'molda',
  'lesson-studio',
  'lesson-pinta',
  'lesson-molda',
] as const
export type CreationTool = (typeof CREATION_TOOLS)[number]

export function isCreationTool(value: unknown): value is CreationTool {
  return typeof value === 'string' && (CREATION_TOOLS as readonly string[]).includes(value)
}

/** Os rascunhos da fase: acesso pela aula, não pela posse do produto. */
export const LESSON_CREATION_TOOLS = ['lesson-studio', 'lesson-pinta', 'lesson-molda'] as const
export type LessonCreationTool = (typeof LESSON_CREATION_TOOLS)[number]
export type ProductCreationTool = Exclude<CreationTool, LessonCreationTool>

export function isLessonCreationTool(tool: CreationTool): tool is LessonCreationTool {
  return (LESSON_CREATION_TOOLS as readonly string[]).includes(tool)
}

/** O bloco de aula de cada rascunho (o `kind` do `lesson_blocks`). */
export const LESSON_CREATION_BLOCK_KIND: Readonly<
  Record<LessonCreationTool, 'studio' | 'pinta' | 'molda'>
> = {
  'lesson-studio': 'studio',
  'lesson-pinta': 'pinta',
  'lesson-molda': 'molda',
}

/**
 * O documento é um projeto do Estúdio (formato versionado, manifesto conferido no commit): vale
 * para o Estúdio Completo e para o Estúdio da fase.
 */
export function isStudioFormatTool(tool: CreationTool): boolean {
  return tool === 'studio' || tool === 'lesson-studio'
}

/**
 * Posse exigida por ferramenta (as mesmas refs do catálogo que gateiam as páginas
 * `/estudio`, `/pinta` e `/molda` do kids e o gate de produto do Pensa).
 */
export const CREATION_ACCESS_REF: Readonly<Record<ProductCreationTool, string>> = {
  studio: 'estudio-completo',
  pinta: 'pinta',
  molda: 'molda',
}

/** Nome da ferramenta nos recados (403 de posse). */
export const CREATION_TOOL_NAMES: Readonly<Record<ProductCreationTool, string>> = {
  studio: 'Estúdio Completo',
  pinta: 'Pinta',
  molda: 'Molda',
}

/**
 * Contagem zerada por ferramenta, DERIVADA da lista: um literal `{ studio: 0, pinta: 0 }`
 * para de compilar (e de contar) a cada ferramenta nova — o repositório e o fake usam isto.
 */
export function emptyCountByTool(): Record<CreationTool, number> {
  const out = {} as Record<CreationTool, number>
  for (const tool of CREATION_TOOLS) out[tool] = 0
  return out
}

/**
 * Tetos. Por ITEM: um projeto do Estúdio chega a 33 M chars de assets (a maior
 * parte já é base64, que o gzip pouco encolhe) — 40 MB comprimidos cobre com folga
 * e barra o absurdo. Por PERFIL: 1 GB somando as duas ferramentas (decisão dela,
 * 18/08/2026: o R2 custa ~US$ 0,015 por GB-mês e o download é grátis, então o teto de
 * bytes é freio contra abuso e bug, não decisão de custo — 1 GB faz o aviso "sem
 * espaço" virar raridade). Itens vivos por ferramenta: 2000 — nem a galeria do Pinta
 * nem a lista do Estúdio têm teto de quantidade, então este número é só o freio de
 * abuso; o teto que governa é o de bytes.
 */
export const CREATION_LIMITS = {
  maxItemBytes: 40 * 1024 * 1024,
  maxTotalBytes: 1024 * 1024 * 1024,
  maxItemsPerTool: 2000,
  maxNameChars: 120,
  maxKindChars: 40,
  maxItemIdChars: 64,
  /** A miniatura é opcional e PEQUENA (PNG data URL); acima disso é descartada, não recusada. */
  maxThumbChars: 12_000,
  /** Partes por item (= `PROJECT_ASSET_LIMITS.maxAssetsCount` do Estúdio: uma parte por asset). */
  maxPartsPerItem: 128,
} as const

/**
 * PARTES (revisão de desempenho, 19/08/2026): um item pode ser um MANIFESTO (o blob
 * principal da revisão: o programa, KB) + 0..N partes endereçadas por CONTEÚDO (SHA-256 hex
 * do JSON canônico de cada asset do Estúdio), cada uma um objeto próprio no R2
 * (`creationPartStorageKey`). O autosave sobe só o manifesto; uma parte só sobe quando o
 * item ainda não a tem (a reserva responde quais FALTAM). O Pinta não usa partes (0).
 */
export type CreationPartRef = CreationStoragePartRef

/** Includes incomplete or future receipts so a legacy mutation cannot discard them. */
export function hasStudioSealedStorage(record: {
  studioSealReceipt?: unknown
  storageRef: string | null
  parts: unknown
}): boolean {
  return (
    record.studioSealReceipt != null ||
    (record.storageRef !== null && isStudioSealedObjectKey(record.storageRef)) ||
    (Array.isArray(record.parts) &&
      record.parts.some((part) => part && typeof part === 'object' && 'protocol' in part))
  )
}

export const CREATION_PART_HASH_PATTERN = /^[a-f0-9]{64}$/

export function isCreationPartHash(value: unknown): value is string {
  return typeof value === 'string' && CREATION_PART_HASH_PATTERN.test(value)
}

/** Uma criação do índice, do jeito que a lista devolve (sem o blob). */
export interface CreationSummary {
  tool: CreationTool
  itemId: string
  name: string
  kind: string
  /** `updatedAt` do item, no relógio do editor; comparado à marca confirmada deste aparelho. */
  itemUpdatedAt: Date
  revision: number
  /** Versão do documento, independente da revisão de upload. Legado = 1. */
  formatVersion: number
  bytes: number
  thumb: string | null
  syncedAt: Date
  /** Presente somente no índice quando outro aparelho precisa aplicar esta exclusão. */
  deletedAt?: Date | null
  /**
   * Impressão digital do conteúdo da revisão corrente (`v1:<sha256>`, do navegador). Só os
   * rascunhos da fase a mandam hoje; `null` = não veio.
   */
  contentFingerprint?: string | null
}

/** O que a reserva guarda até o commit (a lista NÃO vê nada disto). */
export interface CreationPendingUpload {
  revision: number
  formatVersion: number
  maxReadFormatVersion?: number
  /** TOTAL reservado: manifesto + Σ partes referenciadas. */
  bytes: number
  name: string
  kind: string
  itemUpdatedAt: Date
  thumb: string | null
  /** As partes que a revisão reservada referencia (todas, faltantes ou não). */
  parts: CreationPartRef[]
  /** A impressão que o commit vai promover. */
  contentFingerprint: string | null
}

/** A linha completa (o repositório e os serviços). */
export interface CreationRecord extends CreationSummary {
  audience?: 'adult' | 'kids'
  id: string
  userId: string
  accountId: string
  /** Reserva em voo (`null` = nada reservado). A chave já foi assinada. */
  pending: CreationPendingUpload | null
  /** Maior revisão JÁ RESERVADA (monotônica, nunca volta): cada reserva ganha chave nova no R2. */
  lastReservedRevision: number
  storageRef: string | null
  /** As partes da revisão CORRENTE (vazio = blob único, ou legado). */
  parts: CreationPartRef[]
  /** Recibo autoritativo do manifesto Studio, presente apenas em uma publicação selada. */
  studioSealReceipt?: StudioSealedReceipt
  deletedAt: Date | null
  createdAt: Date
}

/**
 * Só os campos públicos — o que sai pelas rotas. `CreationRecord` estende o resumo,
 * então devolver o registro "como resumo" vazaria `userId`, `accountId`, `storageRef`…
 */
export function toCreationSummary(record: CreationSummary): CreationSummary {
  const summary: CreationSummary = {
    tool: record.tool,
    itemId: record.itemId,
    name: record.name,
    kind: record.kind,
    itemUpdatedAt: record.itemUpdatedAt,
    revision: record.revision,
    formatVersion: record.formatVersion,
    bytes: record.bytes,
    thumb: record.thumb,
    syncedAt: record.syncedAt,
  }
  if (record.deletedAt) summary.deletedAt = record.deletedAt
  if (record.contentFingerprint) summary.contentFingerprint = record.contentFingerprint
  return summary
}

/**
 * As chaves dos objetos no R2 vivem em `@sistemazero/core/creations` — a MESMA definição que o
 * BFF (`member-shell`) usa para conferir as partes no commit; re-exportadas aqui para os
 * chamadores do domínio. Blob por revisão (contador que nunca volta: duas reservas nunca
 * dividem chave); parte por item + hash + revisão de subida (uma chave nunca é reutilizada —
 * ver `CreationPartRef.rev`).
 */
export { creationPartStorageKey, creationStorageKey } from '@sistemazero/core/creations'

/** O estado do rascunho da fase que o "envio em dia" lê (um por bloco). */
export interface CreationDraftState {
  itemId: string
  fingerprint: string | null
  syncedAt: Date
}
