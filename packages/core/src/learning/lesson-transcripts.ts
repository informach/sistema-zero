import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/**
 * A transcrição dos vídeos da aula adulta (Mesa da família, lote 4, 16/12/2026): o "Ler a
 * transcrição" da prancha Aula. O texto sai da legenda que o Admin já re-hospeda no R2 ao checar o
 * vídeo (`captions[].url` do bloco de vídeo, a mesma fonte da base do Zappy) e chega limpo: sem
 * `WEBVTT`, sem tempos, sem ids de cue, sem marcação, agrupado em parágrafos.
 *
 * Leitura PRÓPRIA, sob demanda (`GET /members/courses/:slug/lessons/:lessonId/transcripts`): a
 * leitura da aula é quente e não carrega o texto. Lista vazia = a aula não tem transcrição (a tela
 * esconde o botão); um vídeo sem item na lista também não tem.
 */

/** Teto de um parágrafo (o agrupamento quebra bem antes; o teto só barra resposta torta). */
export const LESSON_TRANSCRIPT_PARAGRAPH_MAX = 2_000
/** Parágrafos de um vídeo. Uma aula de 2 horas cabe com folga. */
export const LESSON_TRANSCRIPT_PARAGRAPHS_MAX = 1_000
/** Vídeos com transcrição numa aula. */
export const LESSON_TRANSCRIPTS_MAX = 50

/** Pausa da fala, em segundos, que abre um parágrafo novo. */
const PARAGRAPH_GAP_SECONDS = 2.5
/** A partir deste tamanho, o parágrafo fecha no próximo fim de frase. */
const PARAGRAPH_SOFT_CHARS = 450
/** Teto do agrupamento: fecha o parágrafo mesmo sem fim de frase. */
const PARAGRAPH_HARD_CHARS = 1_200

export const LessonTranscriptSchema = z.strictObject({
  /** O bloco de vídeo da aula (o mesmo `id` da leitura da aula). */
  blockId: IdentityUuidSchema,
  /** Idioma da legenda (`pt`, `pt-br`...), como o Admin gravou. */
  lang: z.string().min(1).max(20),
  paragraphs: z
    .array(z.string().min(1).max(LESSON_TRANSCRIPT_PARAGRAPH_MAX))
    .min(1)
    .max(LESSON_TRANSCRIPT_PARAGRAPHS_MAX),
})
export type LessonTranscript = z.infer<typeof LessonTranscriptSchema>

export const LessonTranscriptsSchema = z
  .strictObject({
    lessonId: IdentityUuidSchema,
    transcripts: z.array(LessonTranscriptSchema).max(LESSON_TRANSCRIPTS_MAX),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>()
    for (const [index, item] of value.transcripts.entries()) {
      if (seen.has(item.blockId))
        ctx.addIssue({
          code: 'custom',
          path: ['transcripts', index, 'blockId'],
          message: 'Vídeo repetido na transcrição.',
        })
      seen.add(item.blockId)
    }
  })
export type LessonTranscripts = z.infer<typeof LessonTranscriptsSchema>

interface Cue {
  start: number | null
  end: number | null
  text: string
}

const TIMING =
  /^((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)/

function seconds(stamp: string): number {
  const parts = stamp.replace(',', '.').split(':').map(Number)
  return parts.reduce((total, part) => total * 60 + part, 0)
}

/** Tira marcação (`<v Fala>`, `<c>`, `<00:01.000>`, `<b>`), entidades e espaço sobrando. */
function cleanCueText(text: string): string {
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?…])/g, '$1')
    .trim()
}

function vttCues(vtt: string): Cue[] {
  const cues: Cue[] = []
  const blocks = vtt
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
  for (const block of blocks) {
    const lines = block.split('\n').filter((line) => line.trim() !== '')
    if (!lines.length) continue
    const first = lines[0]?.trim() ?? ''
    if (/^WEBVTT(?:\s|$)/.test(first) || /^(NOTE|STYLE|REGION)(?:\s|$)/.test(first)) continue
    const timingIndex = lines.findIndex((line) => line.includes('-->'))
    if (timingIndex < 0) {
      // Texto solto (legenda sem tempos): entra como fala sem pausa conhecida.
      const text = cleanCueText(lines.join(' '))
      if (text) cues.push({ start: null, end: null, text })
      continue
    }
    const timing = TIMING.exec(lines[timingIndex]?.trim() ?? '')
    const text = cleanCueText(lines.slice(timingIndex + 1).join(' '))
    if (!text) continue
    cues.push({
      start: timing?.[1] ? seconds(timing[1]) : null,
      end: timing?.[2] ? seconds(timing[2]) : null,
      text,
    })
  }
  return cues
}

/** Corta um texto longo demais em pedaços no último espaço antes do teto. */
function splitLong(text: string, max: number): string[] {
  const parts: string[] = []
  let rest = text
  while (rest.length > max) {
    const at = rest.lastIndexOf(' ', max)
    const cut = at > max / 2 ? at : max
    parts.push(rest.slice(0, cut).trim())
    rest = rest.slice(cut).trim()
  }
  if (rest) parts.push(rest)
  return parts
}

/**
 * VTT (ou texto de legenda) → parágrafos limpos, na ordem da fala. Pura e sem I/O.
 *
 * Um parágrafo novo começa numa pausa da fala (2,5 s entre uma legenda e a seguinte), quando o
 * parágrafo já está longo e a legenda anterior fechou uma frase, ou no teto de tamanho. A legenda
 * repetida em seguida (o Vimeo às vezes repete a linha) entra uma vez só.
 */
export function vttToTranscriptParagraphs(vtt: string): string[] {
  const paragraphs: string[] = []
  let current = ''
  let previous = null as Cue | null
  const close = () => {
    if (current) paragraphs.push(...splitLong(current, PARAGRAPH_HARD_CHARS))
    current = ''
  }
  for (const cue of vttCues(vtt)) {
    if (previous !== null && cue.text === previous.text) {
      previous = { start: previous.start, end: cue.end ?? previous.end, text: previous.text }
      continue
    }
    const paused =
      previous?.end != null &&
      cue.start != null &&
      cue.start - previous.end >= PARAGRAPH_GAP_SECONDS
    const sentenceDone = previous !== null && /[.!?…]["')\]]*$/.test(previous.text)
    if (
      current &&
      (paused ||
        (current.length >= PARAGRAPH_SOFT_CHARS && sentenceDone) ||
        current.length + cue.text.length + 1 > PARAGRAPH_HARD_CHARS)
    )
      close()
    current = current ? `${current} ${cue.text}` : cue.text
    previous = cue
  }
  close()
  return paragraphs.slice(0, LESSON_TRANSCRIPT_PARAGRAPHS_MAX)
}
