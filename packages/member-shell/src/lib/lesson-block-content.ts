import { type CommerceBlock, CommerceBlockSchema } from '@sistemazero/core/commerce'
import { isCertificateSignatureRole } from '@sistemazero/core/course/certificate'
import {
  conhecaBlockIssue,
  isMoldaLessonBlock,
  isPensaLessonBlock,
} from '@sistemazero/core/learning'
import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import type { Project } from '@sistemazero/studio'
import type {
  AudioBlock,
  CertificateBlock,
  ComingSoonBlock,
  ConhecaBlock,
  DialogueBlock,
  EbookBlock,
  EmbedBlock,
  ImageBlock,
  LessonBlockView,
  MaterialItem,
  MaterialsBlock,
  MoldaBlock,
  PensaBlock,
  PintaBlock,
  QuizBlock,
  RichTextBlock,
  StudioBlock,
  VideoBlock,
} from './types'

export type ParsedLessonBlock = {
  block: LessonBlockView
  content:
    | CommerceBlock
    | AudioBlock
    | CertificateBlock
    | ComingSoonBlock
    | ConhecaBlock
    | DialogueBlock
    | EbookBlock
    | EmbedBlock
    | ImageBlock
    | MaterialsBlock
    | QuizBlock
    | PintaBlock
    | MoldaBlock
    | PensaBlock
    | RichTextBlock
    | StudioBlock
    | VideoBlock
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function optionalString(record: Record<string, unknown>, key: string): boolean {
  return record[key] === undefined || typeof record[key] === 'string'
}

function optionalNumber(record: Record<string, unknown>, key: string): boolean {
  return record[key] === undefined || typeof record[key] === 'number'
}

function optionalBoolean(record: Record<string, unknown>, key: string): boolean {
  return record[key] === undefined || typeof record[key] === 'boolean'
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function optionalStringArray(record: Record<string, unknown>, key: string): boolean {
  return record[key] === undefined || isStringArray(record[key])
}

/**
 * O projeto Python do Estúdio é o documento da versão 3 do core (o `main.py` do clássico ou a árvore
 * do Pro), sem os três arquivos do JavaScript. Sem este ramo, o bloco do Estúdio com Python sumia
 * da aula em silêncio (o parser devolvia `null`), em casa e no tablet da escola (achado na prova de
 * navegador do C2b). O documento inteiro passa pela régua do core, a mesma do Members.
 */
function isPythonProjectDocument(value: Record<string, unknown>): boolean {
  return (
    value.programmingLanguage === 'python' && StudioProjectDocumentSchema.safeParse(value).success
  )
}

function isProject(value: unknown): value is Project {
  if (isRecord(value) && isPythonProjectDocument(value)) return true
  if (!isRecord(value) || !isRecord(value.files)) return false
  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    typeof value.mode !== 'string' ||
    typeof value.files['index.html'] !== 'string' ||
    typeof value.files['style.css'] !== 'string' ||
    typeof value.files['script.js'] !== 'string' ||
    !('ir' in value) ||
    !('blocksState' in value) ||
    !Array.isArray(value.installedExtensions)
  ) {
    return false
  }
  if (
    !value.installedExtensions.every(
      (extension) =>
        isRecord(extension) &&
        typeof extension.id === 'string' &&
        typeof extension.version === 'string' &&
        typeof extension.installedAt === 'number',
    )
  ) {
    return false
  }
  if (
    value.extraFiles !== undefined &&
    (!Array.isArray(value.extraFiles) ||
      !value.extraFiles.every(
        (file) =>
          isRecord(file) &&
          typeof file.name === 'string' &&
          typeof file.language === 'string' &&
          typeof file.content === 'string',
      ))
  ) {
    return false
  }
  if (
    value.assets !== undefined &&
    (!Array.isArray(value.assets) ||
      !value.assets.every(
        (asset) =>
          isRecord(asset) &&
          typeof asset.id === 'string' &&
          typeof asset.name === 'string' &&
          typeof asset.kind === 'string' &&
          typeof asset.dataUrl === 'string',
      ))
  ) {
    return false
  }
  return (
    (value.kind === undefined || value.kind === 'classic' || value.kind === 'pro') &&
    (value.tree === undefined || isRecord(value.tree)) &&
    (value.proMeta === undefined || isRecord(value.proMeta))
  )
}

function isRichTextBlock(value: unknown): value is RichTextBlock {
  return (
    isRecord(value) &&
    value.kind === 'rich_text' &&
    optionalString(value, 'html') &&
    optionalString(value, 'markdown') &&
    optionalStringArray(value, 'codeLanguageHints')
  )
}

function isVideoBlock(value: unknown): value is VideoBlock {
  return (
    isRecord(value) &&
    value.kind === 'video' &&
    ['mux', 'youtube', 'vimeo', 'file'].includes(
      typeof value.provider === 'string' ? value.provider : '',
    ) &&
    typeof value.src === 'string' &&
    optionalString(value, 'posterUrl') &&
    optionalNumber(value, 'durationSeconds') &&
    (value.captions === undefined ||
      (Array.isArray(value.captions) &&
        value.captions.every(
          (caption) =>
            isRecord(caption) &&
            typeof caption.lang === 'string' &&
            typeof caption.url === 'string',
        )))
  )
}

function isImageBlock(value: unknown): value is ImageBlock {
  return (
    isRecord(value) &&
    value.kind === 'image' &&
    typeof value.url === 'string' &&
    optionalString(value, 'alt') &&
    optionalString(value, 'caption')
  )
}

function isAudioBlock(value: unknown): value is AudioBlock {
  return (
    isRecord(value) &&
    value.kind === 'audio' &&
    typeof value.url === 'string' &&
    optionalNumber(value, 'durationSeconds')
  )
}

function isQuizBlock(value: unknown): value is QuizBlock {
  return (
    isRecord(value) &&
    value.kind === 'quiz' &&
    Array.isArray(value.questions) &&
    value.questions.every(
      (question) =>
        isRecord(question) &&
        typeof question.id === 'string' &&
        typeof question.prompt === 'string' &&
        Array.isArray(question.choices) &&
        question.choices.every(
          (choice) =>
            isRecord(choice) && typeof choice.id === 'string' && typeof choice.label === 'string',
        ),
    ) &&
    (value.passingScore === undefined ||
      value.passingScore === null ||
      typeof value.passingScore === 'number')
  )
}

function isEmbedBlock(value: unknown): value is EmbedBlock {
  return (
    isRecord(value) &&
    value.kind === 'embed' &&
    optionalString(value, 'html') &&
    optionalString(value, 'sandbox') &&
    optionalString(value, 'embedType') &&
    optionalString(value, 'src') &&
    optionalNumber(value, 'height')
  )
}

function isEbookBlock(value: unknown): value is EbookBlock {
  return isRecord(value) && value.kind === 'ebook' && optionalString(value, 'title')
}

export function isCertificateBlock(value: unknown): value is CertificateBlock {
  if (!isRecord(value) || value.kind !== 'certificate') return false
  const stringFields = [
    'baseImageUrl',
    'introLine',
    'coursePhrase',
    'bodyText',
    'accentColor',
    'title',
    'issuerName',
    'signatureImageUrl',
    'logoUrl',
    'message',
  ]
  if (!stringFields.every((field) => optionalString(value, field))) return false
  return (
    value.signatures === undefined ||
    (Array.isArray(value.signatures) &&
      value.signatures.every(
        (signature) =>
          isRecord(signature) &&
          optionalString(signature, 'imageUrl') &&
          optionalString(signature, 'name') &&
          optionalString(signature, 'credentials') &&
          (signature.role === undefined || isCertificateSignatureRole(signature.role)),
      ))
  )
}

function isStudioBlock(value: unknown): value is StudioBlock {
  if (!isRecord(value) || value.kind !== 'studio' || !isProject(value.initialProject)) return false
  if (
    !optionalString(value, 'level') ||
    !optionalStringArray(value, 'allowBlocks') ||
    !optionalStringArray(value, 'allowCategories') ||
    !optionalStringArray(value, 'allowedModes') ||
    !optionalBoolean(value, 'allowLevelReveal') ||
    !optionalString(value, 'chain') ||
    (value.activity !== undefined && !isRecord(value.activity))
  ) {
    return false
  }
  return (
    value.showcase === undefined ||
    (isRecord(value.showcase) &&
      typeof value.showcase.enabled === 'boolean' &&
      optionalString(value.showcase, 'title') &&
      optionalString(value.showcase, 'summary') &&
      optionalString(value.showcase, 'defaultCoverUrl'))
  )
}

/**
 * ⚠️ O `initialAsset` é validado só na FORMA MÍNIMA (objeto com `id`/`name`/`kind` texto): o
 * formato interno do desenho é do Pinta, que o sanea ao abrir, e reimplementá-lo aqui daria uma
 * segunda régua para manter em dia — a primeira que drifasse faria o bloco SUMIR da aula.
 *
 * O modelo completo da professora (`pinta-lesson-model`, a forma que o Admin publica desde 30/11)
 * passa pela régua do core (`PintaLessonModelSchema`), a mesma do Members e do manifesto, e só
 * fora da galeria. Antes o modelo não tinha `id`/`name` no topo e o bloco sumia da aula em casa e
 * no tablet (achado do aceite C5 da Escola).
 */
function isPintaBlock(value: unknown): value is PintaBlock {
  if (!isRecord(value) || value.kind !== 'pinta' || !isRecord(value.initialAsset)) return false
  const asset = value.initialAsset
  if (asset.kind === 'pinta-lesson-model')
    return (
      value.gallery === undefined &&
      PintaLessonModelSchema.safeParse(asset).success &&
      optionalStringArray(value, 'allowTools') &&
      optionalString(value, 'chain')
    )
  if (
    typeof asset.id !== 'string' ||
    typeof asset.name !== 'string' ||
    typeof asset.kind !== 'string'
  ) {
    return false
  }
  return optionalStringArray(value, 'allowTools') && optionalString(value, 'chain')
}

/**
 * O bloco de Molda pela régua do core (`moldaLessonBlockIssue`, a mesma do members e do Admin): o
 * bloco não carrega documento, só como começa, então não há segunda régua para drifar.
 */
function isMoldaBlock(value: unknown): value is MoldaBlock {
  return isMoldaLessonBlock(value)
}

function isComingSoonBlock(value: unknown): value is ComingSoonBlock {
  return isRecord(value) && value.kind === 'coming_soon' && optionalString(value, 'message')
}

/**
 * ⚠️⚠️ Guarda do bloco de MATERIAIS. Sem o `case` no `parseLessonBlock` o `default` devolve
 * `null` e o bloco SOME da aula sem erro nenhum — é a armadilha silenciosa deste arquivo.
 *
 * ⚠️ Item torto é DESCARTADO em vez de derrubar o bloco: um material a menos é melhor que uma
 * lista inteira sumindo. Lista que fica vazia depois da limpeza reprova, e aí o bloco some mesmo
 * (não há o que mostrar).
 */
function isMaterialItem(value: unknown): value is MaterialItem {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || value.id.length === 0) return false
  switch (value.kind) {
    case 'file':
      return typeof value.attachmentId === 'string' && value.attachmentId.length > 0
    case 'image':
      return typeof value.url === 'string' && value.url.length > 0
    case 'text':
      return typeof value.markdown === 'string' && value.markdown.length > 0
    case 'link':
      return (
        typeof value.url === 'string' &&
        value.url.length > 0 &&
        typeof value.label === 'string' &&
        value.label.length > 0
      )
    case 'video':
      return typeof value.url === 'string' && value.url.length > 0
    default:
      return false
  }
}

function isMaterialsBlock(value: unknown): value is MaterialsBlock {
  if (!isRecord(value) || value.kind !== 'materials') return false
  if (!optionalString(value, 'title')) return false
  return Array.isArray(value.items) && value.items.some(isMaterialItem)
}

const DIALOGUE_POSES = new Set(['speaking', 'happy', 'thinking', 'celebrating'])

function isDialogueBlock(value: unknown): value is DialogueBlock {
  if (!isRecord(value) || value.kind !== 'dialogue') return false
  if (typeof value.text !== 'string' || value.text.length === 0) return false
  return (
    value.pose === undefined || (typeof value.pose === 'string' && DIALOGUE_POSES.has(value.pose))
  )
}

export function parseLessonBlock(block: LessonBlockView): ParsedLessonBlock | null {
  const value = block.content
  switch (block.kind) {
    case 'gift':
    case 'purchase': {
      const parsed = CommerceBlockSchema.safeParse(value)
      return parsed.success && parsed.data.kind === block.kind
        ? { block, content: parsed.data }
        : null
    }
    case 'rich_text':
      return isRichTextBlock(value) ? { block, content: value } : null
    case 'dialogue':
      return isDialogueBlock(value) ? { block, content: value } : null
    case 'video':
      return isVideoBlock(value) ? { block, content: value } : null
    case 'image':
      return isImageBlock(value) ? { block, content: value } : null
    case 'audio':
      return isAudioBlock(value) ? { block, content: value } : null
    case 'quiz':
      return isQuizBlock(value) ? { block, content: value } : null
    case 'embed':
      return isEmbedBlock(value) ? { block, content: value } : null
    case 'ebook':
      return isEbookBlock(value) ? { block, content: value } : null
    case 'certificate':
      return isCertificateBlock(value) ? { block, content: value } : null
    case 'studio':
      return isStudioBlock(value) ? { block, content: value } : null
    case 'pinta':
      return isPintaBlock(value) ? { block, content: value } : null
    case 'pensa':
      return isPensaLessonBlock(value) ? { block, content: value } : null
    case 'molda':
      return isMoldaBlock(value) ? { block, content: value } : null
    case 'coming_soon':
      return isComingSoonBlock(value) ? { block, content: value } : null
    case 'conheca':
      return conhecaBlockIssue(value) === null ? { block, content: value as ConhecaBlock } : null
    case 'materials':
      return isMaterialsBlock(value)
        ? { block, content: { ...value, items: value.items.filter(isMaterialItem) } }
        : null
    default:
      return null
  }
}
