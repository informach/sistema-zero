import { moduleAnimation } from '@sistemazero/core/course/module-animation'
import {
  type CourseTransferContext,
  CourseTransferResultSchema,
  type CourseTransferTask,
  CourseTransferTaskSchema,
} from '@sistemazero/core/course/publication'
import { inventoryCourseMedia } from '@sistemazero/core/course/publication-media'
import {
  type PintaLessonModel,
  PintaLessonModelSchema,
} from '@sistemazero/core/learning/pinta-lesson-model'
import type { PublicationWorkTask } from '../ports/course-publication.port'
import { type CourseSnapshot, hash } from './course-sync'
import type { PublicationTaskSeed } from './jobs'
import { type CoursePromotionMedia, promotionMediaSource } from './promotion'

/** Inventory before any copy. Repeated aliases and planned-only videos share one task. */
export function courseTransferTasks(
  source: CourseSnapshot,
  context: CourseTransferContext,
): PublicationTaskSeed[] {
  const input = promotionMediaSource(source)
  const models = new Map<string, PintaLessonModel>()
  for (const lesson of input.lessons)
    for (const document of [lesson.published, lesson.draft?.document]) {
      if (!document) continue
      for (const block of document.blocks) {
        const candidate = block.content.kind === 'pinta' ? block.content.initialAsset : null
        if (
          !candidate ||
          typeof candidate !== 'object' ||
          !('kind' in candidate) ||
          candidate.kind !== 'pinta-lesson-model'
        )
          continue
        const model = PintaLessonModelSchema.parse(candidate),
          key = model.storageRef.slice(7),
          previous = models.get(key)
        if (block.content.gallery !== undefined) throw Error('A galeria não recebe modelo inicial.')
        if (previous && hash(previous) !== hash(model))
          throw Error('O mesmo modelo tem metadados conflitantes.')
        models.set(key, model)
      }
    }
  const hints = new Map<string, { kind: 'module-animation' | 'animation-poster'; sha256: string }>()
  for (const row of input.modules) {
    const animation = moduleAnimation(row.animation)
    if (!animation) continue
    hints.set(animation.url, { kind: 'module-animation', sha256: animation.sha256 })
    hints.set(animation.poster.url, { kind: 'animation-poster', sha256: animation.poster.sha256 })
  }
  const resources: CourseTransferTask[] = inventoryCourseMedia(input, context.origin).map(
    (resource) => {
      if (resource.kind === 'vimeo')
        return { kind: 'vimeo-copy', videoId: resource.videoId!, sources: resource.sources }
      const model = models.get(resource.key!)
      if (model) {
        if (
          resource.kind !== 'r2-private' ||
          resource.sources.some((source) => source !== model.storageRef)
        )
          throw Error('O modelo didático precisa permanecer privado.')
        return {
          kind: 'r2-copy',
          visibility: 'private',
          key: resource.key!,
          sources: resource.sources,
          destinationKind: 'pinta-model',
          model,
        }
      }
      if (resource.key?.startsWith('admin/pinta-lesson-models/'))
        throw Error('Modelo didático sem referência completa.')
      const roles = resource.sources.flatMap((url) => (hints.has(url) ? [hints.get(url)!] : []))
      if (roles.some((role) => role.kind !== roles[0]?.kind || role.sha256 !== roles[0]?.sha256))
        throw new Error('A mesma arte tem versões ou papéis conflitantes')
      return {
        kind: 'r2-copy',
        visibility: resource.kind === 'r2-private' ? 'private' : 'public',
        key: resource.key!,
        sources: resource.sources,
        destinationKind: roles[0]?.kind ?? 'file',
        ...(roles[0] ? { sha256: roles[0].sha256 } : {}),
      }
    },
  )
  const videos = new Set(
    resources.flatMap((resource) => (resource.kind === 'vimeo-copy' ? [resource.videoId] : [])),
  )
  for (const lesson of input.lessons)
    for (const video of lesson.published.plannedVideos) {
      if (video.videoId && !videos.has(video.videoId)) {
        resources.push({ kind: 'vimeo-copy', videoId: video.videoId, sources: [] })
        videos.add(video.videoId)
      }
    }
  if (resources.length > 5000) throw new Error('O curso excede o teto de recursos por publicação')
  return resources.map((resource) => {
    const input = CourseTransferTaskSchema.parse(resource)
    return { id: `${input.kind}:${hash(input)}`, kind: input.kind, input }
  })
}

/** Results are bound to the exact task, never accepted merely because they contain valid URLs. */
export function courseTransferProof(
  context: CourseTransferContext,
  tasks: readonly PublicationWorkTask[],
): CoursePromotionMedia {
  const replacements: Record<string, string> = {}
  const videos: Record<string, string> = {}
  const verifiedPintaModels: PintaLessonModel[] = []
  for (const task of tasks) {
    if (!['r2-copy', 'vimeo-copy'].includes(task.kind)) continue
    if (task.status !== 'completed') throw new Error('A transferência ainda não terminou')
    const input = CourseTransferTaskSchema.parse(task.input)
    const result = CourseTransferResultSchema.parse(task.result)
    if (
      input.kind !== result.kind ||
      (result.kind === 'r2-copy' &&
        (input.kind !== 'r2-copy' ||
          input.key !== result.sourceKey ||
          input.visibility !== result.visibility)) ||
      (result.kind === 'vimeo-copy' &&
        (input.kind !== 'vimeo-copy' ||
          input.videoId !== result.sourceVideoId ||
          result.videoId === result.sourceVideoId))
    )
      throw new Error('A cópia pertence a outro recurso')
    if (input.kind === 'r2-copy' && input.destinationKind === 'pinta-model') {
      const model = PintaLessonModelSchema.parse(input.model)
      if (
        result.kind !== 'r2-copy' ||
        result.visibility !== 'private' ||
        model.storageRef !== `r2priv:${input.key}` ||
        result.destinationKey !== input.key ||
        result.bytes !== model.bytes ||
        result.url !== model.storageRef
      )
        throw Error('A transferência precisa conservar o modelo completo e sua chave canônica.')
      verifiedPintaModels.push(model)
    }
    const url = result.kind === 'vimeo-copy' ? result.embedUrl : result.url
    if (!Array.isArray(input.sources) || input.sources.some((source) => typeof source !== 'string'))
      throw new Error('Referências de transferência inválidas')
    for (const source of input.sources) {
      if (replacements[source] && replacements[source] !== url)
        throw new Error('A mesma referência tem dois destinos')
      replacements[source] = url
    }
    if (result.kind === 'vimeo-copy') videos[result.sourceVideoId] = result.embedUrl
  }
  return {
    origin: context.origin,
    replacements,
    videos,
    ...(verifiedPintaModels.length ? { verifiedPintaModels } : {}),
    ...(context.salesPageUrl ? { salesPageUrl: context.salesPageUrl } : {}),
  }
}
