/**
 * O modo das regras do projeto da família, pelo primeiro argumento do `project.ts` de cada motor
 * (`bun project.ts turn-based`). Sem argumento, a cooperação, como os ensaios de sempre.
 */
const MODES = ['cooperative', 'turn-based', 'competitive-action'] as const
export type LabMode = (typeof MODES)[number]

export function labModeFromArgs(): LabMode {
  const mode = process.argv[2] ?? 'cooperative'
  const found = MODES.find((item) => item === mode)
  if (!found) throw new Error(`Modo desconhecido: ${mode}`)
  return found
}
