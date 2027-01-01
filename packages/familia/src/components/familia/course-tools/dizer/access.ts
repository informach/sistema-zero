import type { CourseToolView } from '@sistemazero/core/course-tools'
export function dizerAccess(kind: string, tools?: CourseToolView | null) {
  if ((kind !== 'curso' && kind !== 'previa') || !tools?.enabled.includes('dizer')) return
  return tools.gates.dizer
}
export async function readMaterial(kind: string, tools?: CourseToolView | null) {
  if (!dizerAccess(kind, tools)?.open) return
  return (await import('./situacoes.json')).default
}
