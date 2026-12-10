import { createHash } from 'node:crypto'

/**
 * O id da turma da oficina da escola, derivado da escola e da PRIMEIRA agenda da cadeia (E-5): o
 * mesmo comando repetido e o reagendamento caem na mesma turma, sem tabela de correspondência.
 * Formato de UUID (versão 8, variante RFC). Fica no members: `node:crypto` não entra no Core.
 */
export function schoolWorkshopCohortId(institutionId: string, rootScheduleId: string): string {
  const hex = createHash('sha256')
    .update(`school-workshop:${institutionId.toLowerCase()}:${rootScheduleId.toLowerCase()}`)
    .digest('hex')
  const variant = ((Number.parseInt(hex[16] ?? '0', 16) & 0x3) | 0x8).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}
