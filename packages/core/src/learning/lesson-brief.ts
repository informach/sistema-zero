/**
 * A Proposta da parte da aula (Visionário, decisão de 18/12/2026): o público e os critérios que a
 * equipe escreve no bloco do Pinta e do Molda, e se a parte pede teste com pessoas. O objetivo da
 * Proposta é o título da parte (não há campo para ele). Na tela do Visionário a Proposta da aula
 * nasce daqui, só para ler; a pessoa acrescenta os critérios dela.
 *
 * Opcional nos dois blocos (`brief?`): sem o campo, o bloco é o de sempre. Puro, sem zod (o Admin e
 * o navegador importam).
 *
 * ⚠️ O members valida os blocos com esquemas ESTRITOS: o members com este leitor sobe antes de o
 * Admin gravar o campo.
 */

export const LESSON_BRIEF_LIMITS = {
  publico: 120,
  criterios: 6,
  criterio: 120,
} as const

export interface LessonBrief {
  /** Para quem é a criação ("a turma do 6º ano, no tablet"). */
  publico?: string
  /** Critérios que dá para observar, na ordem da equipe. */
  criterios?: string[]
  /** A parte pede teste com pessoas: a aba Pessoas aparece. */
  pedirTeste?: true
}

/** A Proposta da parte como a tela recebe: o objetivo (título da parte) + o `brief` do bloco. */
export interface LessonBriefView {
  objetivo: string
  publico: string
  criterios: string[]
  pedirTeste: boolean
}

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const BRIEF_KEYS = new Set(['publico', 'criterios', 'pedirTeste'])

/** Tem caractere de controle (quebra de linha, tabulação)? */
const hasControl = (text: string): boolean => {
  for (const char of text) {
    const code = char.charCodeAt(0)
    if (code < 32 || code === 127) return true
  }
  return false
}

/**
 * O que está errado na Proposta da parte (frase para a autoria), ou `null`. Ausente = `null`. Confere
 * a forma inteira (chaves desconhecidas recusadas): textos já aparados, sem quebra de linha, sem
 * vazio, sem repetir critério; `pedirTeste` só `true` (desligado = sem a chave).
 */
export function lessonBriefIssue(raw: unknown): string | null {
  if (raw === undefined) return null
  if (!record(raw)) return 'A proposta da parte está inválida.'
  if (Object.keys(raw).some((key) => !BRIEF_KEYS.has(key)))
    return 'A proposta da parte tem campos desconhecidos.'
  if (raw.publico !== undefined) {
    if (
      typeof raw.publico !== 'string' ||
      !raw.publico ||
      raw.publico !== raw.publico.trim() ||
      hasControl(raw.publico)
    )
      return 'Escreva o público numa linha só, sem espaços sobrando.'
    if (raw.publico.length > LESSON_BRIEF_LIMITS.publico)
      return `O público tem até ${LESSON_BRIEF_LIMITS.publico} caracteres.`
  }
  if (raw.criterios !== undefined) {
    if (!Array.isArray(raw.criterios) || raw.criterios.length === 0)
      return 'Os critérios precisam ser uma lista com pelo menos um.'
    if (raw.criterios.length > LESSON_BRIEF_LIMITS.criterios)
      return `São até ${LESSON_BRIEF_LIMITS.criterios} critérios.`
    const vistos = new Set<string>()
    for (const criterio of raw.criterios) {
      if (
        typeof criterio !== 'string' ||
        !criterio ||
        criterio !== criterio.trim() ||
        hasControl(criterio)
      )
        return 'Escreva cada critério numa linha só, sem espaços sobrando.'
      if (criterio.length > LESSON_BRIEF_LIMITS.criterio)
        return `Cada critério tem até ${LESSON_BRIEF_LIMITS.criterio} caracteres.`
      const chave = criterio.toLocaleLowerCase('pt-BR')
      if (vistos.has(chave)) return 'Os critérios não podem se repetir.'
      vistos.add(chave)
    }
  }
  if (raw.pedirTeste !== undefined && raw.pedirTeste !== true)
    return 'O pedido de teste com pessoas só pode estar ligado.'
  if (Object.keys(raw).length === 0) return 'A proposta da parte está vazia.'
  return null
}

export function isLessonBrief(raw: unknown): raw is LessonBrief {
  return raw !== undefined && lessonBriefIssue(raw) === null
}

/**
 * A Proposta da parte como a tela recebe (o `brief` torto ou ausente vira só o objetivo). Nunca
 * lança.
 */
export function lessonBriefView(objetivo: string, raw: unknown): LessonBriefView {
  const brief = isLessonBrief(raw) ? raw : {}
  return {
    objetivo: objetivo.trim(),
    publico: brief.publico ?? '',
    criterios: brief.criterios ? [...brief.criterios] : [],
    pedirTeste: brief.pedirTeste === true,
  }
}

/**
 * O que o Admin grava a partir do formulário (público e critérios em texto, uma linha por critério):
 * aparado, sem vazio e sem repetir; `undefined` quando nada sobra (o bloco fica sem a chave).
 */
export function lessonBriefFromForm(form: {
  publico: string
  criterios: string
  pedirTeste: boolean
}): LessonBrief | undefined {
  const brief: LessonBrief = {}
  const publico = form.publico.replace(/\s+/g, ' ').trim()
  if (publico) brief.publico = publico.slice(0, LESSON_BRIEF_LIMITS.publico)
  const criterios: string[] = []
  const vistos = new Set<string>()
  for (const linha of form.criterios.split('\n')) {
    const criterio = linha.replace(/\s+/g, ' ').trim().slice(0, LESSON_BRIEF_LIMITS.criterio).trim()
    const chave = criterio.toLocaleLowerCase('pt-BR')
    if (!criterio || vistos.has(chave)) continue
    vistos.add(chave)
    criterios.push(criterio)
    if (criterios.length >= LESSON_BRIEF_LIMITS.criterios) break
  }
  if (criterios.length) brief.criterios = criterios
  if (form.pedirTeste) brief.pedirTeste = true
  return Object.keys(brief).length ? brief : undefined
}
