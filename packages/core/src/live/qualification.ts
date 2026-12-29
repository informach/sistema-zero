/**
 * Matriz de qualificação da fonte da oficina por ferramenta e aparelho (proposta Família, Etapa 4;
 * decisões preservadas 5 e 6). Presencial é tablet primeiro: cada ferramenta usada pelas aulas do
 * curso precisa da conferência editorial "testado no tablet". Online prioriza o computador, que é
 * a base de toda publicação.
 */
export const LIVE_QUALIFICATION_TOOLS = ['studio', 'pinta', 'molda'] as const
export type LiveQualificationTool = (typeof LIVE_QUALIFICATION_TOOLS)[number]

export const LIVE_QUALIFICATION_TOOL_LABELS: Readonly<Record<LiveQualificationTool, string>> =
  Object.freeze({ studio: 'Estúdio', pinta: 'Pinta', molda: 'Molda' })

/** A conferência editorial do curso que qualifica a ferramenta no tablet. */
export const LIVE_TABLET_CHECK_KEYS: Readonly<Record<LiveQualificationTool, string>> =
  Object.freeze({
    studio: 'tablet_estudio',
    pinta: 'tablet_pinta',
    molda: 'tablet_molda',
  })

/** As ferramentas usadas, a partir dos tipos de bloco das aulas publicadas. */
export function liveToolsOfBlocks(kinds: readonly string[]): LiveQualificationTool[] {
  return LIVE_QUALIFICATION_TOOLS.filter((tool) => kinds.includes(tool))
}

export type LiveQualificationMatrix = Readonly<
  Record<LiveQualificationTool, { used: boolean; tablet: boolean }>
>

export function liveQualificationMatrix(
  tools: readonly LiveQualificationTool[],
  checkedKeys: readonly string[],
): LiveQualificationMatrix {
  const entry = (tool: LiveQualificationTool) => ({
    used: tools.includes(tool),
    tablet: checkedKeys.includes(LIVE_TABLET_CHECK_KEYS[tool]),
  })
  return { studio: entry('studio'), pinta: entry('pinta'), molda: entry('molda') }
}

/** Motivo para recusar a turma presencial, ou `null` (todas as ferramentas usadas qualificadas). */
export function liveOnsiteQualificationIssue(matrix: LiveQualificationMatrix): string | null {
  const missing = LIVE_QUALIFICATION_TOOLS.filter(
    (tool) => matrix[tool].used && !matrix[tool].tablet,
  ).map((tool) => LIVE_QUALIFICATION_TOOL_LABELS[tool])
  return missing.length
    ? `Antes da turma presencial, qualifique no tablet: ${missing.join(', ')} (Publicação › conferências do curso).`
    : null
}
