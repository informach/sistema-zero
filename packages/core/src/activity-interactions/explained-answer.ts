import { z } from 'zod'

/**
 * A resposta explicada da prova (o item c da 2ª fase da OBMEP do Inventor): além do texto, a
 * criança pode desenhar (PNG do quadro) ou gravar a fala. O estado da resposta guarda só a chave do
 * arquivo e as medidas; o arquivo fica no bucket privado, na pasta do perfil, num lugar fixo por
 * tentativa e passo (desenhar ou gravar de novo sobrescreve, sem sobra):
 *
 *   creations/<perfil>/simulado/<tentativa>/<passo>/desenho.png
 *   creations/<perfil>/simulado/<tentativa>/<passo>/fala.<webm|m4a|ogg|wav>
 *
 * A pasta `creations/<perfil>/` já é apagada com o perfil. O members confere, ao gravar a resposta,
 * que a chave é da própria criança, da tentativa e do passo da resposta.
 */

/** O quadro do desenho (o mesmo tamanho do desenho das aulas). */
export const EXAM_DRAWING_WIDTH = 640
export const EXAM_DRAWING_HEIGHT = 400
/** O PNG que o navegador manda e o que fica guardado depois de refeito. */
export const EXAM_DRAWING_MAX_INPUT_BYTES = 512 * 1024
export const EXAM_DRAWING_MAX_BYTES = 256 * 1024

/** A fala: de 0,8 a 60 segundos, até 2 MB, o formato conferido pelos bytes. */
export const EXAM_VOICE_MIN_SECONDS = 0.8
export const EXAM_VOICE_MAX_SECONDS = 60
export const EXAM_VOICE_MAX_BYTES = 2 * 1024 * 1024
export const EXAM_VOICE_FORMATS = ['webm', 'm4a', 'ogg', 'wav'] as const
export type ExamVoiceFormat = (typeof EXAM_VOICE_FORMATS)[number]
export const EXAM_VOICE_CONTENT_TYPES: Readonly<Record<ExamVoiceFormat, string>> = {
  webm: 'audio/webm',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
}

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const DRAWING_KEY = new RegExp(`^creations/(${UUID})/simulado/(${UUID})/(${UUID})/desenho\\.png$`)
const VOICE_KEY = new RegExp(
  `^creations/(${UUID})/simulado/(${UUID})/(${UUID})/fala\\.(${EXAM_VOICE_FORMATS.join('|')})$`,
)

export type ExamAnswerOwner = Readonly<{ profileId: string; attemptId: string; stepId: string }>

const lower = (owner: ExamAnswerOwner) => ({
  profileId: owner.profileId.toLowerCase(),
  attemptId: owner.attemptId.toLowerCase(),
  stepId: owner.stepId.toLowerCase(),
})

export function examDrawingKey(owner: ExamAnswerOwner): string {
  const o = lower(owner)
  const key = `creations/${o.profileId}/simulado/${o.attemptId}/${o.stepId}/desenho.png`
  if (!DRAWING_KEY.test(key)) throw new Error('Identificadores inválidos para o desenho.')
  return key
}

export function examVoiceKey(owner: ExamAnswerOwner, format: ExamVoiceFormat): string {
  const o = lower(owner)
  const key = `creations/${o.profileId}/simulado/${o.attemptId}/${o.stepId}/fala.${format}`
  if (!VOICE_KEY.test(key)) throw new Error('Identificadores inválidos para a fala.')
  return key
}

/** A chave é do desenho ou da fala desta criança, nesta tentativa e neste passo? */
export function examAnswerKeyBelongsTo(
  key: string,
  kind: 'drawing' | 'voice',
  owner: ExamAnswerOwner,
): boolean {
  const found = (kind === 'drawing' ? DRAWING_KEY : VOICE_KEY).exec(key)
  const o = lower(owner)
  return !!found && found[1] === o.profileId && found[2] === o.attemptId && found[3] === o.stepId
}

/** O formato da fala a partir da chave guardada (para o link de leitura). */
export function examVoiceFormatOf(key: string): ExamVoiceFormat | null {
  const found = VOICE_KEY.exec(key)
  return found ? (found[4] as ExamVoiceFormat) : null
}

export const ExamDrawingRefSchema = z
  .strictObject({
    key: z.string().regex(DRAWING_KEY),
    width: z.number().int().min(1).max(EXAM_DRAWING_WIDTH),
    height: z.number().int().min(1).max(EXAM_DRAWING_HEIGHT),
    bytes: z.number().int().min(1).max(EXAM_DRAWING_MAX_BYTES),
  })
  .readonly()
export type ExamDrawingRef = z.infer<typeof ExamDrawingRefSchema>

export const ExamVoiceRefSchema = z
  .strictObject({
    key: z.string().regex(VOICE_KEY),
    seconds: z.number().min(EXAM_VOICE_MIN_SECONDS).max(EXAM_VOICE_MAX_SECONDS),
    bytes: z.number().int().min(1).max(EXAM_VOICE_MAX_BYTES),
  })
  .readonly()
export type ExamVoiceRef = z.infer<typeof ExamVoiceRefSchema>

/** O que a rota de envio devolve à criança: a referência para pôr no estado e um link curto. */
export const ExamDrawingUploadResponseSchema = z.strictObject({
  drawing: ExamDrawingRefSchema,
  url: z.url(),
})
export const ExamVoiceUploadResponseSchema = z.strictObject({
  voice: ExamVoiceRefSchema,
  url: z.url(),
})

/**
 * O argumento do item c do Arquiteto em três partes. Cada parte tem um teto que deixa a junção
 * (com os rótulos) dentro do teto da resposta explicada.
 */
export const ACTIVITY_JUSTIFICATION_PART_MAX = 1_300
export const JUSTIFICATION_PART_LABELS = {
  claim: 'O que vou mostrar',
  reason: 'Por quê',
  check: 'Como conferi',
} as const
export type JustificationParts = Readonly<Record<keyof typeof JUSTIFICATION_PART_LABELS, string>>

/** A resposta escrita que junta as partes preenchidas, cada uma com o seu rótulo, uma por linha. */
export function justificationPartsAnswer(
  parts: JustificationParts,
  /** Os rótulos da questão (Visionário, `partPrompts`); sem eles, os do Arquiteto. */
  prompts?: readonly (Readonly<{ label: string }> | undefined)[],
): string {
  return (Object.keys(JUSTIFICATION_PART_LABELS) as (keyof JustificationParts)[])
    .flatMap((part, index) => {
      const text = parts[part].trim()
      const label = prompts?.[index]?.label ?? JUSTIFICATION_PART_LABELS[part]
      return text ? [`${label}: ${text}`] : []
    })
    .join('\n')
}
