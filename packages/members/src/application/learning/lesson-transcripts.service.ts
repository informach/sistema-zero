import {
  LESSON_TRANSCRIPTS_MAX,
  type LessonTranscript,
  type LessonTranscripts,
  LessonTranscriptsSchema,
} from '@sistemazero/core/learning/lesson-transcripts'
import type { LessonCaptionsReader } from '../../domain/ports/lesson-captions-reader.port'
import type { LearningExecutionService } from './learning-execution.service'

/** Vídeos lidos ao mesmo tempo (cada um é uma legenda no R2). */
const CAPTIONS_AT_ONCE = 4

interface CaptionTrack {
  lang: string
  url: string
}

/** A legenda em português do bloco de vídeo (ou a primeira, sem português). */
export function preferredCaption(content: unknown): CaptionTrack | null {
  if (!content || typeof content !== 'object') return null
  const captions = (content as { captions?: unknown }).captions
  if (!Array.isArray(captions)) return null
  const tracks = captions.filter(
    (item): item is CaptionTrack =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as CaptionTrack).lang === 'string' &&
      (item as CaptionTrack).lang.trim().length > 0 &&
      (item as CaptionTrack).lang.length <= 20 &&
      typeof (item as CaptionTrack).url === 'string',
  )
  return tracks.find((track) => track.lang.toLowerCase().startsWith('pt')) ?? tracks[0] ?? null
}

/**
 * A transcrição dos vídeos da aula (Mesa da família, lote 4, 16/12/2026), lida sob demanda pelo
 * "Ler a transcrição". O acesso é EXATAMENTE o da leitura da aula: a mesma `open` (autorização,
 * curso e público conferidos, partes trancadas e "em breve" escondidos), e só os vídeos que ela
 * devolve entram. O texto vem da legenda que o bloco guarda (`captions[].url`). Vídeo sem legenda,
 * ou com a legenda fora do ar, simplesmente não aparece; lista vazia = a aula não tem transcrição.
 */
export class LessonTranscriptsService {
  constructor(
    private readonly deps: {
      execution: Pick<LearningExecutionService, 'open'>
      captions: LessonCaptionsReader
    },
  ) {}

  async read(
    request: Parameters<LearningExecutionService['open']>[0],
    slug: string,
    lessonId: string,
    audience?: 'kids' | 'adult',
  ): Promise<LessonTranscripts> {
    const view = await this.deps.execution.open(request, slug, lessonId, audience)
    const videos = view.blocks
      .filter((block) => block.kind === 'video')
      .map((block) => ({ blockId: block.id, caption: preferredCaption(block.content) }))
      .filter((item): item is { blockId: string; caption: CaptionTrack } => item.caption !== null)
      .slice(0, LESSON_TRANSCRIPTS_MAX)
    const transcripts: Array<LessonTranscript | null> = new Array(videos.length).fill(null)
    let next = 0
    const worker = async () => {
      while (next < videos.length) {
        const index = next++
        const video = videos[index]
        if (!video) continue
        const paragraphs = await this.deps.captions.paragraphs(video.caption.url)
        if (paragraphs?.length)
          transcripts[index] = {
            blockId: video.blockId,
            lang: video.caption.lang.trim(),
            paragraphs,
          }
      }
    }
    await Promise.all(Array.from({ length: Math.min(CAPTIONS_AT_ONCE, videos.length) }, worker))
    const seen = new Set<string>()
    return LessonTranscriptsSchema.parse({
      lessonId,
      transcripts: transcripts.filter((item): item is LessonTranscript => {
        if (!item || seen.has(item.blockId)) return false
        seen.add(item.blockId)
        return true
      }),
    })
  }
}
