/**
 * Sistema Zero Escola, lote E6: as referências da BNCC de cada aula (o código oficial da habilidade
 * e o texto). A equipe cadastra no editor de curso do Admin; o Members guarda em
 * `lesson_curriculum_refs` (com a mesma régua em CHECK); os relatórios da escola e o mapa do
 * currículo do professor leem.
 *
 * Sem zod e sem nada de servidor: roda no navegador (o formulário do Admin usa a mesma régua).
 */

/** Até quantas referências uma aula tem. */
export const LESSON_CURRICULUM_REF_MAX = 20
/** O texto da habilidade: de 3 a 600 caracteres. */
export const LESSON_CURRICULUM_REF_TEXT_MIN = 3
export const LESSON_CURRICULUM_REF_TEXT_MAX = 600

/**
 * O código da BNCC: etapa (`EI`, `EF`, `EM`), dois algarismos (ano, faixa ou bloco), a área ou o
 * componente em 2 ou 3 letras e o número da habilidade em 2 ou 3 algarismos. Ex.: `EF05MA01`,
 * `EF15LP03`, `EM13MAT101`, `EI03ET01`.
 */
export const LESSON_CURRICULUM_REF_CODE = /^(EI|EF|EM)[0-9]{2}[A-Z]{2,3}[0-9]{2,3}$/

export interface LessonCurriculumRef {
  code: string
  text: string
}

export interface LessonCurriculumRefView extends LessonCurriculumRef {
  position: number
}

/** O código como a pessoa digitou, sem espaços e em maiúsculas. */
export function normalizeCurriculumRefCode(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase()
}

/** O texto sem espaços sobrando, contado como o `char_length` do banco. */
export function normalizeCurriculumRefText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().normalize('NFC')
}

function charLength(value: string): number {
  return [...value].length
}

/**
 * Lê a lista inteira de referências de uma aula (o pedido de gravar troca a lista toda). Devolve a
 * lista normalizada ou a frase do primeiro problema, para o Admin mostrar.
 */
export function parseLessonCurriculumRefs(
  input: unknown,
): { refs: LessonCurriculumRef[] } | { error: string } {
  if (!Array.isArray(input)) return { error: 'Envie a lista de referências da BNCC.' }
  if (input.length > LESSON_CURRICULUM_REF_MAX)
    return { error: `Uma aula tem até ${LESSON_CURRICULUM_REF_MAX} referências da BNCC.` }
  const refs: LessonCurriculumRef[] = []
  const seen = new Set<string>()
  for (const [index, raw] of input.entries()) {
    const line = index + 1
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
      return { error: `Confira a referência ${line}.` }
    const { code, text } = raw as Record<string, unknown>
    if (typeof code !== 'string' || typeof text !== 'string')
      return { error: `Confira a referência ${line}.` }
    const normalizedCode = normalizeCurriculumRefCode(code)
    if (!LESSON_CURRICULUM_REF_CODE.test(normalizedCode))
      return {
        error: `O código da referência ${line} não segue a BNCC (por exemplo, EF05MA01 ou EM13MAT101).`,
      }
    if (seen.has(normalizedCode))
      return { error: `O código ${normalizedCode} aparece mais de uma vez.` }
    seen.add(normalizedCode)
    const normalizedText = normalizeCurriculumRefText(text)
    const length = charLength(normalizedText)
    if (length < LESSON_CURRICULUM_REF_TEXT_MIN || length > LESSON_CURRICULUM_REF_TEXT_MAX)
      return {
        error: `O texto da referência ${line} precisa ter de ${LESSON_CURRICULUM_REF_TEXT_MIN} a ${LESSON_CURRICULUM_REF_TEXT_MAX} caracteres.`,
      }
    refs.push({ code: normalizedCode, text: normalizedText })
  }
  return { refs }
}
