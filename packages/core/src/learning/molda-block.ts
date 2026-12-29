/**
 * O BLOCO DE MOLDA (29/11/2026): modelagem 3D dentro da aula, com entrega ao professor e, opcional,
 * uma vaga de arte que leva o modelo para um Estúdio 3D mais adiante no curso.
 *
 * Diferente do Pinta, o manifesto NÃO carrega documento: o professor escolhe só como começar
 * (vazio ou um modelo pronto do Molda), o nome do modelo, a faixa de ferramentas e o teto de
 * triângulos. O documento nasce no navegador da criança (`@sistemazero/molda/scene-document`).
 *
 * Contrato PURO, sem framework: o members valida a autoria, o manifesto portátil e o admin usam a
 * mesma régua. ⚠️ `MOLDA_LESSON_TEMPLATE_IDS` e `MOLDA_LESSON_TOOL_TIERS` são CÓPIAS do Molda (o
 * core não importa pacote nenhum); `packages/molda/src/lesson/core-conformance.test.ts` confere
 * os dois lados.
 */
import { isArtSlotName, type MoldaArtSlot, moldaArtSlotIssue } from './art-slots'
import { type LessonBrief, lessonBriefIssue } from './lesson-brief'

/** Os modelos prontos do Molda (`MOLDA_TEMPLATE_IDS` em `packages/molda/src/templates/types.ts`). */
export const MOLDA_LESSON_TEMPLATE_IDS = [
  'personagem',
  'carro',
  'arvore',
  'casa',
  'nave',
  'cristal',
] as const
export type MoldaLessonTemplateId = (typeof MOLDA_LESSON_TEMPLATE_IDS)[number]

/**
 * As faixas de ferramentas do Molda (`MOLDA_TOOL_BANDS` em `packages/molda/src/core/toolFamilies.ts`),
 * CUMULATIVAS: `intermediate` libera o básico e o intermediário. Ausente = a oficina que o host já
 * daria à criança.
 */
export const MOLDA_LESSON_TOOL_TIERS = ['basic', 'intermediate', 'professional'] as const
export type MoldaLessonToolTier = (typeof MOLDA_LESSON_TOOL_TIERS)[number]

/** O teto do Molda (`MOLDA_LIMITS.maxTriangles`); o professor só pode apertar. */
export const MOLDA_LESSON_MAX_TRIANGLES = 20_000

export type MoldaLessonStart = { kind: 'empty' } | { kind: 'template'; templateId: string }

export interface MoldaLessonBlock {
  kind: 'molda'
  start: MoldaLessonStart
  /** Nome do modelo (kebab, até 48), o mesmo que o Estúdio usa para achar o asset. */
  modelName: string
  purpose?: 'experiment' | 'submission'
  allowTools?: MoldaLessonToolTier
  maxTriangles?: number
  artSlot?: MoldaArtSlot
  /** A Proposta da parte (Visionário, 18/12/2026). Ver `lesson-brief.ts`. */
  brief?: LessonBrief
}

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const BLOCK_KEYS = new Set([
  'kind',
  'start',
  'modelName',
  'purpose',
  'allowTools',
  'maxTriangles',
  'artSlot',
  'brief',
])

export function isMoldaLessonTemplateId(value: unknown): value is MoldaLessonTemplateId {
  return (
    typeof value === 'string' && (MOLDA_LESSON_TEMPLATE_IDS as readonly string[]).includes(value)
  )
}

export function isMoldaLessonToolTier(value: unknown): value is MoldaLessonToolTier {
  return typeof value === 'string' && (MOLDA_LESSON_TOOL_TIERS as readonly string[]).includes(value)
}

/**
 * O que está errado num bloco de Molda (frase para a autoria), ou `null`. Confere a forma
 * inteira, inclusive chaves desconhecidas: o bloco não tem campo opaco.
 */
export function moldaLessonBlockIssue(content: unknown): string | null {
  if (!record(content) || content.kind !== 'molda') return 'O bloco do Molda está inválido.'
  if (Object.keys(content).some((key) => !BLOCK_KEYS.has(key)))
    return 'O bloco do Molda tem campos desconhecidos.'
  const start = content.start
  if (
    !record(start) ||
    (start.kind === 'empty'
      ? Object.keys(start).length !== 1
      : start.kind !== 'template' ||
        Object.keys(start).some((key) => key !== 'kind' && key !== 'templateId'))
  )
    return 'Escolha como o modelo começa: vazio ou um modelo pronto.'
  if (start.kind === 'template' && !isMoldaLessonTemplateId(start.templateId))
    return 'Escolha um modelo pronto do Molda.'
  if (!isArtSlotName(content.modelName))
    return 'O nome do modelo precisa ter só letras minúsculas, números e hífen, com até 48 caracteres.'
  if (
    content.purpose !== undefined &&
    content.purpose !== 'experiment' &&
    content.purpose !== 'submission'
  )
    return 'Escolha se o modelo é uma entrega ou uma exploração.'
  if (content.allowTools !== undefined && !isMoldaLessonToolTier(content.allowTools))
    return 'Escolha uma faixa de ferramentas do Molda.'
  if (
    content.maxTriangles !== undefined &&
    (typeof content.maxTriangles !== 'number' ||
      !Number.isInteger(content.maxTriangles) ||
      content.maxTriangles < 1 ||
      content.maxTriangles > MOLDA_LESSON_MAX_TRIANGLES)
  )
    return `O limite de triângulos vai de 1 a ${MOLDA_LESSON_MAX_TRIANGLES}.`
  const slotIssue = moldaArtSlotIssue(content.artSlot)
  if (slotIssue) return slotIssue
  if (content.artSlot !== undefined && content.purpose === 'experiment')
    return 'A vaga de arte precisa do modelo feito e enviado neste bloco: sem modo de exploração.'
  return lessonBriefIssue(content.brief)
}

export function isMoldaLessonBlock(content: unknown): content is MoldaLessonBlock {
  return moldaLessonBlockIssue(content) === null
}
