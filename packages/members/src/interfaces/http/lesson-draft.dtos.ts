import { ValidationError } from '@sistemazero/core/errors'
import { isGalleryDeliveryConfig, type LessonDraftCommand } from '@sistemazero/core/learning'
import { PensaLessonBlockSchema } from '@sistemazero/core/learning/pensa-block'
import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import { getSchemaValidator, type TSchema, t } from 'elysia'
import type { LessonBlockContent } from '../../domain/course/lesson-block'
import { LESSON_BLOCK_KINDS } from '../../domain/course/lesson-block'
import { LessonBlockContentSchema } from './dtos'
import { LessonSectionSchema, SectionCompletionDraftSchema } from './learning.dtos'

/** Keep the editor's structural contract while allowing unfinished text, choices and URLs. */
function authoringSchema(schema: TSchema): TSchema {
  const result = { ...schema }
  delete result.minLength
  delete result.minItems
  delete result.pattern
  delete result.format
  if (schema.properties)
    result.properties = Object.fromEntries(
      Object.entries<TSchema>(schema.properties).map(([key, value]) => [
        key,
        authoringSchema(value),
      ]),
    )
  if (schema.items && !Array.isArray(schema.items)) result.items = authoringSchema(schema.items)
  for (const key of ['anyOf', 'allOf', 'oneOf'])
    if (schema[key]) result[key] = schema[key].map(authoringSchema)
  if (schema.patternProperties)
    result.patternProperties = Object.fromEntries(
      Object.entries<TSchema>(schema.patternProperties).map(([key, value]) => [
        key,
        authoringSchema(value),
      ]),
    )
  return result
}
const draftBlockValidator = getSchemaValidator(authoringSchema(LessonBlockContentSchema))

const Id = t.String({ format: 'uuid' })
const DraftSection = t.Object({
  ...LessonSectionSchema.properties,
  title: t.String({ maxLength: 200 }),
  completion: t.Optional(SectionCompletionDraftSchema),
})
const Attachment = t.Object({
  id: Id,
  label: t.String({ maxLength: 200 }),
  url: t.String({ maxLength: 4000 }),
  fileType: t.Union([t.String({ maxLength: 100 }), t.Null()]),
  sizeBytes: t.Union([t.Integer({ minimum: 0, maximum: 2147483647 }), t.Null()]),
  zappyStudentNotebook: t.Optional(t.Boolean()),
})
const Video = t.Object({
  blockId: Id,
  instructions: t.String({ maxLength: 5000 }),
  videoId: t.Union([t.String({ pattern: '^[0-9]{1,20}$' }), t.Null()]),
})
export const DraftCommandSchema = t.Object({
  expectedRevision: Id,
  operationId: Id,
  modelSourceURL: t.Optional(t.String({ maxLength: 8192 })),
  change: t.Union([
    t.Object({ type: t.Literal('pinta-model'), blockId: Id, model: t.Unknown() }),
    t.Object({
      type: t.Literal('studio-example'),
      blockId: Id,
      sectionId: Id,
      role: t.Union([t.Literal('entry'), t.Literal('solution')]),
      action: t.Union([
        t.Object({ type: t.Literal('save'), exampleId: Id, project: t.Unknown() }),
        t.Object({ type: t.Literal('reuse'), exampleId: Id }),
        t.Object({ type: t.Literal('clear') }),
      ]),
    }),
    t.Object({
      type: t.Literal('block'),
      block: t.Object({
        id: Id,
        content: t.Object(
          { kind: t.Union(LESSON_BLOCK_KINDS.map((kind) => t.Literal(kind))) },
          { additionalProperties: true },
        ),
      }),
      sectionId: t.Optional(t.Union([Id, t.Null()])),
    }),
    t.Object({ type: t.Literal('remove-block'), blockId: Id }),
    t.Object({
      type: t.Literal('structure'),
      sections: t.Array(DraftSection, { maxItems: 60 }),
    }),
    t.Object({
      type: t.Literal('metadata'),
      title: t.String({ maxLength: 200 }),
      slug: t.String({ maxLength: 200 }),
      estimatedMinutes: t.Union([t.Integer({ minimum: 0, maximum: 10000 }), t.Null()]),
    }),
    t.Object({
      type: t.Literal('attachments'),
      attachments: t.Array(Attachment, { maxItems: 100 }),
    }),
    t.Object({
      type: t.Literal('planned-videos'),
      plannedVideos: t.Array(Video, { maxItems: 200 }),
    }),
  ]),
})
export const DraftPublishSchema = t.Object({
  expectedRevision: Id,
  operationId: Id,
  /** Server BFF checks Vimeo processing before forwarding these ids. */
  readyVideoIds: t.Array(t.String({ pattern: '^[0-9]{1,20}$' }), { maxItems: 200 }),
})
/**
 * "Trazer a versão publicada de volta."
 *
 * `ids` ausente = TUDO (o rascunho vira o publicado). Com a lista, só aquelas peças voltam — são
 * ids de BLOCO ou de MATERIAL, os mesmos que o painel do admin mostra como "sumiram". O teto
 * acompanha o do documento (200 blocos + 100 anexos).
 */
export const DraftRestoreSchema = t.Object({
  expectedRevision: Id,
  operationId: Id,
  ids: t.Optional(t.Array(Id, { maxItems: 300 })),
})
export const DraftUndoRestoreSchema = t.Object({ expectedRevision: Id, operationId: Id })

const publishedBlockValidator = getSchemaValidator(LessonBlockContentSchema)
export function parsePublishedLessonBlock(value: unknown): LessonBlockContent {
  // Legacy embed metadata is ignored by the player; validate its current HTML contract.
  if (value && typeof value === 'object' && 'kind' in value && value.kind === 'embed') {
    value = Object.fromEntries(
      Object.entries(value).filter(([key]) => !['embedType', 'src', 'height'].includes(key)),
    )
  }
  const model = nativePintaModel(value)
  const result = publishedBlockValidator.safeParse(
    model ? pintaValidationShape(value, model) : value,
  )
  if (!result.success)
    throw new ValidationError('Preencha os campos obrigatórios deste bloco antes de publicar.')
  if (result.data.kind === 'pensa') {
    const pensa = PensaLessonBlockSchema.safeParse(result.data)
    if (!pensa.success)
      throw new ValidationError('Confira o quadro inicial do Pensa antes de publicar.')
    return pensa.data
  }
  return model ? ({ ...result.data, initialAsset: model } as LessonBlockContent) : result.data
}

function nativePintaModel(value: unknown) {
  if (
    !value ||
    typeof value !== 'object' ||
    !('kind' in value) ||
    value.kind !== 'pinta' ||
    !('initialAsset' in value)
  )
    return null
  const asset = value.initialAsset
  if (
    !asset ||
    typeof asset !== 'object' ||
    !('kind' in asset) ||
    asset.kind !== 'pinta-lesson-model'
  )
    return null
  if ('gallery' in value && isGalleryDeliveryConfig(value.gallery, 'pinta'))
    throw new ValidationError('A galeria não recebe um modelo inicial.')
  const parsed = PintaLessonModelSchema.safeParse(asset)
  if (!parsed.success)
    throw new ValidationError('O modelo completo precisa manter sua referência original.')
  return parsed.data
}
/** Validate legacy block controls without duplicating the native model schema; the original reference is returned unchanged. */
function pintaValidationShape(
  value: unknown,
  model: NonNullable<ReturnType<typeof nativePintaModel>>,
) {
  return {
    ...(value as Record<string, unknown>),
    initialAsset: { id: model.root.id, name: model.root.name.slice(0, 100), kind: model.root.kind },
  }
}
/**
 * Diz QUAL bloco e QUAL campo reprovaram.
 *
 * ⚠️ Validar contra a UNIÃO não serve para falar: o TypeBox devolve um único "Expected union
 * value" na RAIZ, sem caminho. Então a mensagem valida de novo contra o RAMO do `kind` que o
 * bloco diz ter — aí o erro vem com o caminho de verdade (`/activity/scene`, por exemplo).
 *
 * ⚠️⚠️ Isto não é cosmético. O editor desabilita o botão de salvar do bloco inválido, então a
 * professora não tem como consertar pela tela; sem saber QUAL bloco a frase acusa, ela também não
 * tem como apagá-lo. Uma mensagem muda trava a aula inteira.
 */
const branchValidators = new Map<string, ReturnType<typeof getSchemaValidator>>()
function blockRejection(content: { kind: string }): string {
  if (branchValidators.size === 0) {
    const byKind = new Map<string, TSchema[]>()
    for (const branch of (authoringSchema(LessonBlockContentSchema).anyOf ?? []) as TSchema[]) {
      const kind = branch.properties?.kind?.const
      if (typeof kind === 'string') byKind.set(kind, [...(byKind.get(kind) ?? []), branch])
    }
    for (const [kind, branches] of byKind)
      branchValidators.set(
        kind,
        getSchemaValidator(branches.length === 1 ? branches[0]! : t.Union(branches)),
      )
  }
  const [first] = [...(branchValidators.get(content.kind)?.Errors(content) ?? [])]
  const onde = first?.path ? ` O campo \`${first.path}\` não confere: ${first.message}.` : ''
  return `O bloco "${content.kind}" precisa manter os campos do seu tipo. Textos e respostas podem ficar vazios no rascunho.${onde}`
}

// The JSON object remains open while authoring, but its discriminant is always retained.
export function draftCommand(value: typeof DraftCommandSchema.static): LessonDraftCommand {
  if (value.change.type === 'block') {
    const { content } = value.change.block
    const model = nativePintaModel(content)
    if (!draftBlockValidator.Check(model ? pintaValidationShape(content, model) : content)) {
      throw new ValidationError(blockRejection(content))
    }
  }
  if (value.change.type === 'pinta-model') {
    const parsed = PintaLessonModelSchema.safeParse(value.change.model)
    if (!parsed.success) throw new ValidationError('A referência do modelo didático não confere.')
    return {
      expectedRevision: value.expectedRevision,
      operationId: value.operationId,
      change: { ...value.change, model: parsed.data },
    }
  }
  return {
    expectedRevision: value.expectedRevision,
    operationId: value.operationId,
    change: value.change,
  }
}
